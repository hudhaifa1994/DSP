import { beforeEach, describe, it, expect } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { Blob as NodeBlob } from 'node:buffer';
import { buildBackupPayload, restoreBackupFile } from '../../src/services/backup';
import { createDocument } from '../../src/types/design';
import { saveFontBlob, getFontBlob } from '../../src/modules/typography/fontStorage';
import type { FontEntry } from '../../src/modules/typography/fonts';

async function blobBytes(blob: Blob): Promise<number[]> {
  if (typeof blob.arrayBuffer === 'function') return [...new Uint8Array(await blob.arrayBuffer())];
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve([...new Uint8Array(reader.result as ArrayBuffer)]);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true });
  Object.defineProperty(globalThis, 'Blob', { value: NodeBlob, configurable: true });
});

describe('backup and restore validation', () => {
  it('builds a portable backup with project documents and local settings', async () => {
    const doc = createDocument('Backup');
    localStorage.setItem(`dsp.project.${doc.id}`, JSON.stringify(doc));
    localStorage.setItem('dsp.projects', JSON.stringify([{ id: doc.id, title: doc.title, updatedAt: doc.updatedAt, favorite: false, category: 'General' }]));
    localStorage.setItem('dsp.settings', '{"lang":"ar"}');
    const payload = await buildBackupPayload();
    expect(payload.projects).toHaveLength(1);
    expect(payload.settings).toEqual({ lang: 'ar' });
    expect(payload.version).toBe(2);
    expect(payload.customFonts).toEqual([]);
  });

  it('includes imported font bytes in a portable backup and restores them', async () => {
    const entry: FontEntry = { id: 'custom-backup-font', name: 'Example Font', family: "'Custom-Example'", category: 'Modern Arabic', script: 'both', license: 'User-imported', source: 'Local import' };
    const fontBytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
    await saveFontBlob(entry.id, new Blob([fontBytes], { type: 'font/ttf' }));
    localStorage.setItem('dsp.customFonts', JSON.stringify([entry]));

    const payload = await buildBackupPayload();
    expect(payload.customFonts).toHaveLength(1);
    expect(payload.customFonts[0].entry).toEqual(entry);

    // Simulate restoring on a different installation with a fresh IndexedDB.
    Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true });
    localStorage.clear();
    const file = new File([JSON.stringify(payload)], 'fonts-backup.json', { type: 'application/json' });
    const result = await restoreBackupFile(file);
    const restoredBlob = await getFontBlob(entry.id);
    expect(result.fonts).toBe(1);
    expect(JSON.parse(localStorage.getItem('dsp.customFonts') || '[]')).toEqual([entry]);
    expect(await blobBytes(restoredBlob!)).toEqual([...fontBytes]);
  });

  it('rejects malformed backups before changing current settings', async () => {
    localStorage.setItem('dsp.settings', '{"theme":"dark"}');
    const file = new File(['{"format":"bad"}'], 'bad.json', { type: 'application/json' });
    await expect(restoreBackupFile(file)).rejects.toThrow();
    expect(localStorage.getItem('dsp.settings')).toBe('{"theme":"dark"}');
  });

  it('restores validated version-one backup state for backwards compatibility', async () => {
    const doc = createDocument('Restored');
    const payload = { format: 'DesignStudioProBackup', version: 1, createdAt: new Date().toISOString(), settings: { lang: 'en' }, brands: [], certificates: [], projects: [{ meta: { id: doc.id, title: doc.title, updatedAt: doc.updatedAt, favorite: false, category: 'General' }, document: doc }] };
    const file = new File([JSON.stringify(payload)], 'backup.json', { type: 'application/json' });
    const result = await restoreBackupFile(file);
    expect(result.projects).toBe(1);
    expect(result.fonts).toBe(0);
    expect(JSON.parse(localStorage.getItem('dsp.projects') || '[]')[0].id).toBe(doc.id);
  });

  it('rejects malformed custom-font payloads before replacing current data', async () => {
    localStorage.setItem('dsp.settings', '{"theme":"dark"}');
    const payload = { format: 'DesignStudioProBackup', version: 2, createdAt: new Date().toISOString(), settings: { lang: 'en' }, brands: [], certificates: [], projects: [], customFonts: [{ entry: { id: 'bad' }, mimeType: 'font/ttf', base64: 'AAAA' }] };
    const file = new File([JSON.stringify(payload)], 'bad-font.json', { type: 'application/json' });
    await expect(restoreBackupFile(file)).rejects.toThrow('Malformed custom font entry');
    expect(localStorage.getItem('dsp.settings')).toBe('{"theme":"dark"}');
  });
});
