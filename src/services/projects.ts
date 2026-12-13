
import type { DesignDocument } from '../types/design';
import { serializeDocument, deserializeDocument } from '../design-engine/serialize';
import { createProjectPackage, openProjectPackage, isZipHeader, PROJECT_PACKAGE_LIMIT } from './projectPackage';
import { deleteProjectRevisions, saveProjectRevision } from './projectHistory';
const KEY = 'dsp.projects';
export interface ProjectMeta { id: string; title: string; updatedAt: string; favorite: boolean; category: string; }
export function listProjects(): ProjectMeta[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export function saveProject(doc: DesignDocument): void {
  const savedDoc = { ...doc, updatedAt: new Date().toISOString() };
  localStorage.setItem(`dsp.project.${doc.id}`, serializeDocument(savedDoc));
  void saveProjectRevision(savedDoc).catch(error => console.warn('Could not save project version snapshot:', error));
  const existing = listProjects().find(p => p.id === doc.id);
  const list = listProjects().filter(p => p.id !== doc.id);
  list.unshift({ id: doc.id, title: doc.title, updatedAt: savedDoc.updatedAt, favorite: existing?.favorite ?? false, category: existing?.category ?? 'General' });
  void import('./nativeStorage').then(({ persistNativeProject }) => persistNativeProject(savedDoc, existing)).catch(console.error);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
  const recent = JSON.parse(localStorage.getItem('dsp.recent') || '[]');
  localStorage.setItem('dsp.recent', JSON.stringify([doc.id, ...recent.filter((id: string) => id !== doc.id)].slice(0, 20)));
}
export function loadProject(id: string): DesignDocument | null { const raw = localStorage.getItem(`dsp.project.${id}`); if (!raw) return null; try { return deserializeDocument(raw); } catch { return null; } }
export function deleteProject(id: string) { localStorage.removeItem(`dsp.project.${id}`); localStorage.setItem(KEY, JSON.stringify(listProjects().filter(p => p.id !== id))); void deleteProjectRevisions(id).catch(console.error); void import('./nativeStorage').then(({deleteNativeProject})=>deleteNativeProject(id)).catch(console.error); }
export function toggleFavorite(id: string) { const list = listProjects().map(p => p.id === id ? { ...p, favorite: !p.favorite } : p); localStorage.setItem(KEY, JSON.stringify(list)); const meta=list.find(p=>p.id===id); const doc=loadProject(id); if(meta&&doc) void import('./nativeStorage').then(({persistNativeProject})=>persistNativeProject({...doc,updatedAt:new Date().toISOString()},meta)).catch(console.error); }
export async function exportProjectFile(doc: DesignDocument): Promise<void> {
  const bytes=await createProjectPackage(doc);
  const blob=new Blob([bytes.buffer as ArrayBuffer],{type:'application/zip'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${doc.title.replace(/[\\/:*?"<>|]/g,'_')}.designstudio`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export async function importProjectFile(file: File): Promise<DesignDocument> {
  if (file.size > PROJECT_PACKAGE_LIMIT) throw new Error('Project file exceeds the 50 MB limit');
  const data=await file.arrayBuffer();
  if(isZipHeader(new Uint8Array(data,0,Math.min(4,data.byteLength))))return openProjectPackage(new Uint8Array(data));
  return deserializeDocument(new TextDecoder().decode(data));
}
export function backupProject(doc: DesignDocument) {
  const backups = JSON.parse(localStorage.getItem('dsp.backups') || '[]');
  backups.unshift({ id: doc.id, at: new Date().toISOString(), data: serializeDocument(doc) });
  localStorage.setItem('dsp.backups', JSON.stringify(backups.slice(0, 10)));
}
