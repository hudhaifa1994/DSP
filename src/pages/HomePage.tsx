
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderOpen, LayoutTemplate, Type, Shapes, Settings, Star } from 'lucide-react';
import { TEMPLATES } from '../modules/templates/library';
import { listProjects } from '../services/projects';
import { useEditorStore } from '../stores/editorStore';
import { createDocument } from '../types/design';

export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setDoc = useEditorStore(s => s.setDoc);
  const recent = listProjects().slice(0, 6);
  const favs = listProjects().filter(p => p.favorite).slice(0, 6);
  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-1">Design Studio Pro</h1>
      <p className="text-neutral-500 mb-6">{t('newDesign')} · {TEMPLATES.length} {t('templates')}</p>
      <div className="flex gap-3 mb-8">
        <button className="btn-primary" onClick={() => { setDoc(createDocument()); navigate('/editor'); }}><Plus size={18} /> {t('newDesign')}</button>
        <button className="btn" onClick={() => navigate('/projects')}><FolderOpen size={18} /> {t('openProject')}</button>
        <button className="btn" onClick={() => navigate('/editor')}><LayoutTemplate size={18} /> {t('templates')}</button>
        <button className="btn" onClick={() => navigate('/settings')}><Settings size={18} /> {t('settings')}</button>
      </div>
      <h2 className="font-bold mb-3">{t('recentProjects')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {recent.map(p => <button key={p.id} className="border rounded p-4 text-start hover:border-blue-500" onClick={() => navigate('/projects')}><div className="font-semibold">{p.title}</div><div className="text-xs text-neutral-500">{new Date(p.updatedAt).toLocaleString()}</div></button>)}
        {!recent.length && <p className="text-neutral-500 text-sm">{t('noResults')}</p>}
      </div>
      <h2 className="font-bold mb-3 flex items-center gap-2"><Star size={16} /> {t('favorites')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {favs.map(p => <div key={p.id} className="border rounded p-4"><div className="font-semibold">{p.title}</div></div>)}
        {!favs.length && <p className="text-neutral-500 text-sm">{t('noResults')}</p>}
      </div>
    </div>
  );
}
