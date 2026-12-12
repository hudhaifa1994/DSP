
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TEMPLATES } from '../modules/templates/library';
import { extractPlaceholders, replacePlaceholders, findDuplicates } from '../design-engine/bulk';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { buildFilename } from '../design-engine/bulk';
import { parseSpreadsheet } from '../services/spreadsheet';
import { useEditorStore } from '../stores/editorStore';
import { createObject } from '../types/design';
import { renderPageToCanvas } from '../design-engine/fabricAdapter';
import * as fabric from 'fabric';
import { beginBulkJob, clearBulkJob, loadBulkJob, saveBulkOutput, type BulkJobSnapshot } from '../services/bulkJobStorage';

type Row = Record<string, string>;
export default function BulkPage() {
  const { t } = useTranslation(); const [rows, setRows] = useState<Row[]>([]); const [columns, setColumns] = useState<string[]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]); const [sheet, setSheet] = useState(''); const [spreadsheetBuffer, setSpreadsheetBuffer] = useState<ArrayBuffer|null>(null); const [parsing, setParsing] = useState(false); const [parseTruncated, setParseTruncated] = useState(false);
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id); const [progress, setProgress] = useState(0); const [running, setRunning] = useState(false); const [filenameTemplate, setFilenameTemplate] = useState('{{full_name}}'); const [mapping, setMapping] = useState<Record<string,string>>({});
  const cancelRef=useRef(false); const jobRef=useRef<BulkJobSnapshot|null>(null);
  const setDoc = useEditorStore(s => s.setDoc);
  useEffect(() => {
    let active = true;
    void loadBulkJob().then(saved => {
      if (!active || !saved) return;
      jobRef.current = saved.job;
      setRows(saved.job.rows);
      setColumns(saved.job.columns);
      setMapping(saved.job.mapping);
      setFilenameTemplate(saved.job.filenameTemplate);
      setTemplateId(saved.job.templateId);
      setProgress(saved.job.next);
    }).catch(error => console.warn('Could not restore an interrupted bulk job', error));
    return () => { active = false; };
  }, []);
  const template = TEMPLATES.find(x => x.id === templateId) || TEMPLATES[0];
  const required = extractPlaceholders(template.build().pages.flatMap(p => p.objects.map(o => o.text || '')));
  const loadSheet = async (name: string, buffer = spreadsheetBuffer) => {
    if (!buffer) return; setParsing(true);
    try { const result=await parseSpreadsheet(buffer.slice(0),name);setSheet(result.selectedSheet);setSheetNames(result.sheetNames);setRows(result.rows);setColumns(result.columns);setParseTruncated(result.truncated); }
    catch(err){alert(`Worksheet could not be read: ${String(err)}`)}finally{setParsing(false)}
  };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if(file.size>25*1024*1024){alert('Spreadsheet exceeds the 25 MB limit');return;}
    setParsing(true);
    try { const buffer=await file.arrayBuffer();setSpreadsheetBuffer(buffer);const result=await parseSpreadsheet(buffer.slice(0));setSheetNames(result.sheetNames);setSheet(result.selectedSheet);setRows(result.rows);setColumns(result.columns);setParseTruncated(result.truncated); }
    catch (err) { alert(`File could not be read: ${String(err)}`); }
    finally{setParsing(false)}
  };
  const generatePdf = async () => {
    if (!rows.length) return;
    const signature=`${templateId}:${rows.length}:${columns.join('|')}:${JSON.stringify(rows)}:${filenameTemplate}:${JSON.stringify(mapping)}`;
    let job = jobRef.current;
    try {
      if (!job || job.signature !== signature) {
        await clearBulkJob();
        job = { id: 'active', formatVersion: 1, signature, templateId, rows, columns, mapping, filenameTemplate, next: 0, names: {}, outputBytes: 0, updatedAt: new Date().toISOString() };
        await beginBulkJob(job);
        jobRef.current = job;
      }
      cancelRef.current=false;setRunning(true);setProgress(job.next);
      const base = template.build(); const page = base.pages[0];
      for (let i = job.next; i < rows.length; i++) {
        const row = rows[i];
        const mapped = Object.fromEntries(required.map(key => { const col = mapping[key] || columns.find(c => c.toLowerCase() === key.toLowerCase()) || ''; return [key, row[col] || '']; }));
        const filled = structuredClone(base);
        filled.pages[0].objects = filled.pages[0].objects.map(o => ({ ...o, text: o.text ? replacePlaceholders(o.text, mapped) : o.text }));
        const pdf = new jsPDF({ orientation: page.width > page.height ? 'landscape' : 'portrait', unit: 'px', format: [page.width, page.height], compress: true });
        const canvasEl = document.createElement('canvas');
        const fc = new fabric.StaticCanvas(canvasEl, { width: page.width, height: page.height });
        await renderPageToCanvas(fc as any, filled.pages[0]);
        pdf.addImage(fc.toDataURL({ multiplier: 1, format: 'jpeg', quality: 0.88 }), 'JPEG', 0, 0, page.width, page.height);
        fc.dispose();
        const baseName=buildFilename(filenameTemplate,mapped,i);const duplicateCount=job.names[baseName]||0;job.names[baseName]=duplicateCount+1;
        const safeName=duplicateCount?`${baseName}-${String(duplicateCount+1).padStart(2,'0')}`:baseName;
        await saveBulkOutput(job, { index: i, filename: `${safeName}.pdf`, blob: pdf.output('blob') });
        setProgress(job.next);
        if(cancelRef.current)break;
        if (i % 3 === 0) await new Promise(r => setTimeout(r, 0));
      }
      if(job.next>=rows.length){
        const saved = await loadBulkJob();
        if (!saved || saved.outputs.length !== rows.length) throw new Error('Some generated PDFs are missing from the recovery store');
        const zip = new JSZip();
        for (const output of saved.outputs) zip.file(output.filename, output.blob);
        const archive = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
        const url = URL.createObjectURL(archive);const a = document.createElement('a'); a.href = url; a.download = `DesignStudio-Bulk-${Date.now()}.zip`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
        await clearBulkJob();jobRef.current=null;
      }
    } catch (e) { alert(`Generation failed: ${String(e)}`); }
    finally { setRunning(false); }
  };
  const preview = () => { const d = template.build(); const row=rows[0]||{}; const mapped=Object.fromEntries(required.map(key=>{const col=mapping[key]||columns.find(c=>c.toLowerCase()===key.toLowerCase())||'';return [key,row[col]||'']})); for (const p of d.pages) for (const o of p.objects) if (o.text) o.text = replacePlaceholders(o.text, mapped); setDoc(d); };
  const dupes = required.filter(k => {const col=mapping[k]||columns.find(c=>c.toLowerCase()===k.toLowerCase());return !!col&&findDuplicates(rows.map(r=>r[col]||'')).length>0});
  const emptyCount = required.filter(k => { const col = mapping[k]||columns.find(c => c.toLowerCase() === k.toLowerCase()); return col && rows.some(r => !r[col]?.trim()); }).length;
  return <div className="p-4 md:p-8 max-w-6xl mx-auto"><h1 className="text-2xl font-bold mb-2">{t('bulk')}</h1><p className="text-neutral-500 mb-2">Create a paginated PDF from XLSX, XLS or CSV data.</p><p className="text-xs text-neutral-500 mb-6">Progress and generated PDFs are saved locally after each row, so an interrupted job can resume after restarting the app. Recovery limits: 50 MB job data and 250 MB generated PDFs.</p>
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
      <section className="border rounded p-4"><h2 className="font-bold mb-2">1. {t('templates')}</h2><select className="input w-full" value={templateId} onChange={e => setTemplateId(e.target.value)}>{TEMPLATES.map(x => <option key={x.id} value={x.id}>{x.nameAr} · {x.style}</option>)}</select>
      <h2 className="font-bold my-3">2. {t('selectFile')}</h2><input type="file" accept=".xlsx,.xls,.csv" onChange={onFile}/>{parsing&&<span className="ms-2 text-xs text-blue-600">Parsing in background…</span>}
      {sheetNames.length > 1 && <select className="input w-full mt-2" value={sheet} onChange={e => loadSheet(e.target.value)}>{sheetNames.map(n => <option key={n}>{n}</option>)}</select>}
      {parseTruncated&&<p className="text-xs text-amber-600 mt-2">Only the first 100,000 rows are loaded for safety.</p>}
      <h2 className="font-bold my-3">3. {t('mapping')}</h2><div className="space-y-2">{required.map(k => <div key={k} className="flex items-center gap-2"><code className="w-40">{'{{'}{k}{'}}'}</code><select className="input flex-1" value={mapping[k] || columns.find(c => c.toLowerCase() === k.toLowerCase()) || ''} onChange={e=>setMapping({...mapping,[k]:e.target.value})}><option value="">-- {t('noResults')} --</option>{columns.map(c => <option key={c}>{c}</option>)}</select></div>)}</div>
      <label className="block mt-3">{t('filenameTemplate')}<input className="input w-full" value={filenameTemplate} onChange={e => setFilenameTemplate(e.target.value)}/></label>
      <div className="mt-3 flex gap-2"><button className="btn" disabled={!rows.length || running || parsing} onClick={preview}>Preview first record</button>{running ? <button className="btn" onClick={()=>{cancelRef.current=true}}>{t('stop')} · {progress}/{rows.length}</button> : <button className="btn-primary" disabled={!rows.length || parsing} onClick={generatePdf}>{jobRef.current?.next ? `${t('resume')} (${jobRef.current.next}/${rows.length})` : t('startGeneration')}</button>}</div>
      {running && <progress className="w-full mt-3" max={rows.length} value={progress}/>}
      </section>
      <section className="border rounded p-4"><h2 className="font-bold mb-2">{t('report')}</h2><div className="flex gap-4 text-sm"><span>{t('total')}: {rows.length}</span><span>{t('emptyValues')}: {emptyCount}</span><span>{t('duplicates')}: {dupes.length}</span></div>
        <div className="overflow-auto max-h-96 mt-3"><table className="text-xs w-full"><thead><tr>{columns.map(c => <th key={c} className="p-2 border text-start">{c}</th>)}</tr></thead><tbody>{rows.slice(0, 30).map((r,i)=><tr key={i}>{columns.map(c=><td key={c} className="p-2 border">{r[c]}</td>)}</tr>)}</tbody></table>{rows.length > 30 && <p className="text-xs p-2">Showing first 30 of {rows.length}</p>}</div>
        {!rows.length && <p className="text-neutral-500 text-sm">Load a spreadsheet to preview and validate your data.</p>}
      </section>
    </div>
  </div>;
}
