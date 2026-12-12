
import { useTranslation } from 'react-i18next';
import { Save, Undo2, Redo2, ZoomIn, ZoomOut, Eye, Download, Settings, FilePlus2, FolderOpen, Printer } from 'lucide-react';
import { useEditorStore } from '../stores/editorStore';
import { saveProject, exportProjectFile } from '../services/projects';
import { createDocument } from '../types/design';
import { useNavigate } from 'react-router-dom';

export default function TopBar({ onExport, onPrint }: { onExport: () => void; onPrint: () => void }) {
  const { t } = useTranslation();
  const doc = useEditorStore(s => s.doc);
  const zoom = useEditorStore(s => s.zoom);
  const setZoom = useEditorStore(s => s.setZoom);
  const undo = useEditorStore(s => s.undo);
  const redo = useEditorStore(s => s.redo);
  const markSaved = useEditorStore(s => s.markSaved);
  const setDoc = useEditorStore(s => s.setDoc);
  const navigate = useNavigate();
  const handleSave = () => { saveProject(doc); markSaved(); };
  const handleSaveAs = () => { void exportProjectFile(doc).catch(e=>alert(`Save As failed: ${String(e)}`)); };
  const handleNew = () => { setDoc(createDocument()); };
  return (
    <header className="flex shrink-0 items-center gap-1 px-3 py-2 overflow-x-auto whitespace-nowrap bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-700 text-sm">
      <span className="font-bold text-base me-3">Design Studio Pro</span>
      <button className="btn" onClick={handleNew} title="Ctrl+N"><FilePlus2 size={16} /></button>
      <button className="btn" onClick={() => navigate('/projects')} title="Ctrl+O"><FolderOpen size={16} /></button>
      <button className="btn" onClick={handleSave} title="Ctrl+S"><Save size={16} /> {t('save')}</button>
      <button className="btn" onClick={handleSaveAs}>{t('saveAs')}</button>
      <span className="w-px h-6 bg-neutral-300 mx-1" />
      <button className="btn" onClick={undo} title="Ctrl+Z"><Undo2 size={16} /></button>
      <button className="btn" onClick={redo} title="Ctrl+Y"><Redo2 size={16} /></button>
      <span className="w-px h-6 bg-neutral-300 mx-1" />
      <button className="btn" onClick={() => setZoom(zoom - 0.1)}><ZoomOut size={16} /></button>
      <span className="w-14 text-center">{Math.round(zoom * 100)}%</span>
      <button className="btn" onClick={() => setZoom(zoom + 0.1)}><ZoomIn size={16} /></button>
      <span className="flex-1" />
      <button className="btn" onClick={onPrint}><Printer size={16} /> {t('print')}</button>
      <button className="btn" onClick={onExport}><Download size={16} /> {t('export')}</button>
      <button className="btn" onClick={() => navigate('/settings')}><Settings size={16} /></button>
    </header>
  );
}
