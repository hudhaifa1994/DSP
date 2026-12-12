import { beforeEach, describe, expect, it } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { beginBulkJob, clearBulkJob, loadBulkJob, saveBulkOutput, type BulkJobSnapshot } from '../../src/services/bulkJobStorage';

const makeJob = (): BulkJobSnapshot => ({
  id: 'active', formatVersion: 1, signature: 'template-a:2', templateId: 'template-a',
  rows: [{ name: 'Ada' }, { name: 'Grace' }], columns: ['name'], mapping: { full_name: 'name' },
  filenameTemplate: '{{full_name}}', next: 0, names: {}, outputBytes: 0, updatedAt: new Date().toISOString(),
});

beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true });
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true });
  Object.defineProperty(globalThis, 'Blob', { value: NodeBlob, configurable: true });
});

describe('persistent bulk jobs', () => {
  it('checkpoints each generated PDF and restores the job after a reload', async () => {
    const job = makeJob();
    await beginBulkJob(job);
    await saveBulkOutput(job, { index: 0, filename: 'Ada.pdf', blob: new Blob(['first pdf'], { type: 'application/pdf' }) });
    await saveBulkOutput(job, { index: 1, filename: 'Grace.pdf', blob: new Blob(['second pdf'], { type: 'application/pdf' }) });

    const restored = await loadBulkJob();
    expect(restored?.job.next).toBe(2);
    expect(restored?.outputs.map(output => output.filename)).toEqual(['Ada.pdf', 'Grace.pdf']);
    expect(restored?.job.outputBytes).toBe(new Blob(['first pdf']).size + new Blob(['second pdf']).size);
  });

  it('clears saved job metadata and PDF data after a successful download', async () => {
    const job = makeJob();
    await beginBulkJob(job);
    await saveBulkOutput(job, { index: 0, filename: 'Ada.pdf', blob: new Blob(['pdf']) });
    await clearBulkJob();
    expect(await loadBulkJob()).toBeNull();
  });

  it('replaces abandoned output when a new job starts', async () => {
    const oldJob = makeJob();
    await beginBulkJob(oldJob);
    await saveBulkOutput(oldJob, { index: 0, filename: 'old.pdf', blob: new Blob(['old']) });
    const newJob = { ...makeJob(), signature: 'template-b:1', templateId: 'template-b', rows: [{ name: 'New' }] };
    await beginBulkJob(newJob);
    const restored = await loadBulkJob();
    expect(restored?.job.signature).toBe('template-b:1');
    expect(restored?.outputs).toEqual([]);
  });
});
