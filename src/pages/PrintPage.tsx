
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '../stores/editorStore';
import { runPreflight } from '../services/preflight';
import { exportDocumentPdf } from '../services/exportEngine';
export default function PrintPage() {
 const {t}=useTranslation();const doc=useEditorStore(s=>s.doc);const page=doc.pages.find(p=>p.id===doc.activePageId)!;const issues=runPreflight(doc,300);
 return <div className="p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-4">{t('print')}</h1><p className="mb-3">{page.name}: {Math.round(page.width)} × {Math.round(page.height)} px · 300 DPI</p>
 <div className="border rounded p-4 mb-4"><h2 className="font-bold">Preflight</h2>{issues.map((i,k)=><div key={k} className={i.level==='error'?'text-red-600':'text-amber-600'}>{i.level.toUpperCase()}: {i.message}</div>)}{!issues.length&&<span className="text-green-600">No issues detected.</span>}</div>
 <p className="text-sm text-neutral-500 mb-4">PDF export embeds page artwork as a raster image. PDF/X and press-accurate CMYK profiles are not implemented; validate with your print provider before production.</p><button className="btn-primary" onClick={()=>void exportDocumentPdf(doc,300)}>{t('export')} PDF</button>
 </div>;
}
