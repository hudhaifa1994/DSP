import type { DesignDocument } from '../types/design';
import { deserializeDocument } from '../design-engine/serialize';
import { listProjects, type ProjectMeta } from './projects';
import { persistAppData } from './appDataStorage';
import { invoke,isTauri } from '@tauri-apps/api/core';
import { deleteNativeProject, persistNativeProject } from './nativeStorage';
const MAX_BACKUP_BYTES=100*1024*1024;
interface BackupPayload { format:'DesignStudioProBackup'; version:1; createdAt:string; settings:unknown; brands:unknown[]; certificates:unknown[]; projects:{meta:ProjectMeta;document:DesignDocument}[]; }
export function buildBackupPayload(storage:Storage=localStorage):BackupPayload {
  const projects=listProjects().map(meta=>{const json=storage.getItem(`dsp.project.${meta.id}`);if(!json)return null;try{return{meta,document:deserializeDocument(json)}}catch{return null}}).filter((x):x is {meta:ProjectMeta;document:DesignDocument}=>!!x);
  return {format:'DesignStudioProBackup',version:1,createdAt:new Date().toISOString(),settings:parseJson(storage.getItem('dsp.settings'),'settings'),brands:parseJson(storage.getItem('dsp.brands'),'brands'),certificates:parseJson(storage.getItem('dsp.certificates'),'certificates'),projects};
}
function parseJson(raw:string|null,label:string):any {if(!raw)return label==='brands'||label==='certificates'?[]:{};try{return JSON.parse(raw)}catch{throw new Error(`Stored ${label} data is corrupt`)}}
export function serializeBackup(payload=buildBackupPayload()):string {const text=JSON.stringify(payload);if(new TextEncoder().encode(text).byteLength>MAX_BACKUP_BYTES)throw new Error('Backup exceeds 100 MB');return text}
async function readBlobText(blob:Blob):Promise<string>{if(typeof blob.text==='function')return blob.text();if(typeof blob.arrayBuffer==='function')return new TextDecoder().decode(await blob.arrayBuffer());return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(reader.error||new Error('Could not read backup file'));reader.readAsText(blob)})}
export async function restoreBackupFile(file:File):Promise<{projects:number}> {
  if(file.size>MAX_BACKUP_BYTES)throw new Error('Backup exceeds 100 MB');
  const raw=JSON.parse(await readBlobText(file)) as Partial<BackupPayload>;
  if(raw.format!=='DesignStudioProBackup'||raw.version!==1||!Array.isArray(raw.projects)||!Array.isArray(raw.brands)||!Array.isArray(raw.certificates))throw new Error('Unsupported or invalid backup file');
  if(raw.projects.length>100)throw new Error('Backup has too many projects');
  const validated=raw.projects.map(entry=>{if(!entry?.meta?.id||!entry.document)throw new Error('Malformed project entry');const document=deserializeDocument(JSON.stringify(entry.document));if(document.id!==entry.meta.id)throw new Error('Backup project ID mismatch');return{meta:entry.meta,document}});
  const settings=raw.settings&&typeof raw.settings==='object'?raw.settings:{};
  // All input is validated before existing local records are modified.
  localStorage.setItem('dsp.settings',JSON.stringify(settings));localStorage.setItem('dsp.brands',JSON.stringify(raw.brands));localStorage.setItem('dsp.certificates',JSON.stringify(raw.certificates));
  const old=listProjects();const ids=new Set(validated.map(p=>p.meta.id));
  for(const p of old)if(!ids.has(p.id)){localStorage.removeItem(`dsp.project.${p.id}`);await deleteNativeProject(p.id)}
  localStorage.setItem('dsp.projects',JSON.stringify(validated.map(p=>p.meta)));
  for(const p of validated){localStorage.setItem(`dsp.project.${p.meta.id}`,JSON.stringify(p.document));await persistNativeProject(p.document,p.meta)}
  await persistAppData('dsp.settings',settings);await persistAppData('dsp.brands',raw.brands);await persistAppData('dsp.certificates',raw.certificates);
  return{projects:validated.length};
}
export function downloadBackup():void {const text=serializeBackup();const blob=new Blob([text],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`DesignStudioPro-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function createNativeDatabaseBackup():Promise<string>{if(!isTauri())throw new Error('Native SQLite backup is available in the desktop app');return invoke<string>('backup_database')}
