
import { persistAppData } from './appDataStorage';
export interface BrandProfile { id: string; name: string; logo?: string; colors: string[]; fonts: string[]; contact: string; letterhead: string; }
const KEY = 'dsp.brands';
export function listBrands(): BrandProfile[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export function saveBrand(b: BrandProfile) { const list = listBrands().filter(x => x.id !== b.id); list.push(b); localStorage.setItem(KEY, JSON.stringify(list)); void persistAppData(KEY,list).catch(console.error); }
export function deleteBrand(id: string) { const list=listBrands().filter(x => x.id !== id);localStorage.setItem(KEY, JSON.stringify(list));void persistAppData(KEY,list).catch(console.error); }
