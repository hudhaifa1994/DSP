
import { invoke, isTauri } from '@tauri-apps/api/core';
import type { DesignDocument } from '../types/design';
import { serializeDocument, deserializeDocument } from '../design-engine/serialize';
import type { ProjectMeta } from './projects';
interface NativeProject { id:string; title:string; updated_at:string; favorite:boolean; category:string; document_json:string; }
export async function persistNativeProject(doc: DesignDocument, meta?: Partial<ProjectMeta>) {
 if (!isTauri()) return;
 await invoke('save_project_record',{id:doc.id,title:doc.title,updatedAt:doc.updatedAt,favorite:meta?.favorite??false,category:meta?.category??'General',documentJson:serializeDocument(doc)});
}
export async function restoreNativeProjects(): Promise<ProjectMeta[]> {
 if (!isTauri()) return [];
 const rows=await invoke<NativeProject[]>('list_project_records');
 for(const p of rows){try{const doc=deserializeDocument(p.document_json);localStorage.setItem(`dsp.project.${p.id}`,serializeDocument(doc));}catch{/* corrupt rows are left untouched for recovery */}}
 const nativeList=rows.map(p=>({id:p.id,title:p.title,updatedAt:p.updated_at,favorite:p.favorite,category:p.category}));
 const localList:ProjectMeta[]=JSON.parse(localStorage.getItem('dsp.projects')||'[]');
 const nativeIds=new Set(nativeList.map(p=>p.id));
 const list=[...nativeList,...localList.filter(p=>!nativeIds.has(p.id))].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 localStorage.setItem('dsp.projects',JSON.stringify(list)); return list;
}
export async function deleteNativeProject(id:string){if(isTauri())await invoke('delete_project_record',{id});}
