import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isTauri } from '@tauri-apps/api/core';
import { setLanguage } from '../i18n';
import { useSettingsStore } from '../stores/settingsStore';
import { createNativeDatabaseBackup, downloadBackup, restoreBackupFile } from '../services/backup';
export default function SettingsPage() {
  const { t, i18n } = useTranslation(); const s = useSettingsStore();const fileRef=useRef<HTMLInputElement>(null);const [backupStatus,setBackupStatus]=useState('');
  const lang = (v: string) => { setLanguage(v); s.set({lang:v}); };
  const theme = (v: 'light'|'dark') => { s.set({theme:v}); document.documentElement.classList.toggle('dark',v==='dark'); };
  const nativeBackup=async()=>{try{const path=await createNativeDatabaseBackup();setBackupStatus(`SQLite backup created: ${path}`)}catch(e){setBackupStatus(`Backup failed: ${String(e)}`)}};
  const restore=async(file?:File)=>{if(!file)return;if(!confirm('Restore this backup? Current projects and local records will be replaced.'))return;try{const result=await restoreBackupFile(file);setBackupStatus(`Restored ${result.projects} projects and ${result.fonts} custom fonts. Restarting…`);setTimeout(()=>location.reload(),400)}catch(e){setBackupStatus(`Restore failed: ${String(e)}`)}};
  return <div className="p-8 max-w-3xl mx-auto"><h1 className="text-2xl font-bold mb-6">{t('settings')}</h1>
    <div className="space-y-4">
      <label className="setting-row">{t('language')}<select className="input" value={i18n.language} onChange={e=>lang(e.target.value)}><option value="ar">العربية</option><option value="en">English</option></select></label>
      <label className="setting-row">{t('theme')}<select className="input" value={s.theme} onChange={e=>theme(e.target.value as any)}><option value="dark">{t('dark')}</option><option value="light">{t('light')}</option></select></label>
      <label className="setting-row">{t('autosave')}<input type="checkbox" checked={s.autosave} onChange={e=>s.set({autosave:e.target.checked})}/></label>
      <label className="setting-row">Autosave interval (minutes)<input className="input w-28" type="number" min={1} max={60} value={s.autosaveMinutes} onChange={e=>s.set({autosaveMinutes:Number(e.target.value)})}/></label>
      <label className="setting-row">Default export DPI<select className="input" value={s.defaultDpi} onChange={e=>s.set({defaultDpi:Number(e.target.value)})}><option value={150}>150 DPI</option><option value={300}>300 DPI</option><option value={600}>600 DPI</option></select></label>
      <label className="setting-row">Projects folder<input className="input w-72" value={s.projectPath} onChange={e=>s.set({projectPath:e.target.value})} placeholder="App data folder"/></label>
      <label className="setting-row">Export folder<input className="input w-72" value={s.exportPath} onChange={e=>s.set({exportPath:e.target.value})} placeholder="Downloads default"/></label>
      <button className="btn" onClick={()=>{localStorage.removeItem('dsp.settings');location.reload()}}>Restore defaults</button>
      <section className="border rounded p-4 mt-8"><h2 className="font-bold mb-2">Backup and restore</h2><p className="text-xs text-neutral-500 mb-3">The portable JSON backup includes settings, brand profiles, local certificate records, project metadata, project documents and imported custom font files. Backups are limited to 100 MB.</p>
        <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={async()=>{try{await downloadBackup();setBackupStatus('Backup download started.')}catch(e){setBackupStatus(String(e))}}}>Download local backup</button><button className="btn" onClick={()=>fileRef.current?.click()}>Restore from backup…</button>{isTauri()&&<button className="btn" onClick={()=>void nativeBackup()}>Create SQLite backup</button>}<input ref={fileRef} className="hidden" type="file" accept=".json,application/json" onChange={e=>void restore(e.target.files?.[0])}/></div>
        {backupStatus&&<p role="status" className="text-xs mt-3 break-all">{backupStatus}</p>}
      </section>
      <p className="text-xs text-neutral-500">Browser preview uses local storage. Tauri mirrors settings, brands and certificate records in SQLite. Project and export folder text fields are preferences only; native folder-picker integration remains to be completed.</p>
    </div></div>;
}
