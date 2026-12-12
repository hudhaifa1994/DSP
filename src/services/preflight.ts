
import type { DesignDocument } from '../types/design';
import { allFonts } from '../modules/typography/fonts';
export interface PreflightIssue { level: 'error' | 'warning'; message: string; }
export function runPreflight(doc: DesignDocument, dpi = 300): PreflightIssue[] {
  const issues: PreflightIssue[] = [];
  const page = doc.pages.find(p => p.id === doc.activePageId) || doc.pages[0];
  const fonts = new Set(allFonts().map(f => f.family.replace(/'/g, '')));
  for (const obj of page.objects) {
    if (obj.x < 0 || obj.y < 0 || obj.x + obj.width > page.width || obj.y + obj.height > page.height)
      issues.push({ level: 'warning', message: `Object "${obj.name}" extends outside page bounds` });
    if (obj.type === 'text' && obj.fontFamily) {
      const fam = obj.fontFamily.replace(/'/g, '').split(',')[0].trim();
      if (!fonts.has(fam) && !['sans-serif', 'serif'].includes(fam)) issues.push({ level: 'warning', message: `Font "${fam}" may not be embedded` });
    }
    if (obj.type === 'image' && obj.width > 0) {
      const sourcePixels = obj.imageWidth || obj.width;
      const effectiveDpi = sourcePixels / (obj.width / 96);
      if (effectiveDpi < dpi) issues.push({ level: 'warning', message: `Image "${obj.name}" is approximately ${Math.round(effectiveDpi)} DPI at output size (target ${dpi} DPI)` });
    }
  }
  if (!page.objects.length) issues.push({ level: 'error', message: 'Page has no objects' });
  return issues;
}
