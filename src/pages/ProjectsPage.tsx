
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Star, Trash2, FolderOpen, Upload } from 'lucide-react';
import { listProjects, loadProject, deleteProject, toggleFavorite, importProjectFile } from '../services/projects';
import { importWordDocument } from '../services/docxImport';
import { useEditorStore } from '../stores/editorStore';
export default function ProjectsPage() {
  const { t, i18n } = useTranslation(); const navigate = useNavigate(); const setDoc = useEditorStore(s => s.setDoc);
  const [query, setQuery] = useState(''); const [revision, setRevision] = useState(0); const [importing, setImporting] = useState(false);
  const projects = listProjects().filter(p => p.title.toLowerCase().includes(query.toLowerCase()));
  const open = (id: string) => { const d = loadProject(id); if (d) { setDoc(d, false); navigate('/editor'); } };
  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget; const file = input.files?.[0]; if (!file) return;
    setImporting(true);
    try {
      const document = file.name.toLowerCase().endsWith('.docx') ? await importWordDocument(file) : await importProjectFile(file);
      setDoc(document, false);
      navigate('/editor');
    } catch (err) { alert(`Could not import file: ${String(err)}`); }
    finally { setImporting(false); input.value = ''; }
  };
  const importLabel = i18n.language.startsWith('ar') ? 'استيراد مشروع أو Word' : 'Import project or Word';
  return <div className="p-4 md:p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-4">{t('projects')}</h1>
    <div className="flex gap-2 mb-4"><input className="input flex-1" placeholder={t('search')} value={query} onChange={e => setQuery(e.target.value)} /><label className={`btn cursor-pointer ${importing ? 'opacity-60 pointer-events-none' : ''}`}><Upload size={16}/> {importing ? (i18n.language.startsWith('ar') ? 'جارٍ الاستيراد…' : 'Importing…') : importLabel}<input type="file" accept=".designstudio,.json,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" disabled={importing} onChange={importFile}/></label></div>
    <p className="text-xs text-neutral-500 mb-4">{i18n.language.startsWith('ar') ? 'استيراد Word ينشئ صفحات A4 قابلة للتحرير، لكنه يعيد تدفق المحتوى ولا يحافظ على تخطيط Word الدقيق.' : 'Word import creates editable A4 pages and reflows content; exact Word pagination and layout are not preserved.'}</p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{projects.map(p => <div key={p.id} className="border rounded p-4 flex items-center gap-3">
      <button className="flex-1 text-start" onClick={() => open(p.id)}><div className="font-semibold">{p.title}</div><small className="text-neutral-500">{new Date(p.updatedAt).toLocaleString()}</small></button>
      <button className="btn" onClick={() => { toggleFavorite(p.id); setRevision(revision + 1); }}><Star size={16} fill={p.favorite ? 'currentColor' : 'none'}/></button>
      <button className="btn" onClick={() => open(p.id)}><FolderOpen size={16}/></button>
      <button className="btn" onClick={() => { if (confirm('Delete project?')) { deleteProject(p.id); setRevision(revision + 1); } }}><Trash2 size={16}/></button>
    </div>)}</div>{!projects.length && <p className="text-neutral-500 mt-6">{t('noResults')}</p>}</div>;
}
