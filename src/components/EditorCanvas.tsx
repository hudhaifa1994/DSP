
import { useEffect, useRef } from 'react';
import * as fabric from 'fabric';
import { useEditorStore } from '../stores/editorStore';
import { renderPageToCanvas, fabricToPatch } from '../design-engine/fabricAdapter';

export default function EditorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const renderToken = useRef(0);
  const doc = useEditorStore(s => s.doc);
  const zoom = useEditorStore(s => s.zoom);
  const showGrid = useEditorStore(s => s.showGrid);
  const showSafeArea = useEditorStore(s => s.showSafeArea);
  const showBleed = useEditorStore(s => s.showBleed);
  const showCropMarks = useEditorStore(s => s.showCropMarks);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const setSelected = useEditorStore(s => s.setSelected);
  const updateObject = useEditorStore(s => s.updateObject);
  const updateObjects = useEditorStore(s => s.updateObjects);
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];

  useEffect(() => {
    if (!canvasRef.current || fabricRef.current) return;
    const canvas = new fabric.Canvas(canvasRef.current, { preserveObjectStacking: true });
    fabricRef.current = canvas;
    let resolvingGroupSelection=false;
    const handleSelection=(e:any)=>{
      const objects=(e.selected||[]).filter((o:any)=>o?.data?.dspId);
      const ids=objects.map((o:any)=>o.data.dspId as string);
      if(resolvingGroupSelection){setSelected(ids);return;}
      if(ids.length===1){
        const state=useEditorStore.getState();const activePage=state.doc.pages.find(p=>p.id===state.doc.activePageId);
        const selectedModel=activePage?.objects.find(o=>o.id===ids[0]);
        if(selectedModel?.groupId){
          const memberIds=activePage!.objects.filter(o=>o.groupId===selectedModel.groupId).map(o=>o.id);
          const members=canvas.getObjects().filter((o:any)=>memberIds.includes(o.data?.dspId));
          if(members.length>1){resolvingGroupSelection=true;canvas.setActiveObject(new fabric.ActiveSelection(members,{canvas}));canvas.requestRenderAll();resolvingGroupSelection=false;setSelected(memberIds);return;}
        }
      }
      setSelected(ids);
    };
    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', () => {if(!resolvingGroupSelection)setSelected([])});
    canvas.on('object:moving', (e: any) => { if (!useEditorStore.getState().showGrid || !e.target) return; const grid = 10; e.target.set({ left: Math.round((e.target.left || 0) / grid) * grid, top: Math.round((e.target.top || 0) / grid) * grid }); });
    canvas.on('object:modified', (e: any) => {
      const target=e.target;if(!target)return;
      const objects=target.type==='activeSelection'?target.getObjects():[target];
      const updates=objects.map((o:any)=>({id:o.data?.dspId,patch:fabricToPatch(o)})).filter((u:any)=>u.id);
      if(updates.length>1)updateObjects(updates);else if(updates.length===1)updateObject(updates[0].id,updates[0].patch);
    });
    canvas.on('text:editing:exited', (e: any) => { const id=e.target?.data?.dspId; if(id) updateObject(id,{text:e.target.text || ''}); });
    return () => { canvas.dispose(); fabricRef.current = null; };
  }, [setSelected, updateObject, updateObjects]);

  useEffect(() => {
    const canvas = fabricRef.current; if (!canvas) return;
    let cancelled = false;
    const token = ++renderToken.current;
    void renderPageToCanvas(canvas, page, () => !cancelled && token === renderToken.current).then(() => {
      if (cancelled || token !== renderToken.current) return;
      const matches = canvas.getObjects().filter(o => selectedIds.includes((o as any).data?.dspId));
      if (matches.length === 1) canvas.setActiveObject(matches[0]);
      else if (matches.length > 1) canvas.setActiveObject(new fabric.ActiveSelection(matches, { canvas }));
      canvas.renderAll();
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, zoom]);

  return (
    <div className="flex-1 overflow-auto bg-neutral-300 dark:bg-neutral-800 flex items-center justify-center p-8" style={showGrid ? { backgroundImage: 'linear-gradient(rgba(100,116,139,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(100,116,139,.15) 1px, transparent 1px)', backgroundSize: '20px 20px' } : undefined}>
      <div className="relative shadow-2xl" style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}>
        <canvas ref={canvasRef} />
        {showSafeArea && <div className="absolute pointer-events-none border border-dashed border-red-500/70" style={{ inset: '5%' }} />}
        {(showBleed || showCropMarks) && (() => {
          const bleed = 3 / 25.4 * 96;
          const mark = 8 / 25.4 * 96;
          const w = page.width;
          const h = page.height;
          const cropPath = `M ${-mark} 0 H -1 M 0 ${-mark} V -1 M ${w + 1} 0 H ${w + mark} M ${w} ${-mark} V -1 M ${-mark} ${h} H -1 M 0 ${h + 1} V ${h + mark} M ${w + 1} ${h} H ${w + mark} M ${w} ${h + 1} V ${h + mark}`;
          return <svg aria-hidden="true" className="absolute pointer-events-none overflow-visible" style={{ left: -bleed, top: -bleed, width: `calc(100% + ${bleed * 2}px)`, height: `calc(100% + ${bleed * 2}px)` }} viewBox={`${-bleed} ${-bleed} ${w + bleed * 2} ${h + bleed * 2}`} preserveAspectRatio="none">
            {showBleed && <rect x={-bleed} y={-bleed} width={w + bleed * 2} height={h + bleed * 2} fill="none" stroke="#2563eb" strokeDasharray="4 3" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
            {showCropMarks && <path d={cropPath} fill="none" stroke="#111827" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
          </svg>;
        })()}
      </div>
    </div>
  );
}
