import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createDocument, createObject } from '../../src/types/design';
import { deleteProjectRevisions, listProjectRevisions, loadProjectRevision, saveProjectRevision } from '../../src/services/projectHistory';

beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true });
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true });
});

describe('local project revision history', () => {
  it('stores distinct design versions, deduplicates autosaves, and restores them', async () => {
    const document = createDocument('History test');
    document.pages[0].objects.push(createObject({ type: 'text', text: 'Version one' }));
    await saveProjectRevision(document);
    await saveProjectRevision({ ...document, updatedAt: new Date(Date.now() + 1000).toISOString() });
    document.pages[0].objects[0].text = 'Version two';
    await saveProjectRevision(document);

    const revisions = await listProjectRevisions(document.id);
    expect(revisions).toHaveLength(2);
    const restored = await loadProjectRevision(revisions[0].id);
    expect(restored?.pages[0].objects[0].text).toBe('Version two');
    expect((await loadProjectRevision(revisions[1].id))?.pages[0].objects[0].text).toBe('Version one');
  });

  it('retains at most eight versions and removes all versions when a project is deleted', async () => {
    const document = createDocument('Bounded history');
    document.pages[0].objects.push(createObject({ type: 'text', text: '0' }));
    for (let index = 0; index < 10; index++) {
      document.pages[0].objects[0].text = String(index);
      await saveProjectRevision(document);
      await new Promise(resolve => setTimeout(resolve, 2));
    }
    expect(await listProjectRevisions(document.id)).toHaveLength(8);
    await deleteProjectRevisions(document.id);
    expect(await listProjectRevisions(document.id)).toEqual([]);
  });
});
