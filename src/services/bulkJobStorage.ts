const DB_NAME = 'dsp-bulk-jobs';
const DB_VERSION = 1;
const JOB_STORE = 'jobs';
const OUTPUT_STORE = 'outputs';
const ACTIVE_JOB_ID = 'active';
export const MAX_BULK_JOB_BYTES = 50 * 1024 * 1024;
export const MAX_BULK_OUTPUT_BYTES = 250 * 1024 * 1024;

type BulkRow = Record<string, string>;
export interface BulkJobSnapshot {
  id: typeof ACTIVE_JOB_ID;
  formatVersion: 1;
  signature: string;
  templateId: string;
  rows: BulkRow[];
  columns: string[];
  mapping: Record<string, string>;
  filenameTemplate: string;
  next: number;
  names: Record<string, number>;
  outputBytes: number;
  updatedAt: string;
}
export interface BulkJobOutput { index: number; filename: string; blob: Blob; }
export interface RestoredBulkJob { job: BulkJobSnapshot; outputs: BulkJobOutput[]; }
interface StoredOutput extends BulkJobOutput { key: string; jobId: string; }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('IndexedDB is unavailable; bulk job recovery cannot be enabled'));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(JOB_STORE)) db.createObjectStore(JOB_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(OUTPUT_STORE)) {
        const outputs = db.createObjectStore(OUTPUT_STORE, { keyPath: 'key' });
        outputs.createIndex('jobId', 'jobId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open bulk recovery storage'));
  });
}
function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}
function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error || new Error('Bulk recovery transaction failed'));
  });
}
function validateSnapshot(value: unknown): value is BulkJobSnapshot {
  if (!value || typeof value !== 'object') return false;
  const job = value as Partial<BulkJobSnapshot>;
  return job.id === ACTIVE_JOB_ID && job.formatVersion === 1 && typeof job.signature === 'string'
    && typeof job.templateId === 'string' && Array.isArray(job.rows) && job.rows.length <= 100_000
    && Array.isArray(job.columns) && !!job.mapping && typeof job.mapping === 'object'
    && typeof job.filenameTemplate === 'string' && Number.isInteger(job.next) && job.next! >= 0
    && job.next! <= job.rows.length && !!job.names && typeof job.names === 'object'
    && typeof job.outputBytes === 'number' && job.outputBytes >= 0;
}

export async function beginBulkJob(job: BulkJobSnapshot): Promise<void> {
  const serializedBytes = new TextEncoder().encode(JSON.stringify(job)).byteLength;
  if (serializedBytes > MAX_BULK_JOB_BYTES) throw new Error('Bulk job data exceeds the 50 MB recovery limit');
  const db = await openDatabase();
  try {
    const tx = db.transaction([JOB_STORE, OUTPUT_STORE], 'readwrite');
    tx.objectStore(OUTPUT_STORE).clear();
    tx.objectStore(JOB_STORE).put({ ...job, updatedAt: new Date().toISOString() });
    await transactionDone(tx);
  } finally { db.close(); }
}

export async function saveBulkOutput(job: BulkJobSnapshot, output: BulkJobOutput): Promise<void> {
  if (job.outputBytes + output.blob.size > MAX_BULK_OUTPUT_BYTES) {
    throw new Error('Generated PDF data exceeds the 250 MB recovery limit. Download the current job before continuing with fewer rows.');
  }
  const db = await openDatabase();
  try {
    const tx = db.transaction([JOB_STORE, OUTPUT_STORE], 'readwrite');
    const nextJob = { ...job, next: output.index + 1, outputBytes: job.outputBytes + output.blob.size, updatedAt: new Date().toISOString() };
    tx.objectStore(OUTPUT_STORE).put({ ...output, key: `${job.id}:${output.index}`, jobId: job.id } satisfies StoredOutput);
    tx.objectStore(JOB_STORE).put(nextJob);
    await transactionDone(tx);
    Object.assign(job, nextJob);
  } finally { db.close(); }
}

export async function loadBulkJob(): Promise<RestoredBulkJob | null> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([JOB_STORE, OUTPUT_STORE], 'readonly');
    const stored = await requestResult(tx.objectStore(JOB_STORE).get(ACTIVE_JOB_ID));
    if (!validateSnapshot(stored)) { await transactionDone(tx); return null; }
    const index = tx.objectStore(OUTPUT_STORE).index('jobId');
    const rows = await requestResult(index.getAll(IDBKeyRange.only(ACTIVE_JOB_ID))) as StoredOutput[];
    await transactionDone(tx);
    const outputs = rows.filter(row => row && row.jobId === ACTIVE_JOB_ID && Number.isInteger(row.index) && typeof row.filename === 'string' && row.blob instanceof Blob)
      .map(({ index: outputIndex, filename, blob }) => ({ index: outputIndex, filename, blob }))
      .sort((a, b) => a.index - b.index);
    const outputIndices = new Set(outputs.map(output => output.index));
    let contiguousNext = 0;
    while (outputIndices.has(contiguousNext)) contiguousNext++;
    const job = { ...stored, next: Math.min(contiguousNext, stored.rows.length), outputBytes: outputs.reduce((sum, output) => sum + output.blob.size, 0) };
    return { job, outputs };
  } finally { db.close(); }
}

export async function clearBulkJob(): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([JOB_STORE, OUTPUT_STORE], 'readwrite');
    tx.objectStore(JOB_STORE).delete(ACTIVE_JOB_ID);
    const outputIndex = tx.objectStore(OUTPUT_STORE).index('jobId');
    const cursorRequest = outputIndex.openKeyCursor(IDBKeyRange.only(ACTIVE_JOB_ID));
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (cursor) { tx.objectStore(OUTPUT_STORE).delete(cursor.primaryKey); cursor.continue(); }
    };
    await transactionDone(tx);
  } finally { db.close(); }
}
