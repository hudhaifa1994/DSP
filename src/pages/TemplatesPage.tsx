
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TEMPLATES } from '../modules/templates/library';
import { TemplateThumbnail } from '../components/TemplateThumbnail';
import { useEditorStore } from '../stores/editorStore';
export default function TemplatesPage() {
  const { t, i18n } = useTranslation(); const nav = useNavigate(); const setDoc = useEditorStore(s => s.setDoc);
  const [category, setCategory] = useState('All'); const [query, setQuery] = useState('');
  const rows = TEMPLATES.filter(x => (category === 'All' || x.category === category) && `${x.name} ${x.nameAr} ${x.style}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="p-4 md:p-8"><h1 className="text-2xl font-bold mb-4">{t('templates')} <small className="text-sm text-neutral-500">{TEMPLATES.length}</small></h1>
    <div className="flex gap-2 mb-4"><input className="input flex-1" placeholder={t('search')} value={query} onChange={e => setQuery(e.target.value)}/>{['All','Certificates','Cards'].map(c => <button key={c} className={`btn ${category === c ? 'bg-blue-600 text-white' : ''}`} onClick={() => setCategory(c)}>{c}</button>)}</div>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">{rows.map(tpl => <button key={tpl.id} className="border rounded p-3 text-start hover:border-blue-500" onClick={() => { setDoc(tpl.build()); nav('/editor'); }}>
      <TemplateThumbnail document={tpl.build()} className="w-full h-32 rounded mb-2 bg-white border" />
      <b>{i18n.language === 'ar' ? tpl.nameAr : tpl.name}</b><div className="text-xs text-neutral-500">{tpl.category} · {tpl.style} · {tpl.widthMm}×{tpl.heightMm} mm</div>
    </button>)}</div></div>;
}
