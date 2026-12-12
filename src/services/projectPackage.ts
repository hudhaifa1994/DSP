import JSZip from 'jszip';
import type { DesignDocument } from '../types/design';
import { deserializeDocument, serializeDocument } from '../design-engine/serialize';
const MAX_COMPRESSED=50*1024*1024;
const MAX_EXPANDED=50*1024*1024;
const MAX_ENTRIES=1000;
export async function createProjectPackage(doc:DesignDocument):Promise<Uint8Array>{
  const projectJson=serializeDocument(doc);
  if(projectJson.length>MAX_EXPANDED)throw new Error('Project file exceeds the 50 MB limit');
  const zip=new JSZip();
  zip.file('project.json',projectJson);
  zip.file('manifest.json',JSON.stringify({format:'DesignStudioPro',version:1,projectId:doc.id,title:doc.title,createdAt:doc.createdAt,updatedAt:doc.updatedAt},null,2));
  return zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6}});
}
export async function openProjectPackage(input:Uint8Array|ArrayBuffer|Blob):Promise<DesignDocument>{
  const zip=await JSZip.loadAsync(input);
  const entries=Object.values(zip.files);
  if(entries.length>MAX_ENTRIES)throw new Error('Project archive contains too many entries');
  let expanded=0;
  for(const entry of entries){
    if(entry.name.startsWith('/')||entry.name.includes('\\')||entry.name.split('/').includes('..'))throw new Error('Unsafe project archive path');
    expanded+=(entry as any)._data?.uncompressedSize||0;
    if(expanded>MAX_EXPANDED)throw new Error('Expanded project exceeds 50 MB');
  }
  const project=zip.file('project.json');
  if(!project)throw new Error('Project archive is missing project.json');
  return deserializeDocument(await project.async('string'));
}
export function isZipHeader(header:Uint8Array):boolean{return header[0]===0x50&&header[1]===0x4b;}
export const PROJECT_PACKAGE_LIMIT=MAX_COMPRESSED;
