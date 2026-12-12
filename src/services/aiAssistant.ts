
/** Local rule-based assistant + optional Ollama integration. Core features never depend on AI. */
export interface AiSuggestion { kind: string; text: string; }
export function localSuggest(prompt: string): AiSuggestion[] {
  const p = prompt.toLowerCase();
  const out: AiSuggestion[] = [];
  if (p.includes('شهادة') || p.includes('certificate')) out.push({ kind: 'template', text: 'اقتراح: قالب شهادة تقدير فاخر (Luxury) بمقاس A4 أفقي' });
  if (p.includes('بطاقة') || p.includes('card')) out.push({ kind: 'template', text: 'اقتراح: قالب بطاقة عمل Corporate بمقاس 90×50 مم' });
  if (p.includes('خط') || p.includes('font')) out.push({ kind: 'font', text: 'اقتراح خطوط: Amiri للعناوين العربية، Tajawal للنصوص، Inter للأرقام اللاتينية' });
  if (p.includes('لون') || p.includes('color')) out.push({ kind: 'color', text: 'اقتراح ألوان: ذهبي #D4AF37 مع كحلي #0A1F44 للشهادات الرسمية' });
  if (p.includes('نص') || p.includes('text')) out.push({ kind: 'text', text: 'نص مقترح: «تُمنح هذه الشهادة تقديراً لجهوده المتميزة ومشاركته الفعّالة»' });
  if (!out.length) out.push({ kind: 'general', text: 'يمكنني اقتراح قوالب وخطوط وألوان ونصوص. جرّب: «شهادة تقدير فاخرة» أو «بطاقة عمل»' });
  return out;
}
export async function ollamaSuggest(prompt: string, endpoint = 'http://localhost:11434/api/generate', model = 'llama3'): Promise<string> {
  const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, prompt, stream: false }) });
  if (!res.ok) throw new Error(`Ollama error: ${res.status}`);
  const data = await res.json(); return data.response as string;
}
