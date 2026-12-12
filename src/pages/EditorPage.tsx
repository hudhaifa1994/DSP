
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/TopBar';
import LeftSidebar from '../components/LeftSidebar';
import EditorCanvas from '../components/EditorCanvas';
import PropertiesPanel from '../components/PropertiesPanel';
import LayersPanel from '../components/LayersPanel';
import { useEditorStore } from '../stores/editorStore';
import { createPage, uid, PAGE_SIZES, mmToPx } from '../types/design';
import { exportCanvasToFile, exportSvgString, exportDocumentPdf, type ExportFormat } from '../services/exportEngine';
import { runPreflight } from '../services/preflight';
import { useSettingsStore } from '../stores/settingsStore';
import { alignObjects, distributeObjects } from '../design-engine/alignment';
import { assignGroup, clearGroups } from '../design-engine/groups';
import { saveProject, exportProjectFile } from '../services/projects';
import { createDocument } from '../types/design';
import { Trash2, Copy, AlignLeft, AlignCenter, AlignRight, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, ArrowUpToLine, ArrowDownToLine, Settings2, Menu, SlidersHorizontal } from 'lucide-react';
import * as fabric from 'fabric';
import { renderPageToCanvas } from '../design-engine/fabricAdapter';

export default function EditorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const doc = useEditorStore(s => s.doc);
  const setDoc = useEditorStore(s => s.setDoc);
  const showGrid = useEditorStore(s => s.showGrid);
  const showGuides = useEditorStore(s => s.showGuides);
  const showSafeArea = useEditorStore(s => s.showSafeArea);
  const toggle = useEditorStore(s => s.toggle);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const removeObjects = useEditorStore(s => s.removeObjects);
  const markSaved = useEditorStore(s => s.markSaved);
  const settings = useSettingsStore();
  const [showExport, setShowExport] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [showPageSetup, setShowPageSetup] = useState(false);
  const [mobilePanel,setMobilePanel]=useState<'assets'|'properties'|null>(null);
  const [customWidth, setCustomWidth] = useState(210);
  const [customHeight, setCustomHeight] = useState(297);
  const [pageUnit, setPageUnit] = useState<'mm'|'inch'|'px'>('mm');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [dpi, setDpi] = useState(300);
  const defaultDpi = useSettingsStore(s => s.defaultDpi);
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  const issues = runPreflight(doc, dpi);
  const applyAlignment = (mode: Parameters<typeof alignObjects>[1], toPage = false) => {
    const selected = page.objects.filter(o => selectedIds.includes(o.id)); if (!selected.length) return;
    const aligned = alignObjects(selected, mode, page.width, page.height, toPage || selected.length === 1);
    const next = structuredClone(doc); const p = next.pages.find(x => x.id === next.activePageId)!;
    for (const a of aligned) { const target = p.objects.find(o => o.id === a.id); if (target) { target.x = a.x; target.y = a.y; } }
    setDoc(next);
  };
  const distribute = (axis: 'h'|'v') => {
    const selected = page.objects.filter(o => selectedIds.includes(o.id)); if (selected.length < 3) return;
    const arranged = distributeObjects(selected, axis); const next = structuredClone(doc); const p=next.pages.find(x=>x.id===next.activePageId)!;
    for(const a of arranged){const target=p.objects.find(o=>o.id===a.id);if(target){target.x=a.x;target.y=a.y;}} setDoc(next);
  };
  const duplicateSelection = () => { const next=structuredClone(doc); const p=next.pages.find(x=>x.id===next.activePageId)!; const groupIds=new Map<string,string>();const copies=p.objects.filter(o=>selectedIds.includes(o.id)).map(o=>{const copy={...structuredClone(o),id:uid('obj'),name:`${o.name} copy`,x:o.x+18,y:o.y+18};if(o.groupId){if(!groupIds.has(o.groupId))groupIds.set(o.groupId,uid('group'));copy.groupId=groupIds.get(o.groupId)}return copy});p.objects.push(...copies);setDoc(next);useEditorStore.getState().setSelected(copies.map(o=>o.id)); };
  const reorder = (front:boolean) => {const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;const selected=p.objects.filter(o=>selectedIds.includes(o.id));p.objects=p.objects.filter(o=>!selectedIds.includes(o.id));p.objects=front?[...p.objects,...selected]:[...selected,...p.objects];setDoc(next);};
  const groupSelection=()=>{if(selectedIds.length<2)return;const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;p.objects=assignGroup(p.objects,selectedIds,uid('group'));setDoc(next);};
  const ungroupSelection=()=>{const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;const result=clearGroups(p.objects,selectedIds);if(result===p.objects)return;p.objects=result;setDoc(next);};
  const flipSelection=(axis:'x'|'y')=>{if(!selectedIds.length)return;const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;for(const o of p.objects)if(selectedIds.includes(o.id)){if(axis==='x')o.flipX=!o.flipX;else o.flipY=!o.flipY;}setDoc(next);};
  const setPageSize=(width:number,height:number)=>{const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;p.width=width;p.height=height;setDoc(next);setShowPageSetup(false)};

  useEffect(()=>{
    const handler=(e:KeyboardEvent)=>{const mod=e.ctrlKey||e.metaKey;const key=e.key.toLowerCase();if(mod&&e.shiftKey&&key==='s'){e.preventDefault();void exportProjectFile(useEditorStore.getState().doc).catch(err=>alert(`Save As failed: ${String(err)}`))}else if(mod&&key==='n'){e.preventDefault();setDoc(createDocument())}else if(mod&&key==='o'){e.preventDefault();navigate('/projects')}else if(mod&&key==='s'){e.preventDefault();saveProject(useEditorStore.getState().doc);markSaved()}else if(mod&&key==='e'){e.preventDefault();setShowExport(true)}else if(mod&&key==='p'){e.preventDefault();setShowPrint(true)}else if(mod&&key==='z'){e.preventDefault();useEditorStore.getState().undo()}else if(mod&&key==='y'){e.preventDefault();useEditorStore.getState().redo()}else if(mod&&key==='d'){e.preventDefault();duplicateSelection()}else if(mod&&e.shiftKey&&key==='g'){e.preventDefault();ungroupSelection()}else if(mod&&key==='g'){e.preventDefault();groupSelection()}else if(mod&&key==='a'){e.preventDefault();useEditorStore.getState().setSelected(page.objects.map(o=>o.id))}else if(key==='delete'||key==='backspace'){if(selectedIds.length){e.preventDefault();removeObjects(selectedIds)}}};
    window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);
  },[page.objects,selectedIds,removeObjects,markSaved,doc,setDoc,navigate,duplicateSelection,groupSelection,ungroupSelection]);
  useEffect(()=>{if(!settings.autosave)return;const timer=window.setInterval(()=>{const state=useEditorStore.getState();if(state.dirty){saveProject(state.doc);state.markSaved()}},Math.max(1,settings.autosaveMinutes)*60_000);return()=>clearInterval(timer)},[settings.autosave,settings.autosaveMinutes]);

  const doExport = async () => {
    if (format === 'pdf') { await exportDocumentPdf(doc, dpi); setShowExport(false); return; }
    const el = document.createElement('canvas');
    const fc = new fabric.StaticCanvas(el, { width: page.width, height: page.height });
    await renderPageToCanvas(fc as any, page);
    const scale = dpi / 96;
    const out = document.createElement('canvas');
    out.width = Math.round(page.width * scale); out.height = Math.round(page.height * scale);
    const ctx = out.getContext('2d')!; ctx.scale(scale, scale); ctx.drawImage(el, 0, 0);
    if (format === 'svg') { exportSvgString(fc.toSVG(), `${doc.title}.svg`); }
    else await exportCanvasToFile(out, format, `${doc.title}.${format}`);
    fc.dispose(); setShowExport(false);
  };
  const addPage = () => { const next = structuredClone(doc); const p = createPage(`Page ${next.pages.length + 1}`, page.width, page.height, page.background); next.pages.push(p); next.activePageId = p.id; setDoc(next); };
  const dupPage = () => { const next = structuredClone(doc); const p = structuredClone(page); p.id = uid('page'); p.name += ' copy'; next.pages.push(p); setDoc(next); };
  const delPage = () => { if (doc.pages.length <= 1) return; const next = structuredClone(doc); next.pages = next.pages.filter(p => p.id !== page.id); next.activePageId = next.pages[0].id; setDoc(next); };

  return (
    <div className="h-screen flex flex-col">
      <TopBar onExport={() => setShowExport(true)} onPrint={() => setShowPrint(true)} />
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        <div className={`fixed inset-0 bottom-14 z-40 ${mobilePanel==='assets'?'block':'hidden'} md:relative md:inset-auto md:bottom-auto md:z-auto md:block`}>
          {mobilePanel==='assets'&&<button aria-label="Close assets panel" className="absolute inset-0 bg-black/40 md:hidden" onClick={()=>setMobilePanel(null)}/>}
          <div className="relative h-full w-64"><LeftSidebar/></div>
        </div>
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-1 border-b border-neutral-200 dark:border-neutral-700 text-sm overflow-x-auto">
            <button className="btn md:hidden" onClick={()=>setMobilePanel('assets')} title="Assets"><Menu size={15}/></button>
            <button className="btn md:hidden" onClick={()=>setMobilePanel('properties')} title="Properties"><SlidersHorizontal size={15}/></button>
            {doc.pages.map(p => <button key={p.id} onClick={() => { const n = structuredClone(doc); n.activePageId = p.id; setDoc(n, false); }} className={`btn ${p.id === page.id ? 'bg-blue-600 text-white' : ''}`}>{p.name}</button>)}
            <button className="btn" onClick={addPage}>+ {t('addPage')}</button>
            <button className="btn" onClick={dupPage}>{t('duplicatePage')}</button>
            <button className="btn" onClick={delPage}>{t('deletePage')}</button>
            <button className="btn" onClick={()=>{setCustomWidth(page.width/96*25.4);setCustomHeight(page.height/96*25.4);setShowPageSetup(true)}}><Settings2 size={14}/> {t('pageSize')}</button>
            <span className="flex-1" />
            <label className="flex items-center gap-1"><input type="checkbox" checked={showGrid} onChange={() => toggle('showGrid')} /> {t('grid')}</label>
          </div>
          <div className="flex items-center gap-1 px-3 py-1 border-b border-neutral-200 dark:border-neutral-700 overflow-x-auto">
            <button className="btn" title="Align left" onClick={()=>applyAlignment('left')}><AlignLeft size={15}/></button>
            <button className="btn" title="Center horizontally" onClick={()=>applyAlignment('center-h')}><AlignCenter size={15}/></button>
            <button className="btn" title="Align right" onClick={()=>applyAlignment('right')}><AlignRight size={15}/></button>
            <button className="btn" title="Align top" onClick={()=>applyAlignment('top')}><AlignVerticalJustifyStart size={15}/></button>
            <button className="btn" title="Center vertically" onClick={()=>applyAlignment('center-v')}><AlignVerticalJustifyCenter size={15}/></button>
            <button className="btn" title="Align bottom" onClick={()=>applyAlignment('bottom')}><AlignVerticalJustifyEnd size={15}/></button>
            <button className="btn" title="Distribute horizontally" onClick={()=>distribute('h')}>↔</button>
            <button className="btn" title="Distribute vertically" onClick={()=>distribute('v')}>↕</button>
            <button className="btn" title="Duplicate (Ctrl+D)" onClick={duplicateSelection}><Copy size={15}/></button>
            <button className="btn" title={t('group')} disabled={selectedIds.length<2} onClick={groupSelection}>⊞ {t('group')}</button>
            <button className="btn" title={t('ungroup')} disabled={!page.objects.some(o=>selectedIds.includes(o.id)&&o.groupId)} onClick={ungroupSelection}>⊟ {t('ungroup')}</button>
            <button className="btn" title="Bring to front" onClick={()=>reorder(true)}><ArrowUpToLine size={15}/></button>
            <button className="btn" title="Send to back" onClick={()=>reorder(false)}><ArrowDownToLine size={15}/></button>
            <button className="btn" title="Flip horizontally" onClick={()=>flipSelection('x')}>↔</button>
            <button className="btn" title="Flip vertically" onClick={()=>flipSelection('y')}>↕</button>
            <button className="btn" title="Delete selected" onClick={()=>removeObjects(selectedIds)}><Trash2 size={15}/></button>
            <span className="w-px h-5 bg-neutral-300 mx-1"/>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={showGuides} onChange={()=>toggle('showGuides')}/> {t('guides')}</label>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={showSafeArea} onChange={()=>toggle('showSafeArea')}/> {t('safeArea')}</label>
          </div>
          <EditorCanvas />
          <footer className="flex items-center gap-4 px-3 py-1 border-t border-neutral-200 dark:border-neutral-700 text-xs text-neutral-500">
            <span>{Math.round(page.width)} × {Math.round(page.height)} px</span>
            <span>{page.name}</span>
            <span>{page.objects.length} {t('selected')}</span>
            <span>{doc.colorMode}</span>
          </footer>
        </div>
        <div className={`${mobilePanel==='properties'?'fixed inset-0 bottom-14 z-40 block':'hidden'} md:relative md:inset-auto md:bottom-auto md:z-auto md:block md:w-72 md:shrink-0`}>
          {mobilePanel==='properties'&&<button aria-label="Close properties panel" className="absolute inset-0 bg-black/40 md:hidden" onClick={()=>setMobilePanel(null)}/>}
          <div className="absolute inset-y-0 end-0 w-72 overflow-y-auto border-s border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 md:static md:flex md:h-full md:w-auto md:flex-col">
            <PropertiesPanel />
            <LayersPanel />
          </div>
        </div>
      </div>
      {showPageSetup && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-[28rem]">
        <h3 className="font-bold mb-4">{t('pageSize')}</h3>
        <label className="block mb-3">Preset<select className="input w-full" defaultValue="custom" onChange={e=>{const size=PAGE_SIZES.find(s=>s.id===e.target.value);if(size){setCustomWidth(size.widthMm);setCustomHeight(size.heightMm);setPageUnit('mm')}}}><option value="custom">Custom</option>{PAGE_SIZES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="block mb-3">Unit<select className="input w-full" value={pageUnit} onChange={e=>setPageUnit(e.target.value as any)}><option value="mm">Millimeter</option><option value="inch">Inch</option><option value="px">Pixel</option></select></label>
        <div className="grid grid-cols-2 gap-3"><label>Width<input className="input w-full" type="number" min="1" value={Math.round(pageUnit==='mm'?customWidth:pageUnit==='inch'?customWidth/25.4:customWidth/25.4*96)} onChange={e=>setCustomWidth(pageUnit==='mm'?Number(e.target.value):pageUnit==='inch'?Number(e.target.value)*25.4:Number(e.target.value)/96*25.4)}/></label>
        <label>Height<input className="input w-full" type="number" min="1" value={Math.round(pageUnit==='mm'?customHeight:pageUnit==='inch'?customHeight/25.4:pageUnit==='px'?customHeight/25.4*96:customHeight)} onChange={e=>setCustomHeight(pageUnit==='mm'?Number(e.target.value):pageUnit==='inch'?Number(e.target.value)*25.4:Number(e.target.value)/96*25.4)}/></label></div>
        <div className="flex gap-2 justify-end mt-5"><button className="btn" onClick={()=>setShowPageSetup(false)}>{t('cancel')}</button><button className="btn-primary" onClick={()=>setPageSize(mmToPx(customWidth),mmToPx(customHeight))}>{t('confirm')}</button></div>
      </div></div>}
      {showExport && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-96">
          <h3 className="font-bold mb-3">{t('export')}</h3>
          <label className="block mb-2">{t('format')}<select className="input w-full" value={format} onChange={e => setFormat(e.target.value as ExportFormat)}><option value="pdf">PDF</option><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WEBP</option><option value="svg">SVG</option></select></label>
          <label className="block mb-2">{t('dpi')}<select className="input w-full" value={dpi} onChange={e => setDpi(Number(e.target.value))}><option value={150}>150</option><option value={300}>300</option><option value={600}>600</option></select></label>
          {issues.length > 0 && <div className="text-xs mb-2">{issues.map((i, k) => <div key={k} className={i.level === 'error' ? 'text-red-600' : 'text-amber-600'}>{i.message}</div>)}</div>}
          <div className="flex gap-2 justify-end"><button className="btn" onClick={() => setShowExport(false)}>{t('cancel')}</button><button className="btn-primary" onClick={doExport}>{t('download')}</button></div>
        </div>
      </div>}
      {showPrint && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-96">
          <h3 className="font-bold mb-3">{t('print')}</h3>
          <p className="text-sm mb-2">{t('pageSize')}: {Math.round(page.width)}×{Math.round(page.height)}px · {dpi} DPI</p>
          <p className="text-xs text-neutral-500 mb-2">Create a high-resolution PDF at the document page size, then print it using your system PDF viewer.</p>
          {issues.map((i, k) => <div key={k} className="text-xs text-amber-600">{i.message}</div>)}
          <div className="flex gap-2 justify-end mt-3"><button className="btn" onClick={() => setShowPrint(false)}>{t('cancel')}</button><button className="btn-primary" onClick={async()=>{await exportDocumentPdf(doc,dpi);setShowPrint(false)}}>{t('export')} PDF</button></div>
        </div>
      </div>}
    </div>
  );
}
