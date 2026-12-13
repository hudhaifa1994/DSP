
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
import { assertRasterDimensions, exportCanvasToFile, exportSvgString, exportDocumentPdf, type ExportFormat } from '../services/exportEngine';
import { runPreflight, type PreflightCode } from '../services/preflight';
import { useSettingsStore } from '../stores/settingsStore';
import { alignObjects, distributeObjects } from '../design-engine/alignment';
import { assignGroup, clearGroups } from '../design-engine/groups';
import type { PathBooleanOperation } from '../design-engine/pathBoolean';
import { addProofComment, getProofComments, getProofStatus, setProofStatus, type ProofStatus } from '../services/proofReview';
import { saveProject, exportProjectFile } from '../services/projects';
import { createDocument } from '../types/design';
import { Trash2, Copy, AlignLeft, AlignCenter, AlignRight, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, ArrowUpToLine, ArrowDownToLine, Settings2, Menu, SlidersHorizontal } from 'lucide-react';
import * as fabric from 'fabric';
import { renderPageToCanvas } from '../design-engine/fabricAdapter';

const PREFLIGHT_TRANSLATIONS: Record<PreflightCode, string> = {
  outsidePage: 'preflightOutsidePage', arabicDirection: 'preflightArabicDirection',
  unresolvedPlaceholder: 'preflightUnresolvedPlaceholder', smallText: 'preflightSmallText',
  fontNotBundled: 'preflightFontNotBundled', lowResolution: 'preflightLowResolution', emptyPage: 'preflightEmptyPage', noPages: 'preflightNoPages',
};

