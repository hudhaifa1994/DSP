import { describe, expect, it } from 'vitest';
import { assertRasterDimensions, calculatePdfPrintLayout } from '../../src/services/exportEngine';
import { createDocument, createObject } from '../../src/types/design';
import { runPreflight } from '../../src/services/preflight';

describe('PDF print layout', () => {
  it('preserves page size by default and adds bleed/crop-mark margins only when requested', () => {
    const plain = calculatePdfPrintLayout(96 * 10, 96 * 5);
    expect(plain.widthMm).toBeCloseTo(254);
    expect(plain.heightMm).toBeCloseTo(127);
    expect(plain.cropMarks).toHaveLength(0);

    const production = calculatePdfPrintLayout(96 * 10, 96 * 5, 3, true);
    expect(production.artworkWidthMm).toBeCloseTo(260);
    expect(production.artworkHeightMm).toBeCloseTo(133);
    expect(production.widthMm).toBeCloseTo(272);
    expect(production.heightMm).toBeCloseTo(145);
    expect(production.cropMarks).toHaveLength(8);
    expect(production.cropMarks.every(mark => [mark.x1, mark.y1, mark.x2, mark.y2].every(value => Number.isFinite(value)))).toBe(true);
  });

  it('rejects invalid page sizes and bleed allowances', () => {
    expect(() => calculatePdfPrintLayout(0, 100)).toThrow('Page dimensions must be positive');
    expect(() => calculatePdfPrintLayout(100, 100, 11)).toThrow('Bleed must be between 0 and 10 mm');
  });

  it('rejects canvas allocations that exceed safe browser memory limits', () => {
    expect(() => assertRasterDimensions(0, 10)).toThrow('positive whole pixels');
    expect(() => assertRasterDimensions(10_000, 6_000)).toThrow('browser canvas limits');
    expect(() => assertRasterDimensions(33_000, 1)).toThrow('browser canvas limits');
  });

  it('does not warn about deliberate overflow contained within the selected bleed', () => {
    const doc = createDocument();
    doc.pages[0].objects.push(createObject({ type: 'rect', name: 'Background extension', x: -8, y: 0, width: 40, height: 30 }));
    expect(runPreflight(doc, 300, 3).some(issue => issue.code === 'outsidePage')).toBe(false);
    expect(runPreflight(doc, 300, 0).some(issue => issue.code === 'outsidePage')).toBe(true);
  });
});
