import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import * as fabric from 'fabric';
import type { DesignDocument } from '../types/design';
import { mmToPx, pxToMm } from '../types/design';
import { renderPageToCanvas } from '../design-engine/fabricAdapter';

export type ExportFormat = 'pdf' | 'png' | 'jpg' | 'webp' | 'svg';
export type RasterExportFormat = Exclude<ExportFormat, 'pdf' | 'svg'>;
export interface PdfExportOptions { bleedMm?: number; cropMarks?: boolean; }
export interface CropMarkSegment { x1: number; y1: number; x2: number; y2: number; }
export interface PdfPrintLayout {
  widthMm: number; heightMm: number; artworkXmm: number; artworkYmm: number;
  artworkWidthMm: number; artworkHeightMm: number; trimXmm: number; trimYmm: number;
  cropMarks: CropMarkSegment[];
}

const MAX_RASTER_DIMENSION = 32_767;
const MAX_RASTER_PIXELS = 50_000_000;

export function assertRasterDimensions(width: number, height: number): void {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new Error('Export dimensions must be positive whole pixels');
  }
  if (width > MAX_RASTER_DIMENSION || height > MAX_RASTER_DIMENSION || width * height > MAX_RASTER_PIXELS) {
    throw new Error('Export exceeds browser canvas limits (32,767 px per side and 50 megapixels per page)');
  }
}

export function calculatePdfPrintLayout(widthPx: number, heightPx: number, bleedMm = 0, includeCropMarks = false): PdfPrintLayout {
  if (!Number.isFinite(widthPx) || !Number.isFinite(heightPx) || widthPx <= 0 || heightPx <= 0) throw new Error('Page dimensions must be positive');
  if (!Number.isFinite(bleedMm) || bleedMm < 0 || bleedMm > 10) throw new Error('Bleed must be between 0 and 10 mm');
  const trimWidthMm = pxToMm(widthPx);
  const trimHeightMm = pxToMm(heightPx);
  const artMarginMm = includeCropMarks ? 6 : 0;
  const artworkWidthMm = trimWidthMm + bleedMm * 2;
  const artworkHeightMm = trimHeightMm + bleedMm * 2;
  const trimXmm = artMarginMm + bleedMm;
  const trimYmm = artMarginMm + bleedMm;
  const artworkRight = artMarginMm + artworkWidthMm;
  const artworkBottom = artMarginMm + artworkHeightMm;
  const cropGap = 1.5;
  const cropLength = 4;
  const cropMarks: CropMarkSegment[] = includeCropMarks ? [
    { x1: artMarginMm - cropGap - cropLength, y1: trimYmm, x2: artMarginMm - cropGap, y2: trimYmm },
    { x1: trimXmm, y1: artMarginMm - cropGap - cropLength, x2: trimXmm, y2: artMarginMm - cropGap },
    { x1: artworkRight + cropGap, y1: trimYmm, x2: artworkRight + cropGap + cropLength, y2: trimYmm },
    { x1: trimXmm + trimWidthMm, y1: artMarginMm - cropGap - cropLength, x2: trimXmm + trimWidthMm, y2: artMarginMm - cropGap },
    { x1: artMarginMm - cropGap - cropLength, y1: trimYmm + trimHeightMm, x2: artMarginMm - cropGap, y2: trimYmm + trimHeightMm },
    { x1: trimXmm, y1: artworkBottom + cropGap, x2: trimXmm, y2: artworkBottom + cropGap + cropLength },
    { x1: artworkRight + cropGap, y1: trimYmm + trimHeightMm, x2: artworkRight + cropGap + cropLength, y2: trimYmm + trimHeightMm },
    { x1: trimXmm + trimWidthMm, y1: artworkBottom + cropGap, x2: trimXmm + trimWidthMm, y2: artworkBottom + cropGap + cropLength },
  ] : [];
  const widthMm = artworkWidthMm + artMarginMm * 2;
  const heightMm = artworkHeightMm + artMarginMm * 2;
  if (widthMm > 5_000 || heightMm > 5_000) throw new Error('PDF page dimensions exceed the supported 5,000 mm limit');
  return {
    widthMm, heightMm, artworkXmm: artMarginMm, artworkYmm: artMarginMm,
    artworkWidthMm, artworkHeightMm, trimXmm, trimYmm, cropMarks,
  };
}

