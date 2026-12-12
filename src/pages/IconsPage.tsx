
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ICON_LIBRARY, ICON_CATEGORIES } from '../modules/icons/library';
import { useEditorStore } from '../stores/editorStore';
import { createObject } from '../types/design';
export default function IconsPage() {
  const { t } = useTranslation(); const add = useEditorStore(s => s.addObject); const [category, setCategory] = useState('All'); const [q, setQ] = useState('');
  const rows = ICON_LIBRARY.filter(i => (category === 'All' || i.category === category) && `${i.name} ${i.category}`.toLowerCase().includes(q.toLowerCase()));
  return <div className="p-8"><h1 className="text-2xl font-bold mb-4">{t('icons')}</h1><input className="input w-full mb-3" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)}/>
    <div className="flex flex-wrap gap-1 mb-4"><button className="btn" onClick={() => setCategory('All')}>All</button>{ICON_CATEGORIES.map(c => <button key={c} className="btn" onClick={() => setCategory(c)}>{c}</button>)}</div>
    <div className="grid grid-cols-6 gap-3">{rows.map(i => <button key={i.id} className="border rounded p-3 flex flex-col items-center hover:border-blue-500" onClick={() => add(createObject({type:'svg',name:i.name,x:100,y:100,width:80,height:80,svg:i.svg,fill:'#1e293b'}))}>
      <span className="w-12 h-12" dangerouslySetInnerHTML={{__html:i.svg}}/><b className="text-xs mt-2">{i.name}</b><small className="text-neutral-400">{i.source} · {i.license}</small></button>)}</div>
  </div>;
}
