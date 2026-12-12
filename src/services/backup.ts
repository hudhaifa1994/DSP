import type { DesignDocument } from '../types/design';
import { deserializeDocument } from '../design-engine/serialize';
import { listProjects, type ProjectMeta } from './projects';
import { persistAppData } from './appDataStorage';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { deleteNativeProject, persistNativeProject } from './nativeStorage';
import { getCustomFonts, type FontEntry } from '../modules/typography/fonts';
import { deleteFontBlob, getFontBlob, saveFontBlob } from '../modules/typography/fontStorage';

const MAX_BACKUP_BYTES = 100 * 1024 * 1024;
const MAX_FONT_BYTES = 20 * 1024 * 1024;
const MAX_CUSTOM_FONTS = 50;
interface BackupFont { entry: FontEntry; mimeType: string; base64: string; }
interface BackupPayload {
  format: 'DesignStudioProBackup';
  version: 2;
  createdAt: string;
  settings: unknown;
  brands: unknown[];
  certificates: unknown[];
  projects: { meta: ProjectMeta; document: DesignDocument }[];
  customFonts: BackupFont[];
}

function parseJson(raw: string | null, label: string): any {
  if (!raw) return label === 'brands' || label === 'certificates' ? [] : {};
  try { return JSON.parse(raw); } catch { throw new Error(`Stored ${label} data is corrupt`); }
}
async function blobToBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') return new Uint8Array(await blob.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error || new Error('Could not read custom font data'));
    reader.readAsArrayBuffer(blob);
  });
}
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const blockSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += blockSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + blockSize, bytes.length)));
  }
  return btoa(binary);
}
function base64ToBytes(value: string): Uint8Array {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error('Custom font data is not valid base64');
  }
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (bytes.byteLength > MAX_FONT_BYTES) throw new Error('Custom font exceeds the 20 MB import limit');
  return bytes;
}
function validateFontEntry(value: unknown): value is FontEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<FontEntry>;
  return typeof entry.id === 'string' && /^custom-[\w-]{1,100}$/.test(entry.id)
    && typeof entry.name === 'string' && entry.name.length > 0 && entry.name.length <= 200
    && typeof entry.family === 'string' && entry.family.length > 0 && entry.family.length <= 200
    && typeof entry.category === 'string' && entry.category.length <= 80
    && ['arabic', 'latin', 'both'].includes(entry.script || '')
    && typeof entry.license === 'string' && entry.license.length <= 200
    && typeof entry.source === 'string' && entry.source.length <= 200;
}

export async function buildBackupPayload(storage: Storage = localStorage): Promise<BackupPayload> {
  const projects = listProjects().map(meta => {
    const json = storage.getItem(`dsp.project.${meta.id}`);
    if (!json) return null;
    try { return { meta, document: deserializeDocument(json) }; } catch { return null; }
  }).filter((item): item is { meta: ProjectMeta; document: DesignDocument } => !!item);

  const entries = getCustomFonts();
  if (entries.length > MAX_CUSTOM_FONTS) throw new Error(`Backup supports up to ${MAX_CUSTOM_FONTS} custom fonts`);
  const customFonts: BackupFont[] = [];
  for (const entry of entries) {
    const blob = await getFontBlob(entry.id);
    if (!blob) throw new Error(`Font file "${entry.name}" is missing from local storage. Re-import it before creating a complete backup.`);
    if (blob.size > MAX_FONT_BYTES) throw new Error(`Font "${entry.name}" exceeds the 20 MB backup limit`);
    customFonts.push({ entry, mimeType: blob.type || 'application/octet-stream', base64: bytesToBase64(await blobToBytes(blob)) });
  }

  return {
    format: 'DesignStudioProBackup', version: 2, createdAt: new Date().toISOString(),
    settings: parseJson(storage.getItem('dsp.settings'), 'settings'),
    brands: parseJson(storage.getItem('dsp.brands'), 'brands'),
    certificates: parseJson(storage.getItem('dsp.certificates'), 'certificates'),
    projects, customFonts,
  };
}

export async function serializeBackup(payload?: BackupPayload): Promise<string> {
  const value = payload || await buildBackupPayload();
  const text = JSON.stringify(value);
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error('Backup exceeds 100 MB');
  return text;
}
async function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') return blob.text();
  if (typeof blob.arrayBuffer === 'function') return new TextDecoder().decode(await blob.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read backup file'));
    reader.readAsText(blob);
  });
}

