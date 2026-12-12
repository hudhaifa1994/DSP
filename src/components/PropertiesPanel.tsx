
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ImageCropDialog from './ImageCropDialog';
import { useEditorStore } from '../stores/editorStore';
import { allFonts } from '../modules/typography/fonts';
import { BRAND_PALETTES } from '../design-engine/color';
import { removeFlatBackground } from '../services/backgroundRemoval';

export default function PropertiesPanel() {
  const [cropOpen,setCropOpen]=useState(false);
  const [removalTolerance,setRemovalTolerance]=useState(55);
  const [removingBackground,setRemovingBackground]=useState(false);
  const [backgroundStatus,setBackgroundStatus]=useState('');
  const { t } = useTranslation();
  const doc = useEditorStore(s => s.doc);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const updateObject = useEditorStore(s => s.updateObject);
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  const obj = page.objects.find(o => selectedIds.includes(o.id));
  if (!obj) return <aside className="w-64 border-s border-neutral-200 dark:border-neutral-700 p-3 text-sm text-neutral-500">{t('noResults')}</aside>;
  const Num = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <label className="flex items-center justify-between gap-2 py-1"><span>{label}</span>
      <input type="number" className="input w-24" value={Math.round(value)} onChange={e => onChange(Number(e.target.value))} /></label>
  );
  const removeBackground = async () => {
    if (obj.type !== 'image' || !obj.src || removingBackground) return;
    setRemovingBackground(true); setBackgroundStatus('');
    try {
      const result = await removeFlatBackground(obj.src, removalTolerance);
      const originalSrc = obj.imageOriginalSrc || obj.src;
      updateObject(obj.id, {
        src: result.dataUrl,
        imageWidth: obj.imageWidth || obj.originalImageWidth || obj.width,
        imageHeight: obj.imageHeight || obj.originalImageHeight || obj.height,
        imageOriginalSrc: originalSrc,
        originalImageWidth: obj.originalImageWidth || obj.imageWidth || obj.width,
        originalImageHeight: obj.originalImageHeight || obj.imageHeight || obj.height,
      });
      const percentage = result.totalPixels ? Math.round(result.removedPixels / result.totalPixels * 100) : 0;
      setBackgroundStatus(`Removed background from about ${percentage}% of pixels. Use Restore original to undo.`);
    } catch (error) { setBackgroundStatus(`Background removal failed: ${String(error)}`); }
    finally { setRemovingBackground(false); }
  };
  return (
    <>
    <aside className="w-72 border-s border-neutral-200 dark:border-neutral-700 p-3 text-sm overflow-y-auto">
      <h3 className="font-bold mb-2">{obj.name}</h3>
      <Num label={t('position')} value={obj.x} onChange={v => updateObject(obj.id, { x: v })} />
      <Num label={t('width')} value={obj.width} onChange={v => updateObject(obj.id, { width: v })} />
      <Num label={t('height')} value={obj.height} onChange={v => updateObject(obj.id, { height: v })} />
      <Num label={t('rotation')} value={obj.rotation} onChange={v => updateObject(obj.id, { rotation: v })} />
      <label className="flex items-center justify-between py-1"><span>{t('opacity')}</span>
        <input type="range" min={0} max={1} step={0.05} value={obj.opacity} onChange={e => updateObject(obj.id, { opacity: Number(e.target.value) })} /></label>
      <label className="flex items-center justify-between py-1"><span>{t('fill')}</span>
        <input type="color" value={obj.fill.startsWith('#') ? obj.fill : '#ffffff'} onChange={e => updateObject(obj.id, { fill: e.target.value })} /></label>
      <label className="flex items-center justify-between py-1"><span>{t('stroke')}</span>
        <input type="color" value={obj.stroke} onChange={e => updateObject(obj.id, { stroke: e.target.value })} /></label>
      {obj.type === 'text' && <>
        <label className="block py-1"><span>{t('fontFamily')}</span>
          <select className="input w-full" value={obj.fontFamily} onChange={e => updateObject(obj.id, { fontFamily: e.target.value })}>
            {allFonts().map(f => <option key={f.id} value={f.family}>{f.name}</option>)}
          </select></label>
        <Num label={t('fontSize')} value={obj.fontSize || 24} onChange={v => updateObject(obj.id, { fontSize: v })} />
        <label className="block py-1"><span>{t('bold')}</span><select className="input w-full" value={String(obj.fontWeight || 400)} onChange={e=>updateObject(obj.id,{fontWeight:Number(e.target.value)})}><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semi bold</option><option value="700">Bold</option><option value="800">Extra bold</option></select></label>
        <label className="block py-1"><span>{t('italic')}</span><select className="input w-full" value={obj.fontStyle || 'normal'} onChange={e=>updateObject(obj.id,{fontStyle:e.target.value})}><option value="normal">Normal</option><option value="italic">Italic</option></select></label>
        <Num label={t('lineHeight')} value={obj.lineHeight || 1.2} onChange={v => updateObject(obj.id, { lineHeight: v })} />
        <Num label={t('letterSpacing')} value={obj.letterSpacing || 0} onChange={v => updateObject(obj.id, { letterSpacing: v })} />
        <label className="block py-1"><span>{t('alignment')}</span><select className="input w-full" value={obj.textAlign || 'left'} onChange={e=>updateObject(obj.id,{textAlign:e.target.value})}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option><option value="justify">Justify</option></select></label>
        <label className="block py-1"><span>{t('text')}</span>
          <textarea className="input w-full" rows={3} value={obj.text || ''} onChange={e => updateObject(obj.id, { text: e.target.value })} /></label>
        <label className="flex items-center gap-2 py-1"><input type="checkbox" checked={!!obj.underline} onChange={e => updateObject(obj.id, { underline: e.target.checked })} /> {t('underline')}</label>
        <label className="block py-1"><span>{t('direction')}</span>
          <select className="input w-full" value={obj.direction || 'rtl'} onChange={e => updateObject(obj.id, { direction: e.target.value as any })}>
            <option value="rtl">{t('rtl')}</option><option value="ltr">{t('ltr')}</option>
          </select></label>
      </>}
      {obj.type === 'image' && <div className="mt-3"><h4 className="font-semibold mb-2">Image tools</h4><div className="flex gap-2 mb-3"><button className="btn" onClick={()=>setCropOpen(true)}>Crop…</button>{obj.imageOriginalSrc&&<button className="btn" onClick={()=>updateObject(obj.id,{src:obj.imageOriginalSrc,imageWidth:obj.originalImageWidth,imageHeight:obj.originalImageHeight,imageOriginalSrc:undefined,originalImageWidth:undefined,originalImageHeight:undefined})}>Restore original</button>}</div>
        <label className="block mb-2"><span className="flex justify-between"><span>Flat background tolerance</span><span>{removalTolerance}</span></span><input className="w-full" type="range" min="0" max="255" step="5" value={removalTolerance} onChange={e=>setRemovalTolerance(Number(e.target.value))}/></label>
        <button className="btn mb-2" disabled={removingBackground} onClick={()=>void removeBackground()}>{removingBackground?'Removing background…':'Remove flat background'}</button>
        {backgroundStatus&&<p role="status" className="text-xs mb-3 break-words">{backgroundStatus}</p>}
        <h4 className="font-semibold mb-2">Adjustments</h4>
        {(['brightness','contrast','saturation','blur'] as const).map(key=><label key={key} className="block mb-2"><span className="flex justify-between"><span className="capitalize">{key}</span><span>{(obj.imageAdjustments?.[key]||0).toFixed(2)}</span></span><input className="w-full" type="range" min={key==='blur'?0:-1} max="1" step="0.05" value={obj.imageAdjustments?.[key]||0} onChange={e=>updateObject(obj.id,{imageAdjustments:{brightness:0,contrast:0,saturation:0,blur:0,...obj.imageAdjustments,[key]:Number(e.target.value)}})}/></label>)}
        <button className="btn" onClick={()=>updateObject(obj.id,{imageAdjustments:{brightness:0,contrast:0,saturation:0,blur:0}})}>Reset image adjustments</button>
      </div>}
      <div className="mt-3"><h4 className="font-semibold mb-1">{t('effects')}</h4>
        {Object.entries(BRAND_PALETTES).slice(0, 3).map(([name, colors]) => (
          <div key={name} className="flex gap-1 mb-1">{colors.map(c => <button key={c} className="w-6 h-6 rounded border" style={{ background: c }} onClick={() => updateObject(obj.id, { fill: c })} title={c} />)}</div>
        ))}
      </div>
    </aside>
    {cropOpen&&obj.type==='image'&&<ImageCropDialog object={obj} onCancel={()=>setCropOpen(false)} onApply={patch=>{updateObject(obj.id,patch);setCropOpen(false)}}/>}
    </>
  );
}
