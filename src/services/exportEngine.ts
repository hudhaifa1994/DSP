
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import type { DesignDocument } from '../types/design';
import * as fabric from 'fabric';
import { renderPageToCanvas } from '../design-engine/fabricAdapter';
import { pxToMm } from '../types/design';
export type ExportFormat = 'pdf' | 'png' | 'jpg' | 'webp' | 'svg';
/** Render a page to canvas via Fabric static SVG -> image. Caller provides canvas element. */
export async function exportCanvasToFile(canvas: HTMLCanvasElement, format: ExportFormat, filename: string, quality = 0.92): Promise<void> {
  if (format === 'pdf') {
    const img = canvas.toDataURL('image/jpeg', quality);
    const pdf = new jsPDF({ orientation: canvas.width > canvas.height ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
    pdf.addImage(img, 'JPEG', 0, 0, pw, ph);
    pdf.save(filename);
    return;
  }
  const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, mime, quality));
  if (blob) saveAs(blob, filename);
}
export async function exportDocumentPdf(doc: DesignDocument, dpi = 300): Promise<void> {
  if (!doc.pages.length) throw new Error('Document has no pages');
  let pdf: jsPDF | null = null;
  for (let i=0;i<doc.pages.length;i++) {
    const page=doc.pages[i]; const widthMm=page.width/96*25.4; const heightMm=page.height/96*25.4;
    const canvasEl=document.createElement('canvas');
    const fc=new fabric.StaticCanvas(canvasEl,{width:page.width,height:page.height});
    await renderPageToCanvas(fc as any,page);
    const image=fc.toDataURL({multiplier:dpi/96,format:'jpeg',quality:0.94});
    if(!pdf) pdf=new jsPDF({orientation:widthMm>heightMm?'landscape':'portrait',unit:'mm',format:[widthMm,heightMm],compress:true});
    else pdf.addPage([widthMm,heightMm],widthMm>heightMm?'landscape':'portrait');
    pdf.addImage(image,'JPEG',0,0,widthMm,heightMm,undefined,'FAST'); fc.dispose();
  }
  pdf!.save(`${doc.title}.pdf`);
}
export function exportSvgString(svg: string, filename: string) {
  saveAs(new Blob([svg], { type: 'image/svg+xml' }), filename);
}
export function pageSizeMm(doc: DesignDocument) {
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  return { w: pxToMm(page.width), h: pxToMm(page.height) };
}
