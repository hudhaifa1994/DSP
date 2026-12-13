import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useEditorStore } from '../stores/editorStore';
import { runPreflight } from '../services/preflight';
import { exportDocumentPdf } from '../services/exportEngine';

export default function PrintPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const doc = useEditorStore(s => s.doc);
  const setDoc = useEditorStore(s => s.setDoc);
  const setSelected = useEditorStore(s => s.setSelected);
  const page = doc.pages.find(p => p.id === doc.activePageId)!;
  const issues = runPreflight(doc, 300, 0, 'all');
  const jumpToIssue = (params?: Record<string, string | number>) => {
    const pageId = typeof params?.pageId === 'string' ? params.pageId : doc.activePageId;
    const objectId = typeof params?.objectId === 'string' ? params.objectId : undefined;
    const updated = structuredClone(doc);
    updated.activePageId = pageId;
    setDoc(updated, false);
    setSelected(objectId ? [objectId] : []);
    navigate('/editor');
  };
  const arabic = i18n.language.startsWith('ar');
  return <div className="p-8 max-w-5xl mx-auto">
    <h1 className="text-2xl font-bold mb-4">{t('print')}</h1>
    <p className="mb-3">{page.name}: {Math.round(page.width)} × {Math.round(page.height)} px · 300 DPI</p>
    <section className="border rounded p-4 mb-4" aria-labelledby="preflight-title">
      <h2 id="preflight-title" className="font-bold mb-2">{arabic ? 'فحص ما قبل الطباعة — كل الصفحات' : 'Preflight — all pages'}</h2>
      {issues.slice(0, 100).map((issue, index) => <div key={`${issue.code}-${index}`} className="flex items-start justify-between gap-3 border-t py-2 text-sm">
        <div className={issue.level === 'error' ? 'text-red-600' : 'text-amber-600'}>
          <strong>{issue.level.toUpperCase()}</strong>{issue.pageName ? ` · ${issue.pageName}` : ''}: {issue.message}
        </div>
        <button className="btn shrink-0" onClick={() => jumpToIssue(issue.params)}>{arabic ? 'عرض وإصلاح' : 'View / fix'}</button>
      </div>)}
      {issues.length > 100 && <p className="text-xs text-neutral-500 mt-2">{arabic ? `تم عرض أول 100 من ${issues.length} مشكلة.` : `Showing the first 100 of ${issues.length} issues.`}</p>}
      {!issues.length && <span className="text-green-600">{arabic ? 'لم يتم العثور على مشكلات.' : 'No issues detected.'}</span>}
    </section>
    <p className="text-sm text-neutral-500 mb-4">{arabic
      ? 'تصدير PDF الحالي يضع العمل الفني كصورة نقطية. لا يتضمن PDF/X أو إدارة ألوان CMYK بملف ICC؛ أكّد متطلبات اللون والدقة مع مطبعتك.'
      : 'Current PDF export places page artwork as a raster image. PDF/X and ICC-managed CMYK are not included; confirm color and resolution requirements with your print provider.'}</p>
    <button className="btn-primary" onClick={() => void exportDocumentPdf(doc, 300)}>{t('export')} PDF</button>
  </div>;
}
