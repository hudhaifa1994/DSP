import type { DesignDocument, DesignPage } from '../types/design';
import { allFonts } from '../modules/typography/fonts';

export type PreflightCode = 'outsidePage' | 'arabicDirection' | 'unresolvedPlaceholder' | 'smallText' | 'fontNotBundled' | 'lowResolution' | 'emptyPage' | 'noPages';
export interface PreflightIssue {
  level: 'error' | 'warning';
  code: PreflightCode;
  message: string;
  params?: Record<string, string | number>;
  pageName?: string;
}
export type PreflightPageScope = 'active' | 'all';

const GENERIC_FONTS = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace']);
const normalizeFontFamily = (family: string) => family.replace(/['\"]/g, '').trim().toLocaleLowerCase();

export function runPreflight(doc: DesignDocument, dpi = 300, bleedMm = 0, pageScope: PreflightPageScope = 'active'): PreflightIssue[] {
  if (!doc.pages.length) return [{ level: 'error', code: 'noPages', message: 'Document has no pages' }];

  const pages = pageScope === 'all'
    ? doc.pages
    : [doc.pages.find(page => page.id === doc.activePageId) || doc.pages[0]];
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 300;
  const safeBleedMm = Number.isFinite(bleedMm) ? Math.max(0, bleedMm) : 0;
  const bleedPx = safeBleedMm / 25.4 * 96;
  const knownFonts = new Set(allFonts().map(font => normalizeFontFamily(font.family)));
  const issues: PreflightIssue[] = [];

  for (const page of pages) {
    const pageName = pageScope === 'all' ? page.name : undefined;
    const report = (issue: Omit<PreflightIssue, 'pageName'>) => issues.push({ ...issue, params: { pageId: page.id, ...issue.params }, ...(pageName ? { pageName } : {}) });

    for (const object of page.objects) {
      const reportObject = (issue: Omit<PreflightIssue, 'pageName'>) => report({ ...issue, params: { objectId: object.id, ...issue.params } });
      const radians = (object.rotation || 0) * Math.PI / 180;
      const rotatedWidth = Math.abs(object.width * Math.cos(radians)) + Math.abs(object.height * Math.sin(radians));
      const rotatedHeight = Math.abs(object.width * Math.sin(radians)) + Math.abs(object.height * Math.cos(radians));
      const centerX = object.x + object.width / 2;
      const centerY = object.y + object.height / 2;
      const left = centerX - rotatedWidth / 2;
      const top = centerY - rotatedHeight / 2;
      if (left < -bleedPx || top < -bleedPx || left + rotatedWidth > page.width + bleedPx || top + rotatedHeight > page.height + bleedPx) {
        reportObject({ level: 'warning', code: 'outsidePage', message: `Object "${object.name}" extends outside page bounds`, params: { name: object.name } });
      }

      if (object.type === 'text') {
        const text = object.text || '';
        const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(text);
        if (hasArabic && object.direction !== 'rtl') {
          reportObject({ level: 'warning', code: 'arabicDirection', message: `Arabic text "${object.name}" is not set to right-to-left direction`, params: { name: object.name } });
        }
        if (/\{\{\s*[\w.-]+\s*\}\}/u.test(text)) {
          reportObject({ level: 'warning', code: 'unresolvedPlaceholder', message: `Text "${object.name}" still contains an unresolved data placeholder`, params: { name: object.name } });
        }
        if (object.fontSize !== undefined && object.fontSize * 0.75 < 6) {
          reportObject({ level: 'warning', code: 'smallText', message: `Text "${object.name}" is smaller than 6 pt at print size`, params: { name: object.name } });
        }
        if (object.fontFamily) {
          const family = normalizeFontFamily(object.fontFamily.split(',')[0]);
          if (!knownFonts.has(family) && !GENERIC_FONTS.has(family)) {
            reportObject({ level: 'warning', code: 'fontNotBundled', message: `Font "${family}" is not bundled in the app; verify it is available before export`, params: { name: family } });
          }
        }
      }

      if (object.type === 'image' && object.width > 0) {
        const sourcePixels = object.imageWidth || object.width;
        const effectiveDpi = sourcePixels / (object.width / 96);
        if (effectiveDpi < safeDpi) {
          reportObject({ level: 'warning', code: 'lowResolution', message: `Image "${object.name}" is approximately ${Math.round(effectiveDpi)} DPI at output size (target ${safeDpi} DPI)`, params: { name: object.name, actual: Math.round(effectiveDpi), target: safeDpi } });
        }
      }
    }
    if (!page.objects.length) report({ level: 'error', code: 'emptyPage', message: 'Page has no objects' });
  }
  return issues;
}
