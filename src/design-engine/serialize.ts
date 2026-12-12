import type { DesignDocument } from '../types/design';
import { sanitizeSvg } from './svgSecurity';
export const PROJECT_EXTENSION = '.designstudio';
const MAX_PROJECT_CHARS = 50 * 1024 * 1024;
const MAX_PAGES = 200;
const MAX_OBJECTS = 10_000;
const OBJECT_TYPES=new Set(['text','image','shape','svg','group','rect','circle','line','path']);
export function serializeDocument(doc: DesignDocument): string { return JSON.stringify({ ...doc, updatedAt: new Date().toISOString() }, null, 2); }
export function deserializeDocument(json: string): DesignDocument {
  if (json.length > MAX_PROJECT_CHARS) throw new Error('Project exceeds the 50 MB import limit');
  const data = JSON.parse(json);
  if (!data || typeof data!=='object' || !Array.isArray(data.pages) || !data.pages.length) throw new Error('Invalid project file: missing pages');
  if (data.pages.length > MAX_PAGES) throw new Error(`Project exceeds ${MAX_PAGES} pages`);
  let objectCount = 0;
  for (const [index,p] of data.pages.entries()) {
    if(!p||typeof p!=='object')throw new Error(`Invalid page at index ${index}`);
    if (typeof p.width !== 'number' || !Number.isFinite(p.width) || p.width <= 0 || typeof p.height !== 'number' || !Number.isFinite(p.height) || p.height <= 0) throw new Error('Invalid page dimensions');
    if (!Array.isArray(p.objects)) p.objects = [];
    if (!Array.isArray(p.layers)) p.layers = [];
    objectCount += p.objects.length;
    if(objectCount>MAX_OBJECTS)throw new Error(`Project exceeds ${MAX_OBJECTS} objects`);
    for (const obj of p.objects) {
      if(!obj||typeof obj!=='object')throw new Error('Invalid object entry');
      if(typeof obj.id!=='string'||!obj.id)throw new Error('Object is missing an id');
      if(!OBJECT_TYPES.has(obj.type))throw new Error(`Unsupported object type: ${String(obj.type)}`);
      for (const key of ['x','y','width','height','rotation','opacity']) if (obj[key] !== undefined && (typeof obj[key] !== 'number' || !Number.isFinite(obj[key]))) throw new Error(`Invalid object property: ${key}`);
      if(obj.width!==undefined&&obj.width<0||obj.height!==undefined&&obj.height<0)throw new Error('Object dimensions cannot be negative');
      if (obj.svg) obj.svg = sanitizeSvg(String(obj.svg));
      for(const imageKey of ['src','imageOriginalSrc']){const src=obj[imageKey];if(src&&(String(src).length>MAX_PROJECT_CHARS||!/^data:image\/(png|jpeg|gif|webp|bmp);base64,/i.test(String(src))))throw new Error('Unsupported or oversized embedded image data')}
    }
  }
  if (objectCount > MAX_OBJECTS) throw new Error(`Project exceeds ${MAX_OBJECTS} objects`);
  if (!data.activePageId || !data.pages.some((p: any) => p.id === data.activePageId)) data.activePageId = data.pages[0].id;
  return data as DesignDocument;
}
export function validateDocument(doc: DesignDocument): string[] {
  const issues: string[] = [];
  if (!doc.title) issues.push('Missing title');
  doc.pages.forEach((p, i) => { if (p.width <= 0 || p.height <= 0) issues.push(`Page ${i + 1} has invalid size`); });
  return issues;
}
