import { describe, expect, it } from 'vitest';
import { createDocument, createObject, createPage } from '../../src/types/design';
import { runPreflight } from '../../src/services/preflight';

describe('print preflight', () => {
  it('flags Arabic text that is not configured for RTL', () => {
    const doc = createDocument();
    const page = doc.pages[0];
    page.objects.push(createObject({ type: 'text', name: 'Arabic title', text: 'شهادة تقدير', direction: 'ltr', x: 20, y: 20 }));
    expect(runPreflight(doc).map(issue => issue.message)).toContain('Arabic text "Arabic title" is not set to right-to-left direction');
  });

  it('reports unresolved merge fields and text that is too small for print', () => {
    const doc = createDocument();
    doc.pages[0].objects.push(createObject({ type: 'text', name: 'Recipient', text: '{{recipient.name}}', direction: 'rtl', fontSize: 7 }));
    const messages = runPreflight(doc).map(issue => issue.message);
    expect(messages).toContain('Text "Recipient" still contains an unresolved data placeholder');
    expect(messages).toContain('Text "Recipient" is smaller than 6 pt at print size');
    const issue = runPreflight(doc).find(item => item.code === 'unresolvedPlaceholder');
    expect(issue?.params?.objectId).toBe(doc.pages[0].objects[0].id);
    expect(issue?.params?.pageId).toBe(doc.pages[0].id);
  });

  it('detects objects whose rotation carries them beyond page edges', () => {
    const doc = createDocument();
    doc.pages[0].objects.push(createObject({ type: 'rect', name: 'Rotated corner', x: 0, y: 0, width: 100, height: 10, rotation: 45 }));
    expect(runPreflight(doc).some(issue => issue.code === 'outsidePage')).toBe(true);
  });

  it('checks all pages for multipage PDF exports and labels the affected page', () => {
    const doc = createDocument();
    const second = createPage('Back page');
    second.objects.push(createObject({ type: 'rect', name: 'Overflow', x: -12, y: 0 }));
    doc.pages.push(second);
    expect(runPreflight(doc).some(issue => issue.code === 'outsidePage')).toBe(false);
    expect(runPreflight(doc, 300, 0, 'all').find(issue => issue.code === 'outsidePage')?.pageName).toBe('Back page');
  });

  it('warns when a text font is not part of the app font bundle', () => {
    const doc = createDocument();
    doc.pages[0].objects.push(createObject({ type: 'text', name: 'Title', text: 'Sample', fontFamily: 'Missing Typeface' }));
    expect(runPreflight(doc).some(issue => issue.code === 'fontNotBundled')).toBe(true);
  });

  it('reports documents without pages rather than throwing', () => {
    const doc = createDocument();
    doc.pages = [];
    expect(runPreflight(doc)).toEqual([{ level: 'error', code: 'noPages', message: 'Document has no pages' }]);
  });

  it('does not flag correctly directed normal-size Arabic text', () => {
    const doc = createDocument();
    doc.pages[0].objects.push(createObject({ type: 'text', name: 'Arabic title', text: 'شهادة تقدير', direction: 'rtl', fontSize: 32 }));
    expect(runPreflight(doc)).toEqual([]);
  });
});
