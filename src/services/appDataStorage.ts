import { invoke, isTauri } from '@tauri-apps/api/core';
const ALLOWED_KEYS=['dsp.settings','dsp.brands','dsp.certificates'] as const;
export type NativeAppData=Partial<Record<typeof ALLOWED_KEYS[number],string>>;
export async function persistAppData(key:typeof ALLOWED_KEYS[number],value:unknown):Promise<void>{
  if(!isTauri())return;
  await invoke('save_app_data',{key,valueJson:JSON.stringify(value)});
}
export async function restoreNativeAppData():Promise<NativeAppData>{
  if(!isTauri())return {};
  const data=await invoke<NativeAppData>('load_app_data');
  for(const key of ALLOWED_KEYS){const value=data[key];if(typeof value==='string')localStorage.setItem(key,value)}
  return data;
}
