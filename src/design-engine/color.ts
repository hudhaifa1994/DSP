
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex); const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn); const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min; const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0; if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)); else if (max === gn) h = (bn - rn) / d + 2; else h = (rn - gn) / d + 4;
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
}
/** Approximate CMYK conversion for display/preflight only (not press-accurate). */
export function rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: Math.round((1 - rn - k) / (1 - k) * 100), m: Math.round((1 - gn - k) / (1 - k) * 100), y: Math.round((1 - bn - k) / (1 - k) * 100), k: Math.round(k * 100) };
}
export const BRAND_PALETTES: Record<string, string[]> = {
  Gold: ['#b8860b', '#d4af37', '#f5d67b', '#8a6d1b', '#fff8e1'],
  Silver: ['#c0c0c0', '#e8e8e8', '#8e8e8e', '#f5f5f5', '#4a4a4a'],
  Bronze: ['#cd7f32', '#b87333', '#8c5a2b', '#e0a370', '#5d3a1a'],
  Navy: ['#0a1f44', '#14295e', '#1e3a8a', '#3b82f6', '#dbeafe'],
  Burgundy: ['#4a0e18', '#6b1220', '#8b1e2d', '#a83232', '#f3d9d9'],
  Emerald: ['#064e3b', '#065f46', '#059669', '#10b981', '#d1fae5'],
  Corporate: ['#111827', '#374151', '#6b7280', '#2563eb', '#f9fafb'],
};
