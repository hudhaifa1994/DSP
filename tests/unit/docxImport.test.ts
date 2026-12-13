import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { importWordDocument } from '../../src/services/docxImport';

async function wordFixture(): Promise<File> {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Training Certificate</w:t></w:r></w:p><w:p><w:r><w:t>شهادة تقدير</w:t></w:r></w:p><w:sectPr/></w:body></w:document>');
  const bytes = await zip.generateAsync({ type: 'uint8array' });
  return new File([bytes.buffer as ArrayBuffer], 'sample.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

describe('Word document import', () => {
  it('converts DOCX text into editable, reflowed A4 design pages', async () => {
    const document = await importWordDocument(await wordFixture());
    const objects = document.pages.flatMap(page => page.objects);
    expect(document.title).toBe('sample');
    expect(document.metadata.importedFrom).toBe('docx');
    expect(document.metadata.importNote).toContain('reflowed');
    expect(document.pages[0].width).toBeGreaterThan(700);
    expect(objects.filter(object => object.type === 'text')).toHaveLength(2);
    expect(objects.map(object => object.text).join(' ')).toContain('شهادة تقدير');
  });

  it('rejects legacy .doc files and oversized Word archives', async () => {
    await expect(importWordDocument(new File(['x'], 'old.doc'))).rejects.toThrow('.docx');
    const oversized = new File([new Uint8Array(25 * 1024 * 1024 + 1)], 'huge.docx');
    await expect(importWordDocument(oversized)).rejects.toThrow('25 MB');
  });
});
