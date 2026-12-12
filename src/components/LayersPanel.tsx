
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '../stores/editorStore';
import { Eye, EyeOff, Lock, Unlock, Trash2 } from 'lucide-react';

export default function LayersPanel() {
  const { t } = useTranslation();
  const doc = useEditorStore(s => s.doc);
  const setDoc = useEditorStore(s => s.setDoc);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const setSelected = useEditorStore(s => s.setSelected);
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  const toggle = (id: string, key: 'visible' | 'locked') => {
    const next = structuredClone(doc); const p = next.pages.find(x => x.id === next.activePageId)!;
    const o = p.objects.find(x => x.id === id); if (o) o[key] = !o[key]; setDoc(next, false);
  };
  const remove = (id: string) => { const next = structuredClone(doc); const p = next.pages.find(x => x.id === next.activePageId)!; p.objects = p.objects.filter(x => x.id !== id); setDoc(next); };
  return (
    <div className="p-2">
      <h3 className="font-bold text-sm mb-2">{t('layers')}</h3>
      {[...page.objects].reverse().map(o => (
        <div key={o.id} onClick={() => setSelected([o.id])} className={`flex items-center gap-1 px-2 py-1 rounded cursor-pointer text-sm ${selectedIds.includes(o.id) ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}>
          <span className="flex-1 truncate">{o.name}</span>
          <button onClick={e => { e.stopPropagation(); toggle(o.id, 'visible'); }}>{o.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
          <button onClick={e => { e.stopPropagation(); toggle(o.id, 'locked'); }}>{o.locked ? <Lock size={14} /> : <Unlock size={14} />}</button>
          <button onClick={e => { e.stopPropagation(); remove(o.id); }}><Trash2 size={14} /></button>
        </div>
      ))}
    </div>
  );
}
