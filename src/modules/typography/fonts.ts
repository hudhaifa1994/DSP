
export interface FontEntry { id: string; name: string; family: string; category: string; script: 'arabic' | 'latin' | 'both'; license: string; source: string; }
export const FONT_CATEGORIES = ['Naskh','Kufi','Diwani','Thuluth','Ruqah','Geometric Arabic','Modern Arabic','Arabic Display','Arabic Handwriting','Serif','Sans Serif','Display','Script','Handwriting','Monospace','Elegant','Modern','Corporate'];
export const BUILTIN_FONTS: FontEntry[] = [
  { id: 'noto-naskh', name: 'Noto Naskh Arabic', family: "'Noto Naskh Arabic'", category: 'Naskh', script: 'arabic', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'noto-kufi', name: 'Noto Kufi Arabic', family: "'Noto Kufi Arabic'", category: 'Kufi', script: 'arabic', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'amiri', name: 'Amiri', family: "'Amiri'", category: 'Naskh', script: 'arabic', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'cairo', name: 'Cairo', family: "'Cairo'", category: 'Geometric Arabic', script: 'both', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'tajawal', name: 'Tajawal', family: "'Tajawal'", category: 'Modern Arabic', script: 'both', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'inter', name: 'Inter', family: "'Inter'", category: 'Sans Serif', script: 'latin', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'rubik', name: 'Rubik', family: "'Rubik'", category: 'Sans Serif', script: 'both', license: 'OFL 1.1', source: 'Google Fonts' },
  { id: 'playfair', name: 'Playfair Display', family: "'Playfair Display'", category: 'Serif', script: 'latin', license: 'OFL 1.1', source: 'Google Fonts' },
];
import { deleteFontBlob, getFontBlob, saveFontBlob } from './fontStorage';
const CUSTOM_KEY = 'dsp.customFonts';
export function getCustomFonts(): FontEntry[] { try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); } catch { return []; } }
export function addCustomFont(f: FontEntry) { const list = [...getCustomFonts(), f]; localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); }
export async function removeCustomFont(id: string) { localStorage.setItem(CUSTOM_KEY, JSON.stringify(getCustomFonts().filter(f => f.id !== id))); await deleteFontBlob(id).catch(()=>undefined); }
export function allFonts(): FontEntry[] { return [...BUILTIN_FONTS, ...getCustomFonts()]; }
export async function loadFontFile(file: File): Promise<FontEntry> {
  if (file.size > 20 * 1024 * 1024) throw new Error('Font exceeds the 20 MB import limit');
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('Supported font types: TTF, OTF, WOFF, WOFF2');
  const buf = await file.arrayBuffer();
  const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
  const family = `Custom-${name.replace(/[^a-zA-Z0-9_-]+/g, '-')}`;
  const entry: FontEntry = { id: `custom-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name, family: `'${family}'`, category: 'Modern Arabic', script: 'both', license: 'User-imported', source: 'Local import' };
  const face = new FontFace(family, buf, { style: 'normal', weight: '400' });
  await face.load(); document.fonts.add(face);
  await saveFontBlob(entry.id,file);
  addCustomFont(entry);
  return entry;
}
export async function restoreCustomFontFaces(): Promise<void> {
  for(const entry of getCustomFonts()) {
    if(document.fonts.check(`12px ${entry.family}`)) continue;
    try { const blob=await getFontBlob(entry.id); if(!blob) continue; const face=new FontFace(entry.family.replace(/['\"]/g,''),await blob.arrayBuffer(),{style:'normal',weight:'400'}); await face.load();document.fonts.add(face); } catch { /* retain metadata; font can be re-imported */ }
  }
}
export function detectArabic(text: string): boolean { return /[\u0600-\u06FF]/.test(text); }
