import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import { restoreNativeProjects } from './services/nativeStorage';
import { restoreNativeAppData } from './services/appDataStorage';
import { restoreCustomFontFaces } from './modules/typography/fonts';
import { useSettingsStore } from './stores/settingsStore';
import { setLanguage } from './i18n';
const HomePage = lazy(() => import('./pages/HomePage'));
const EditorPage = lazy(() => import('./pages/EditorPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const FontsPage = lazy(() => import('./pages/FontsPage'));
const IconsPage = lazy(() => import('./pages/IconsPage'));
const BulkPage = lazy(() => import('./pages/BulkPage'));
const CertificatesPage = lazy(() => import('./pages/CertificatesPage'));
const BrandPage = lazy(() => import('./pages/BrandPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AiPage = lazy(() => import('./pages/AiPage'));
const PrintPage = lazy(() => import('./pages/PrintPage'));
function Startup({onReady}:{onReady:()=>void}) {
  useEffect(()=>{let active=true;void(async()=>{
    try{
      const native=await restoreNativeAppData();
      const raw=native['dsp.settings'];
      if(raw){const stored=JSON.parse(raw);useSettingsStore.getState().set(stored);if(stored.lang)setLanguage(stored.lang);document.documentElement.classList.toggle('dark',stored.theme==='dark')}
    }catch(error){console.error('Native app data restoration failed',error)}
    await Promise.allSettled([restoreNativeProjects(),restoreCustomFontFaces()]);
    if(active)onReady()
  })();return()=>{active=false}},[onReady]);return null;
}
export default function App() {
 const [ready,setReady]=useState(false);const onReady=useCallback(()=>setReady(true),[]);
 return <BrowserRouter><Startup onReady={onReady}/>{ready?<Suspense fallback={<div className="p-8 text-neutral-500">Loading Design Studio Pro…</div>}><Routes><Route element={<AppLayout/>}>
  <Route path="/" element={<HomePage/>}/><Route path="/templates" element={<TemplatesPage/>}/><Route path="/projects" element={<ProjectsPage/>}/><Route path="/fonts" element={<FontsPage/>}/><Route path="/icons" element={<IconsPage/>}/><Route path="/bulk" element={<BulkPage/>}/><Route path="/certificates" element={<CertificatesPage/>}/><Route path="/brand" element={<BrandPage/>}/><Route path="/print" element={<PrintPage/>}/><Route path="/ai" element={<AiPage/>}/><Route path="/settings" element={<SettingsPage/>}/>
 </Route><Route path="/editor" element={<EditorPage/>}/></Routes></Suspense>:<div className="p-8 text-neutral-500">Loading local workspace…</div>}</BrowserRouter>;
}