export async function exportCanvasToFile(canvas: HTMLCanvasElement, format: RasterExportFormat, filename: string, quality = 0.92): Promise<void> {
  assertRasterDimensions(canvas.width, canvas.height);
  const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, mime, quality));
  if (!blob) throw new Error(`The browser could not encode this ${format.toUpperCase()} export`);
  saveAs(blob, filename);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not prepare the rendered page for PDF export'));
    image.src = source;
  });
}

async function renderPdfArtwork(canvas: fabric.StaticCanvas, dpi: number, bleedMm: number): Promise<string> {
  const multiplier = dpi / 96;
  const bleedPixels = Math.round(mmToPx(bleedMm) * multiplier);
  const expectedWidth = Math.round(canvas.getWidth() * multiplier) + bleedPixels * 2;
  const expectedHeight = Math.round(canvas.getHeight() * multiplier) + bleedPixels * 2;
  assertRasterDimensions(expectedWidth, expectedHeight);

  const rendered = await loadImage(canvas.toDataURL({ multiplier, format: 'png' }));
  const output = document.createElement('canvas');
  output.width = rendered.naturalWidth + bleedPixels * 2;
  output.height = rendered.naturalHeight + bleedPixels * 2;
  assertRasterDimensions(output.width, output.height);
  const context = output.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable in this environment');

  context.drawImage(rendered, bleedPixels, bleedPixels);
  if (bleedPixels > 0) {
    // Extend the outermost artwork pixels into the bleed area rather than leaving a blank border.
    context.drawImage(rendered, 0, 0, 1, rendered.height, 0, bleedPixels, bleedPixels, rendered.height);
    context.drawImage(rendered, rendered.width - 1, 0, 1, rendered.height, bleedPixels + rendered.width, bleedPixels, bleedPixels, rendered.height);
    context.drawImage(rendered, 0, 0, rendered.width, 1, 0, 0, output.width, bleedPixels);
    context.drawImage(rendered, 0, rendered.height - 1, rendered.width, 1, 0, bleedPixels + rendered.height, output.width, bleedPixels);
  }
  return output.toDataURL('image/png');
}

export async function exportDocumentPdf(doc: DesignDocument, dpi = 300, options: PdfExportOptions = {}): Promise<void> {
  if (!doc.pages.length) throw new Error('Document has no pages');
  if (!Number.isFinite(dpi) || dpi < 36 || dpi > 1200) throw new Error('Export resolution must be between 36 and 1,200 DPI');
  const bleedMm = options.bleedMm ?? 0;
  const includeCropMarks = options.cropMarks ?? false;
  let pdf: jsPDF | null = null;

  for (const page of doc.pages) {
    const layout = calculatePdfPrintLayout(page.width, page.height, bleedMm, includeCropMarks);
    assertRasterDimensions(Math.ceil(page.width), Math.ceil(page.height));
    const bleedPixels = Math.round(mmToPx(bleedMm) * dpi / 96);
    assertRasterDimensions(
      Math.round(page.width * dpi / 96) + bleedPixels * 2,
      Math.round(page.height * dpi / 96) + bleedPixels * 2,
    );
    const canvasElement = document.createElement('canvas');
    const canvas = new fabric.StaticCanvas(canvasElement, { width: page.width, height: page.height });
    try {
      await renderPageToCanvas(canvas, page);
      const image = await renderPdfArtwork(canvas, dpi, bleedMm);
      const orientation = layout.widthMm > layout.heightMm ? 'landscape' : 'portrait';
      if (!pdf) pdf = new jsPDF({ orientation, unit: 'mm', format: [layout.widthMm, layout.heightMm], compress: true });
      else pdf.addPage([layout.widthMm, layout.heightMm], orientation);
      pdf.addImage(image, 'PNG', layout.artworkXmm, layout.artworkYmm, layout.artworkWidthMm, layout.artworkHeightMm, undefined, 'FAST');
      if (layout.cropMarks.length) {
        pdf.setDrawColor(20, 20, 20);
        pdf.setLineWidth(0.25);
        for (const mark of layout.cropMarks) pdf.line(mark.x1, mark.y1, mark.x2, mark.y2);
      }
    } finally {
      await canvas.dispose();
    }
  }
  pdf?.save(`${doc.title}.pdf`);
}

export function exportSvgString(svg: string, filename: string): void {
  saveAs(new Blob([svg], { type: 'image/svg+xml' }), filename);
}

export function pageSizeMm(doc: DesignDocument): { w: number; h: number } {
  const page = doc.pages.find(candidate => candidate.id === doc.activePageId) || doc.pages[0];
  if (!page) throw new Error('Document has no pages');
  return { w: pxToMm(page.width), h: pxToMm(page.height) };
}