export default function EditorPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const doc = useEditorStore(s => s.doc);
  const setDoc = useEditorStore(s => s.setDoc);
  const showGrid = useEditorStore(s => s.showGrid);
  const showGuides = useEditorStore(s => s.showGuides);
  const showSafeArea = useEditorStore(s => s.showSafeArea);
  const showBleed = useEditorStore(s => s.showBleed);
  const showCropMarks = useEditorStore(s => s.showCropMarks);
  const toggle = useEditorStore(s => s.toggle);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const removeObjects = useEditorStore(s => s.removeObjects);
  const markSaved = useEditorStore(s => s.markSaved);
  const settings = useSettingsStore();
  const [showExport, setShowExport] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [showPageSetup, setShowPageSetup] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [mobilePanel,setMobilePanel]=useState<'assets'|'properties'|null>(null);
  const [customWidth, setCustomWidth] = useState(210);
  const [customHeight, setCustomHeight] = useState(297);
  const [pageUnit, setPageUnit] = useState<'mm'|'inch'|'px'>('mm');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [dpi, setDpi] = useState(() => useSettingsStore.getState().defaultDpi);
  const [bleedMm, setBleedMm] = useState(0);
  const [cropMarks, setCropMarks] = useState(false);
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  const issues = runPreflight(doc, dpi, format === 'pdf' ? bleedMm : 0, format === 'pdf' ? 'all' : 'active');
  const printIssues = runPreflight(doc, dpi, bleedMm, 'all');
  const formatIssue = (issue: (typeof issues)[number]) => {
    const message = issue.params ? t(PREFLIGHT_TRANSLATIONS[issue.code], issue.params) : t(PREFLIGHT_TRANSLATIONS[issue.code]);
    return issue.pageName ? `${issue.pageName}: ${message}` : message;
  };
  const proofStatus = getProofStatus(doc);
  const proofComments = getProofComments(doc);
  const proofStatusLabel = t(proofStatus === 'draft' ? 'proofDraft' : proofStatus === 'approved' ? 'proofApproved' : 'proofInReview');
  const selectedAnchor = selectedIds.length === 1 ? page.objects.find(object => object.id === selectedIds[0]) : undefined;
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
  const applyPathOperation=async(operation:PathBooleanOperation)=>{
    if(selectedIds.length!==2)return;
    const pageId=page.id;const selection=[...selectedIds];
    try{
      const {booleanPathOperation}=await import('../design-engine/pathBoolean');
      const state=useEditorStore.getState();
      if(state.doc.activePageId!==pageId||state.selectedIds.length!==selection.length||selection.some(id=>!state.selectedIds.includes(id)))return;
      const currentPage=state.doc.pages.find(x=>x.id===pageId);
      if(!currentPage)return;
      const selected=currentPage.objects.filter(o=>selection.includes(o.id));
      if(selected.length!==2)return;
      const result=booleanPathOperation(selected,operation);
      const next=structuredClone(state.doc);const p=next.pages.find(x=>x.id===pageId)!;
      const ids=new Set(selected.map(o=>o.id));const firstIndex=p.objects.findIndex(o=>ids.has(o.id));
      p.objects=p.objects.filter(o=>!ids.has(o.id));p.objects.splice(Math.max(0,firstIndex),0,result);
      setDoc(next);useEditorStore.getState().setSelected([result.id]);
    }catch(error){alert(`Path ${operation} failed: ${error instanceof Error?error.message:String(error)}`)}
  };
  const flipSelection=(axis:'x'|'y')=>{if(!selectedIds.length)return;const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;for(const o of p.objects)if(selectedIds.includes(o.id)){if(axis==='x')o.flipX=!o.flipX;else o.flipY=!o.flipY;}setDoc(next);};
  const setPageSize=(width:number,height:number)=>{
    const maximum = mmToPx(5_000);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || width > maximum || height > maximum) {
      alert('Page dimensions must be greater than zero and no larger than 5,000 mm.');
      return;
    }
    const next=structuredClone(doc);const p=next.pages.find(x=>x.id===next.activePageId)!;p.width=width;p.height=height;setDoc(next);setShowPageSetup(false);
  };
  const changeProofStatus=(status:ProofStatus)=>setDoc(setProofStatus(doc,status));
  const addComment=()=>{
    try{setDoc(addProofComment(doc,reviewComment,reviewerName,selectedAnchor?.id));setReviewComment('')}
    catch(error){alert(error instanceof Error?error.message:String(error))}
  };

  useEffect(()=>{
    const handler=(e:KeyboardEvent)=>{const mod=e.ctrlKey||e.metaKey;const key=e.key.toLowerCase();if(mod&&e.shiftKey&&key==='s'){e.preventDefault();void exportProjectFile(useEditorStore.getState().doc).catch(err=>alert(`Save As failed: ${String(err)}`))}else if(mod&&key==='n'){e.preventDefault();setDoc(createDocument())}else if(mod&&key==='o'){e.preventDefault();navigate('/projects')}else if(mod&&key==='s'){e.preventDefault();saveProject(useEditorStore.getState().doc);markSaved()}else if(mod&&key==='e'){e.preventDefault();setShowExport(true)}else if(mod&&key==='p'){e.preventDefault();setShowPrint(true)}else if(mod&&key==='z'){e.preventDefault();useEditorStore.getState().undo()}else if(mod&&key==='y'){e.preventDefault();useEditorStore.getState().redo()}else if(mod&&key==='d'){e.preventDefault();duplicateSelection()}else if(mod&&e.shiftKey&&key==='g'){e.preventDefault();ungroupSelection()}else if(mod&&key==='g'){e.preventDefault();groupSelection()}else if(mod&&key==='a'){e.preventDefault();useEditorStore.getState().setSelected(page.objects.map(o=>o.id))}else if(key==='delete'||key==='backspace'){if(selectedIds.length){e.preventDefault();removeObjects(selectedIds)}}};
    window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);
  },[page.objects,selectedIds,removeObjects,markSaved,doc,setDoc,navigate,duplicateSelection,groupSelection,ungroupSelection]);
  useEffect(()=>{if(!settings.autosave)return;const timer=window.setInterval(()=>{const state=useEditorStore.getState();if(state.dirty){saveProject(state.doc);state.markSaved()}},Math.max(1,settings.autosaveMinutes)*60_000);return()=>clearInterval(timer)},[settings.autosave,settings.autosaveMinutes]);

  const doExport = async () => {
    try {
      if (format === 'pdf') {
        await exportDocumentPdf(doc, dpi, { bleedMm, cropMarks });
        setShowExport(false);
        return;
      }
      assertRasterDimensions(Math.ceil(page.width), Math.ceil(page.height));
      const canvasElement = document.createElement('canvas');
      const canvas = new fabric.StaticCanvas(canvasElement, { width: page.width, height: page.height });
      try {
        await renderPageToCanvas(canvas, page);
        if (format === 'svg') {
          exportSvgString(canvas.toSVG(), `${doc.title}.svg`);
        } else {
          const scale = dpi / 96;
          const output = document.createElement('canvas');
          output.width = Math.round(page.width * scale);
          output.height = Math.round(page.height * scale);
          assertRasterDimensions(output.width, output.height);
          const context = output.getContext('2d');
          if (!context) throw new Error('Canvas rendering is unavailable in this environment');
          context.scale(scale, scale);
          context.drawImage(canvasElement, 0, 0);
          await exportCanvasToFile(output, format, `${doc.title}.${format}`);
        }
        setShowExport(false);
      } finally {
        await canvas.dispose();
      }
    } catch (error) {
      alert(`${t('export')} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const doPrintExport = async () => {
    try {
      await exportDocumentPdf(doc, dpi, { bleedMm, cropMarks });
      setShowPrint(false);
    } catch (error) {
      alert(`${t('print')} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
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
            <button className="btn" onClick={()=>setShowReview(true)}>{t('proofReview')} · {proofStatusLabel}</button>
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
            <span className="w-px h-5 bg-neutral-300 mx-1"/>
            <button className="btn" title="Union selected paths" disabled={selectedIds.length!==2} onClick={()=>applyPathOperation('unite')}>Union</button>
            <button className="btn" title="Subtract the later layer object from the earlier layer object" disabled={selectedIds.length!==2} onClick={()=>applyPathOperation('subtract')}>Subtract</button>
            <button className="btn" title="Keep only the overlap" disabled={selectedIds.length!==2} onClick={()=>applyPathOperation('intersect')}>Intersect</button>
            <button className="btn" title="Keep non-overlapping areas" disabled={selectedIds.length!==2} onClick={()=>applyPathOperation('exclude')}>Exclude</button>
            <button className="btn" title="Bring to front" onClick={()=>reorder(true)}><ArrowUpToLine size={15}/></button>
            <button className="btn" title="Send to back" onClick={()=>reorder(false)}><ArrowDownToLine size={15}/></button>
            <button className="btn" title="Flip horizontally" onClick={()=>flipSelection('x')}>↔</button>
            <button className="btn" title="Flip vertically" onClick={()=>flipSelection('y')}>↕</button>
            <button className="btn" title="Delete selected" onClick={()=>removeObjects(selectedIds)}><Trash2 size={15}/></button>
            <span className="w-px h-5 bg-neutral-300 mx-1"/>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={showGuides} onChange={()=>toggle('showGuides')}/> {t('guides')}</label>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={showSafeArea} onChange={()=>toggle('showSafeArea')}/> {t('safeArea')}</label>
            <label className="flex items-center gap-1 text-xs" title="Visual guide only; does not change exported PDF size"><input type="checkbox" checked={showBleed} onChange={()=>toggle('showBleed')}/> {t('bleed')} (3 mm)</label>
            <label className="flex items-center gap-1 text-xs" title="Visual guide only; crop marks are not included in exports"><input type="checkbox" checked={showCropMarks} onChange={()=>toggle('showCropMarks')}/> {t('cropMarks')}</label>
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
      {showReview && <div role="dialog" aria-modal="true" aria-labelledby="proof-review-title" className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <section className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-full max-w-xl max-h-[90vh] flex flex-col">
          <h3 id="proof-review-title" className="font-bold text-lg mb-3">{t('proofReview')}</h3>
          <div className="flex flex-wrap items-center gap-2 mb-4"><span className="text-sm">{t('proofStatus')}:</span>
            {(['draft','in-review','approved'] as ProofStatus[]).map(status=><button key={status} className={`btn ${proofStatus===status?'bg-blue-600 text-white':''}`} aria-pressed={proofStatus===status} onClick={()=>changeProofStatus(status)}>{t(status==='draft'?'proofDraft':status==='approved'?'proofApproved':'proofInReview')}</button>)}
          </div>
          <div className="border rounded p-3 overflow-y-auto min-h-24 max-h-64 space-y-3">
            {proofComments.map(comment=>{
              const anchor=doc.pages.flatMap(p=>p.objects).find(object=>object.id===comment.objectId);
              return <article key={comment.id} className="border-b last:border-0 pb-2 last:pb-0">
                <div className="flex justify-between gap-2 text-xs text-neutral-500"><b>{comment.author}</b><time>{new Date(comment.createdAt).toLocaleString(i18n.language)}</time></div>
                {anchor&&<div className="text-xs text-blue-700 dark:text-blue-300 mt-1">{t('anchoredTo',{name:anchor.name})}</div>}
                <p className="text-sm whitespace-pre-wrap break-words mt-1">{comment.text}</p>
              </article>;
            })}
            {!proofComments.length&&<p className="text-sm text-neutral-500">{t('noResults')}</p>}
          </div>
          <label className="block mt-4 text-sm">{t('reviewerName')}<input className="input w-full mt-1" maxLength={80} value={reviewerName} onChange={event=>setReviewerName(event.target.value)} /></label>
          {selectedAnchor?<p className="text-xs text-blue-700 dark:text-blue-300 mt-2">{t('anchoredTo',{name:selectedAnchor.name})}</p>:<p className="text-xs text-neutral-500 mt-2">{t('pageLevelComment')}</p>}
          <label className="block mt-2 text-sm">{t('proofComment')}<textarea className="input w-full mt-1 min-h-20" maxLength={2000} value={reviewComment} onChange={event=>setReviewComment(event.target.value)} /></label>
          <div className="flex justify-end gap-2 mt-4"><button className="btn" onClick={()=>setShowReview(false)}>{t('close')}</button><button className="btn-primary" disabled={!reviewComment.trim()} onClick={addComment}>{t('addComment')}</button></div>
        </section>
      </div>}
      {showPageSetup && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-[28rem]">
        <h3 className="font-bold mb-4">{t('pageSize')}</h3>
        <label className="block mb-3">Preset<select className="input w-full" defaultValue="custom" onChange={e=>{const size=PAGE_SIZES.find(s=>s.id===e.target.value);if(size){setCustomWidth(size.widthMm);setCustomHeight(size.heightMm);setPageUnit('mm')}}}><option value="custom">Custom</option>{PAGE_SIZES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="block mb-3">Unit<select className="input w-full" value={pageUnit} onChange={e=>setPageUnit(e.target.value as typeof pageUnit)}><option value="mm">Millimeter</option><option value="inch">Inch</option><option value="px">Pixel</option></select></label>
        <div className="grid grid-cols-2 gap-3"><label>Width<input className="input w-full" type="number" min="1" value={Math.round(pageUnit==='mm'?customWidth:pageUnit==='inch'?customWidth/25.4:customWidth/25.4*96)} onChange={e=>setCustomWidth(pageUnit==='mm'?Number(e.target.value):pageUnit==='inch'?Number(e.target.value)*25.4:Number(e.target.value)/96*25.4)}/></label>
        <label>Height<input className="input w-full" type="number" min="1" value={Math.round(pageUnit==='mm'?customHeight:pageUnit==='inch'?customHeight/25.4:pageUnit==='px'?customHeight/25.4*96:customHeight)} onChange={e=>setCustomHeight(pageUnit==='mm'?Number(e.target.value):pageUnit==='inch'?Number(e.target.value)*25.4:Number(e.target.value)/96*25.4)}/></label></div>
        <div className="flex gap-2 justify-end mt-5"><button className="btn" onClick={()=>setShowPageSetup(false)}>{t('cancel')}</button><button className="btn-primary" onClick={()=>setPageSize(mmToPx(customWidth),mmToPx(customHeight))}>{t('confirm')}</button></div>
      </div></div>}
      {showExport && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-96">
          <h3 className="font-bold mb-3">{t('export')}</h3>
          <label className="block mb-2">{t('format')}<select className="input w-full" value={format} onChange={e => setFormat(e.target.value as ExportFormat)}><option value="pdf">PDF</option><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WEBP</option><option value="svg">SVG</option></select></label>
          <label className="block mb-2">{t('dpi')}<select className="input w-full" value={dpi} onChange={e => setDpi(Number(e.target.value))}><option value={150}>150</option><option value={300}>300</option><option value={600}>600</option></select></label>
          {format==='pdf'&&<><label className="block mb-2">{t('bleedAllowance')}<select className="input w-full" value={bleedMm} onChange={e=>setBleedMm(Number(e.target.value))}><option value={0}>0 mm</option><option value={3}>3 mm</option><option value={5}>5 mm</option></select></label><label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={cropMarks} onChange={e=>setCropMarks(e.target.checked)}/>{t('exportCropMarks')}</label></>}
          {issues.length > 0 && <div className="text-xs mb-2">{issues.map((i, k) => <div key={k} className={i.level === 'error' ? 'text-red-600' : 'text-amber-600'}>{formatIssue(i)}</div>)}</div>}
          <div className="flex gap-2 justify-end"><button className="btn" onClick={() => setShowExport(false)}>{t('cancel')}</button><button className="btn-primary" onClick={doExport}>{t('download')}</button></div>
        </div>
      </div>}
      {showPrint && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-neutral-900 rounded-lg p-6 w-96">
          <h3 className="font-bold mb-3">{t('print')}</h3>
          <p className="text-sm mb-2">{t('pageSize')}: {Math.round(page.width)}×{Math.round(page.height)}px · {dpi} DPI</p>
          <p className="text-xs text-neutral-500 mb-2">PDF includes the selected bleed and crop-mark settings. Export remains raster artwork; no CMYK or PDF/X profile is applied.</p>
          <label className="block mb-2">{t('bleedAllowance')}<select className="input w-full" value={bleedMm} onChange={e=>setBleedMm(Number(e.target.value))}><option value={0}>0 mm</option><option value={3}>3 mm</option><option value={5}>5 mm</option></select></label>
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={cropMarks} onChange={e=>setCropMarks(e.target.checked)}/>{t('exportCropMarks')}</label>
          {printIssues.map((i, k) => <div key={k} className="text-xs text-amber-600">{formatIssue(i)}</div>)}
          <div className="flex gap-2 justify-end mt-3"><button className="btn" onClick={() => setShowPrint(false)}>{t('cancel')}</button><button className="btn-primary" onClick={()=>void doPrintExport()}>{t('export')} PDF</button></div>
        </div>
      </div>}
    </div>
  );
}
