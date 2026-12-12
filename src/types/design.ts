
export type ObjectType = 'text' | 'image' | 'shape' | 'svg' | 'group' | 'rect' | 'circle' | 'line' | 'path';
export interface DesignObject {
  id: string; type: ObjectType; name: string;
  x: number; y: number; width: number; height: number;
  rotation: number; opacity: number; visible: boolean; locked: boolean; groupId?: string; flipX?: boolean; flipY?: boolean;
  fill: string; stroke: string; strokeWidth: number;
  text?: string; fontFamily?: string; fontSize?: number; fontWeight?: string | number;
  fontStyle?: string; underline?: boolean; lineHeight?: number; letterSpacing?: number;
  textAlign?: string; direction?: 'ltr' | 'rtl'; src?: string; imageWidth?: number; imageHeight?: number; imageOriginalSrc?: string; originalImageWidth?: number; originalImageHeight?: number; imageAdjustments?: { brightness: number; contrast: number; saturation: number; blur: number }; svg?: string;
  shapeKind?: string; shadow?: { color: string; blur: number; offsetX: number; offsetY: number } | null;
  children?: DesignObject[]; placeholder?: string; layerId?: string;
}
export interface DesignLayer { id: string; name: string; visible: boolean; locked: boolean; objectIds: string[]; }
export interface DesignPage { id: string; name: string; width: number; height: number; background: string; objects: DesignObject[]; layers: DesignLayer[]; }
export interface DesignDocument {
  id: string; title: string; version: number; createdAt: string; updatedAt: string;
  pages: DesignPage[]; activePageId: string; colorMode: 'RGB' | 'CMYK-sim';
  metadata: Record<string, string>;
}
export interface PageSize { id: string; name: string; widthMm: number; heightMm: number; }
export const PAGE_SIZES: PageSize[] = [
  { id: 'a3', name: 'A3', widthMm: 297, heightMm: 420 },
  { id: 'a4', name: 'A4', widthMm: 210, heightMm: 297 },
  { id: 'a5', name: 'A5', widthMm: 148, heightMm: 210 },
  { id: 'a6', name: 'A6', widthMm: 105, heightMm: 148 },
  { id: 'letter', name: 'Letter', widthMm: 216, heightMm: 279 },
  { id: 'legal', name: 'Legal', widthMm: 216, heightMm: 356 },
  { id: 'business-card', name: 'Business Card 90×50', widthMm: 90, heightMm: 50 },
  { id: 'id-card', name: 'ID Card 86×54', widthMm: 86, heightMm: 54 },
  { id: 'membership', name: 'Membership Card', widthMm: 86, heightMm: 54 },
];
export const mmToPx = (mm: number, dpi = 96) => (mm / 25.4) * dpi;
export const pxToMm = (px: number, dpi = 96) => (px / dpi) * 25.4;
export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
export function createObject(partial: Partial<DesignObject> & { type: ObjectType }): DesignObject {
  return {
    id: uid('obj'), name: partial.name ?? partial.type, x: 0, y: 0, width: 200, height: 100,
    rotation: 0, opacity: 1, visible: true, locked: false, fill: '#1e293b', stroke: '#000000',
    strokeWidth: 0, shadow: null, ...partial,
  };
}
export function createPage(name = 'Page 1', width = 1123, height = 794, background = '#ffffff'): DesignPage {
  return { id: uid('page'), name, width, height, background, objects: [], layers: [{ id: uid('layer'), name: 'Layer 1', visible: true, locked: false, objectIds: [] }] };
}
export function createDocument(title = 'Untitled Design'): DesignDocument {
  const page = createPage('Page 1');
  const now = new Date().toISOString();
  return { id: uid('doc'), title, version: 1, createdAt: now, updatedAt: now, pages: [page], activePageId: page.id, colorMode: 'RGB', metadata: {} };
}
