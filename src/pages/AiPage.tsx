
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localSuggest, ollamaSuggest } from '../services/aiAssistant';
export default function AiPage() {
  const { t } = useTranslation(); const [prompt,setPrompt]=useState('');const [result,setResult]=useState('');const [busy,setBusy]=useState(false);const [useLocal,setUseLocal]=useState(true);
  const ask=async()=>{if(!prompt.trim())return;setBusy(true);try{if(useLocal)setResult(localSuggest(prompt).map(x=>x.text).join('\n'));else setResult(await ollamaSuggest(prompt));}catch(e){setResult(`Ollama unavailable: ${String(e)}. Try local suggestions.`)}finally{setBusy(false)}};
  return <div className="p-8 max-w-3xl mx-auto"><h1 className="text-2xl font-bold mb-2">{t('aiAssistant')}</h1><p className="text-sm text-neutral-500 mb-4">Local rule-based suggestions work offline. Optional Ollama requires a separately installed local model.</p>
    <label className="flex gap-2 mb-3"><input type="radio" checked={useLocal} onChange={()=>setUseLocal(true)}/> Local offline <input type="radio" checked={!useLocal} onChange={()=>setUseLocal(false)}/> Ollama (localhost)</label>
    <textarea className="input w-full" rows={4} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="صف التصميم الذي تريد إنشاءه…"/><button className="btn-primary mt-3" disabled={busy} onClick={ask}>{busy?'…':t('generate')}</button>
    {result&&<pre className="mt-4 p-4 rounded bg-neutral-100 dark:bg-neutral-800 whitespace-pre-wrap">{result}</pre>}
  </div>;
}
