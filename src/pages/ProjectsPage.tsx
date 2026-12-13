
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Star, Trash2, FolderOpen, Upload, History } from 'lucide-react';
import { listProjects, loadProject, deleteProject, toggleFavorite, importProjectFile } from '../services/projects';
import { importWordDocument } from '../services/docxImport';
import { listProjectRevisions, loadProjectRevision, type ProjectRevisionMeta } from '../services/projectHistory';
import type { ProjectMeta } from '../services/projects';
import { useEditorStore } from '../stores/editorStore';
export default function ProjectsPage() {
  const { t, i18n } = useTranslation(); const navigate = useNavigate(); const setDoc = useEditorStore(s => s.setDoc);
  const [query, setQuery] = useState(''); const [revision, setRevision] = useState(0); const [importing, setImporting] = useState(false);
  const [historyProject, setHistoryProject] = useState<ProjectMeta | null>(null);
  const [history, setHistory] = useState<ProjectRevisionMeta[]>([]);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const projects = listProjects().filter(p => p.title.toLowerCase().includes(query.toLowerCase()));
  const open = (id: string) => { const d = loadProject(id); if (d) { setDoc(d, false); navigate('/editor'); } };
  const showHistory = async (project: ProjectMeta) => {
    setHistoryProject(project); setHistory([]); setHistoryError(''); setHistoryBusy(true);
    try { setHistory(await listProjectRevisions(project.id)); }
    catch (error) { setHistoryError(String(error)); }
    finally { setHistoryBusy(false); }
  };
  const restoreRevision = async (id: string) => {
    if (!confirm(i18n.language.startsWith('ar') ? 'سيتم فتح هذه النسخة في المحرر. هل تريد المتابعة؟' : 'Open this saved version in the editor?')) return;
    setHistoryBusy(true);
    try {
      const saved = await loadProjectRevision(id);
      if (!saved) throw new Error('This version is no longer available');
      setDoc(saved, false); setHistoryProject(null); navigate('/editor');
    } catch (error) { setHistoryError(String(error)); }
    finally { setHistoryBusy(false); }
  };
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
      <button className="btn" onClick={() => open(p.id)} title={i18n.language.startsWith('ar') ? 'فتح المشروع' : 'Open project'}><FolderOpen size={16}/></button>
      <button className="btn" onClick={() => void showHistory(p)} title={i18n.language.startsWith('ar') ? 'سجل النسخ' : 'Version history'}><History size={16}/></button>
      <button className="btn" onClick={() => { if (confirm('Delete project?')) { deleteProject(p.id); setRevision(revision + 1); } }}><Trash2 size={16}/></button>
    </div>)}</div>{!projects.length && <p className="text-neutral-500 mt-6">{t('noResults')}</p>}
    {historyProject&&<div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"><section role="dialog" aria-modal="true" className="bg-white dark:bg-neutral-900 rounded-xl p-5 w-full max-w-2xl max-h-[85vh] overflow-auto"><div className="flex justify-between items-center mb-3"><h2 className="font-bold text-lg">{i18n.language.startsWith('ar') ? `سجل نسخ: ${historyProject.title}` : `Version history: ${historyProject.title}`}</h2><button className="btn" onClick={()=>setHistoryProject(null)}>{i18n.language.startsWith('ar')?'إغلاق':'Close'}</button></div>{historyBusy&&<p role="status">{i18n.language.startsWith('ar')?'جارٍ التحميل…':'Loading…'}</p>}{historyError&&<p role="alert" className="text-red-600">{historyError}</p>}{!historyBusy&&!historyError&&!history.length&&<p className="text-sm text-neutral-500">{i18n.language.startsWith('ar')?'لا توجد نسخ محفوظة بعد. احفظ المشروع لإنشاء أول نسخة.':'No saved versions yet. Save the project to create its first snapshot.'}</p>}<div className="space-y-2">{history.map((item,index)=><div key={item.id} className="border rounded p-3 flex items-center justify-between gap-3"><div><div className="font-semibold">{i18n.language.startsWith('ar')?`نسخة ${history.length-index}`:`Version ${history.length-index}`}</div><div className="text-xs text-neutral-500">{new Date(item.createdAt).toLocaleString()} · {(item.bytes/1024/1024).toFixed(1)} MB</div></div><button className="btn-primary" disabled={historyBusy} onClick={()=>void restoreRevision(item.id)}>{i18n.language.startsWith('ar')?'استعادة':'Open version'}</button></div>)}</div><p className="text-xs text-neutral-500 mt-3">{i18n.language.startsWith('ar')?'تُحفظ آخر 8 نسخ محلياً لكل مشروع؛ لا تُرفع إلى السحابة.':'The latest 8 versions per project are stored locally; they are not uploaded to a cloud service.'}</p></section></div>}
  </div>;
}
