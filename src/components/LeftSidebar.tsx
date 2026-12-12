
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutTemplate, Type, Shapes, Image as ImageIcon, Sparkles, Palette, Layers, Upload } from 'lucide-react';
import { TEMPLATES } from '../modules/templates/library';
import { ICON_LIBRARY } from '../modules/icons/library';
import { useEditorStore } from '../stores/editorStore';
import { createObject, uid } from '../types/design';
import { useNavigate } from 'react-router-dom';
import { sanitizeSvg } from '../design-engine/svgSecurity';
import { TemplateThumbnail } from './TemplateThumbnail';

type Tab = 'templates' | 'text' | 'shapes' | 'icons' | 'images' | 'layers';
export default function LeftSidebar() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('templates');
  const addObject = useEditorStore(s => s.addObject);
  const setDoc = useEditorStore(s => s.setDoc);
  const navigate = useNavigate();
  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'templates', label: t('templates'), icon: LayoutTemplate },
    { id: 'text', label: t('text'), icon: Type },
    { id: 'shapes', label: t('shapes'), icon: Shapes },
    { id: 'icons', label: t('icons'), icon: Sparkles },
    { id: 'images', label: t('images'), icon: ImageIcon },
    { id: 'layers', label: t('layers'), icon: Layers },
  ];
  const addText = () => addObject(createObject({ type: 'text', name: 'Text', x: 100, y: 100, width: 300, height: 60, text: 'نص جديد', fontSize: 32, fontFamily: "'Tajawal'", fill: '#111827', direction: 'rtl' }));
  const addShape = (kind: string) => addObject(createObject({ type: kind === 'circle' ? 'circle' : 'rect', name: kind, x: 150, y: 150, width: 160, height: 160, fill: '#2563eb', shapeKind: kind === 'rounded' ? 'rounded' : 'rect' }));
  const addIcon = (svg: string, name: string) => addObject(createObject({ type: 'svg', name, x: 200, y: 200, width: 80, height: 80, svg, fill: '#111827' }));
  const onImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 25 * 1024 * 1024) { alert('Image exceeds 25 MB limit'); return; }
    if (file.name.toLowerCase().endsWith('.svg')) {
      try { const svg=sanitizeSvg(await file.text()); addObject(createObject({type:'svg',name:file.name,x:100,y:100,width:300,height:300,svg})); }
      catch(err){ alert(`SVG rejected: ${String(err)}`); } return;
    }
    if (!file.type.startsWith('image/')) { alert('Unsupported file type'); return; }
    const reader = new FileReader(); reader.onload = () => { const src=reader.result as string; const probe=new Image(); probe.onload=()=>addObject(createObject({ type: 'image', name: file.name, x: 100, y: 100, width: Math.min(500,probe.naturalWidth), height: Math.min(500,probe.naturalHeight), imageWidth:probe.naturalWidth, imageHeight:probe.naturalHeight, src })); probe.onerror=()=>alert('Image could not be decoded'); probe.src=src; };
    reader.readAsDataURL(file);
  };
  return (
    <aside className="w-64 border-e border-neutral-200 dark:border-neutral-700 flex flex-col text-sm">
      <div className="flex flex-wrap gap-1 p-2 border-b border-neutral-200 dark:border-neutral-700">
        {tabs.map(tb => <button key={tb.id} onClick={() => setTab(tb.id)} className={`btn ${tab === tb.id ? 'bg-blue-600 text-white' : ''}`}><tb.icon size={14} /> {tb.label}</button>)}
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {tab === 'templates' && <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.slice(0, 24).map(tpl => (
            <button key={tpl.id} onClick={() => { setDoc(tpl.build()); navigate('/editor'); }} className="border rounded p-2 text-start hover:border-blue-500">
              <TemplateThumbnail document={tpl.build()} className="w-full h-16 rounded mb-1 bg-white" />
              <div className="text-xs font-semibold truncate">{tpl.nameAr}</div>
              <div className="text-[10px] text-neutral-500">{tpl.style} · {tpl.widthMm}×{tpl.heightMm}</div>
            </button>
          ))}
        </div>}
        {tab === 'text' && <button className="btn w-full" onClick={addText}><Type size={14} /> {t('addText')}</button>}
        {tab === 'shapes' && <div className="grid grid-cols-3 gap-2">
          {['rect', 'rounded', 'circle', 'line'].map(k => <button key={k} className="btn justify-center" onClick={() => addShape(k)}>{k}</button>)}
        </div>}
        {tab === 'icons' && <div className="grid grid-cols-4 gap-2">
          {ICON_LIBRARY.map(ic => <button key={ic.id} title={ic.name} className="border rounded p-2 hover:border-blue-500" onClick={() => addIcon(ic.svg, ic.name)} dangerouslySetInnerHTML={{ __html: ic.svg }} />)}
        </div>}
        {tab === 'images' && <label className="btn w-full cursor-pointer"><Upload size={14} /> {t('addImage')}<input type="file" accept="image/*,.svg" className="hidden" onChange={onImage} /></label>}
        {tab === 'layers' && <div className="text-neutral-500 text-xs">{t('layers')}</div>}
      </div>
    </aside>
  );
}
