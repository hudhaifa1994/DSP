
/** Bulk generation: placeholder replacement + filename templating. */
export function replacePlaceholders(text: string, record: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) => record[key] ?? '');
}
export function extractPlaceholders(texts: string[]): string[] {
  const set = new Set<string>();
  for (const t of texts) { const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g; let m; while ((m = re.exec(t))) set.add(m[1]); }
  return [...set];
}
export function buildFilename(template: string, record: Record<string, string>, index: number): string {
  let name = template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) => record[key] ?? '');
  name = name.replace(/\{index\}/g, String(index + 1).padStart(4, '0'));
  name = name.replace(/[\\/:*?"<>|]/g, '_').trim() || `certificate-${index + 1}`;
  return name;
}
export function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>(); const dup = new Set<string>();
  for (const raw of values) { const v=raw.trim(); if (!v) continue; if (seen.has(v)) dup.add(v); else seen.add(v); }
  return [...dup];
}
export function applyRecordToDocument<T extends { pages: { objects: { text?: string; placeholder?: string }[] }[] }>(doc: T, record: Record<string, string>): T {
  const clone = structuredClone(doc);
  for (const page of clone.pages) for (const obj of page.objects) {
    if (obj.text) obj.text = replacePlaceholders(obj.text, record);
    if (obj.placeholder) obj.placeholder = replacePlaceholders(obj.placeholder, record);
  }
  return clone;
}
