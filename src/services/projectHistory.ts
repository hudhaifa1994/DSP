import type { DesignDocument } from '../types/design';
import { serializeDocument, deserializeDocument } from '../design-engine/serialize';

const DB_NAME = 'dsp-project-history';
const DB_VERSION = 1;
const STORE = 'revisions';
const MAX_REVISIONS_PER_PROJECT = 8;
const MAX_REVISION_BYTES = 50 * 1024 * 1024;
const MAX_PROJECT_HISTORY_BYTES = 100 * 1024 * 1024;

export interface ProjectRevisionMeta {
  id: string;
  projectId: string;
  title: string;
  createdAt: string;
  bytes: number;
}
interface ProjectRevision extends ProjectRevisionMeta { documentJson: string; }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('IndexedDB is unavailable'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const revisions = db.createObjectStore(STORE, { keyPath: 'id' });
        revisions.createIndex('projectId', 'projectId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open project version history'));
  });
}
function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error || new Error('Project history transaction failed'));
  });
}
function sameDesign(left: string, right: string): boolean {
  try {
    const a = JSON.parse(left) as Record<string, unknown>;
    const b = JSON.parse(right) as Record<string, unknown>;
    delete a.updatedAt;
    delete b.updatedAt;
    return JSON.stringify(a) === JSON.stringify(b);
  } catch { return left === right; }
}

function validRevision(value: unknown): value is ProjectRevision {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<ProjectRevision>;
  return typeof row.id === 'string' && typeof row.projectId === 'string'
    && typeof row.title === 'string' && typeof row.createdAt === 'string'
    && typeof row.bytes === 'number' && typeof row.documentJson === 'string'
    && row.documentJson.length <= MAX_REVISION_BYTES;
}

/** Saves a point-in-time project version and keeps only the latest eight per project. */
export async function saveProjectRevision(document: DesignDocument): Promise<void> {
  const documentJson = serializeDocument(document);
  const bytes = new TextEncoder().encode(documentJson).byteLength;
  if (bytes > MAX_REVISION_BYTES) throw new Error('Project is too large for a local version snapshot (50 MB limit)');
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const index = store.index('projectId');
    const request = index.getAll(IDBKeyRange.only(document.id));
    request.onsuccess = () => {
      const previous = (request.result as unknown[]).filter(validRevision).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (previous[0] && sameDesign(previous[0].documentJson, documentJson)) return;
      const now = new Date().toISOString();
      const suffix = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
      const retained = previous.slice(0, MAX_REVISIONS_PER_PROJECT - 1);
      let retainedBytes = bytes + retained.reduce((sum, item) => sum + item.bytes, 0);
      while (retained.length && retainedBytes > MAX_PROJECT_HISTORY_BYTES) {
        retainedBytes -= retained.pop()!.bytes;
      }
      store.put({
        id: `${document.id}:${now}:${suffix}`,
        projectId: document.id,
        title: document.title,
        createdAt: now,
        bytes,
        documentJson,
      } satisfies ProjectRevision);
      const retainedIds = new Set(retained.map(item => item.id));
      for (const old of previous) if (!retainedIds.has(old.id)) store.delete(old.id);
    };
    await transactionDone(tx);
  } finally { db.close(); }
}

export async function listProjectRevisions(projectId: string): Promise<ProjectRevisionMeta[]> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).index('projectId').getAll(IDBKeyRange.only(projectId));
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as unknown[]);
      request.onerror = () => reject(request.error || new Error('Could not list project versions'));
    });
    await transactionDone(tx);
    return rows.filter(validRevision).map(({ id, projectId: owner, title, createdAt, bytes }) => ({ id, projectId: owner, title, createdAt, bytes }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } finally { db.close(); }
}

export async function loadProjectRevision(revisionId: string): Promise<DesignDocument | null> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(revisionId);
    const value = await new Promise<unknown>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not read project version'));
    });
    await transactionDone(tx);
    if (!validRevision(value)) return null;
    const document = deserializeDocument(value.documentJson);
    if (document.id !== value.projectId) throw new Error('Stored revision project ID does not match');
    return document;
  } finally { db.close(); }
}

export async function deleteProjectRevisions(projectId: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(STORE, 'readwrite');
    const index = tx.objectStore(STORE).index('projectId');
    const request = index.openKeyCursor(IDBKeyRange.only(projectId));
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) { tx.objectStore(STORE).delete(cursor.primaryKey); cursor.continue(); }
    };
    await transactionDone(tx);
  } finally { db.close(); }
}