export async function restoreBackupFile(file: File): Promise<{ projects: number; fonts: number }> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds 100 MB');
  const raw = JSON.parse(await readBlobText(file)) as Partial<BackupPayload> & { version?: number };
  if (raw.format !== 'DesignStudioProBackup' || ![1, 2].includes(raw.version || 0)
    || !Array.isArray(raw.projects) || !Array.isArray(raw.brands) || !Array.isArray(raw.certificates)) {
    throw new Error('Unsupported or invalid backup file');
  }
  if (raw.projects.length > 100) throw new Error('Backup has too many projects');
  const validated = raw.projects.map(entry => {
    if (!entry?.meta?.id || !entry.document) throw new Error('Malformed project entry');
    const document = deserializeDocument(JSON.stringify(entry.document));
    if (document.id !== entry.meta.id) throw new Error('Backup project ID mismatch');
    return { meta: entry.meta, document };
  });

  // Version 1 backups predate font payloads; restoring one leaves existing fonts intact.
  const hasFontPayload = raw.version === 2;
  const rawFonts = hasFontPayload ? raw.customFonts : undefined;
  if (hasFontPayload && !Array.isArray(rawFonts)) throw new Error('Backup is missing its custom-font list');
  if ((rawFonts?.length || 0) > MAX_CUSTOM_FONTS) throw new Error(`Backup has more than ${MAX_CUSTOM_FONTS} custom fonts`);
  const seenFontIds = new Set<string>();
  const validatedFonts = (rawFonts || []).map(item => {
    if (!validateFontEntry(item?.entry) || typeof item.base64 !== 'string' || typeof item.mimeType !== 'string' || item.mimeType.length > 100) {
      throw new Error('Malformed custom font entry');
    }
    if (seenFontIds.has(item.entry.id)) throw new Error('Duplicate custom font ID in backup');
    seenFontIds.add(item.entry.id);
    return { entry: item.entry, mimeType: item.mimeType, bytes: base64ToBytes(item.base64) };
  });

  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const oldProjects = listProjects();
  const oldFonts = getCustomFonts();
  const oldProjectIds = new Set(validated.map(project => project.meta.id));
  const restoredFonts = hasFontPayload ? validatedFonts.map(font => font.entry) : oldFonts;

  // Decode and validate everything before mutating local or native records.
  // Persist font binaries first so metadata never points at files that were not stored.
  for (const font of validatedFonts) {
    const storedBytes = new Uint8Array(font.bytes.byteLength);
    storedBytes.set(font.bytes);
    await saveFontBlob(font.entry.id, new Blob([storedBytes.buffer], { type: font.mimeType }));
  }
  for (const project of oldProjects) {
    if (!oldProjectIds.has(project.id)) {
      localStorage.removeItem(`dsp.project.${project.id}`);
      await deleteNativeProject(project.id);
    }
  }
  localStorage.setItem('dsp.settings', JSON.stringify(settings));
  localStorage.setItem('dsp.brands', JSON.stringify(raw.brands));
  localStorage.setItem('dsp.certificates', JSON.stringify(raw.certificates));
  localStorage.setItem('dsp.projects', JSON.stringify(validated.map(project => project.meta)));
  if (hasFontPayload) localStorage.setItem('dsp.customFonts', JSON.stringify(restoredFonts));
  for (const project of validated) {
    localStorage.setItem(`dsp.project.${project.meta.id}`, JSON.stringify(project.document));
    await persistNativeProject(project.document, project.meta);
  }
  await persistAppData('dsp.settings', settings);
  await persistAppData('dsp.brands', raw.brands);
  await persistAppData('dsp.certificates', raw.certificates);
  if (hasFontPayload) {
    for (const font of oldFonts) if (!seenFontIds.has(font.id)) await deleteFontBlob(font.id).catch(() => undefined);
  }
  return { projects: validated.length, fonts: restoredFonts.length };
}

export async function downloadBackup(): Promise<void> {
  const text = await serializeBackup();
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `DesignStudioPro-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function createNativeDatabaseBackup(): Promise<string> {
  if (!isTauri()) throw new Error('Native SQLite backup is available in the desktop app');
  return invoke<string>('backup_database');
}
