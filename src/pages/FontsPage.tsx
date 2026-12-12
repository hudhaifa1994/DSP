
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, Search, Trash2 } from 'lucide-react';
import { allFonts, loadFontFile, removeCustomFont, BUILTIN_FONTS } from '../modules/typography/fonts';
export default function FontsPage() {
  const { t } = useTranslation(); const [query, setQuery] = useState(''); const [revision, refresh] = useState(0);
  const fonts = useMemo(() => allFonts().filter(f => `${f.name} ${f.category}`.toLowerCase().includes(query.toLowerCase())), [query, revision]);
  const add = async (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { try { await loadFontFile(file); refresh(x => x + 1); } catch (err) { alert(`Font load failed: ${String(err)}`); } } };
  return <div className="p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-4">{t('fonts')}</h1>
    <div className="flex gap-2 mb-4"><div className="relative flex-1"><Search className="absolute top-2.5 start-2" size={16}/><input className="input w-full ps-8" placeholder={t('search')} value={query} onChange={e => setQuery(e.target.value)}/></div><label className="btn cursor-pointer"><Upload size={16}/> {t('import')} TTF/OTF<input type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" onChange={add}/></label></div>
    <div className="grid grid-cols-2 gap-3">{fonts.map(f => <div key={f.id} className="border rounded p-4 flex items-center gap-3"><div className="flex-1"><div style={{fontFamily:f.family}} className="text-xl">أهلاً بالعالم · Design</div><div className="font-semibold">{f.name}</div><small className="text-neutral-500">{f.category} · {f.license} · {f.source}</small></div>{!BUILTIN_FONTS.some(b => b.id === f.id) && <button className="btn" onClick={() => { removeCustomFont(f.id); refresh(x => x + 1); }}><Trash2 size={16}/></button>}</div>)}</div>
    <p className="text-xs text-neutral-500 mt-4">{fonts.length} fonts · Uploaded fonts are registered in this browser session/library metadata. For Tauri, filesystem installation requires native plugin permission.</p></div>;
}
