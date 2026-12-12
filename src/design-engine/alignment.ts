
import type { DesignObject } from '../types/design';
export type AlignMode = 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom';
export function alignObjects(objects: DesignObject[], mode: AlignMode, pageW: number, pageH: number, toPage = false): DesignObject[] {
  if (!objects.length) return objects;
  const minX = toPage ? 0 : Math.min(...objects.map(o => o.x));
  const maxX = toPage ? pageW : Math.max(...objects.map(o => o.x + o.width));
  const minY = toPage ? 0 : Math.min(...objects.map(o => o.y));
  const maxY = toPage ? pageH : Math.max(...objects.map(o => o.y + o.height));
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  return objects.map(o => {
    const n = { ...o };
    if (mode === 'left') n.x = minX;
    if (mode === 'right') n.x = maxX - o.width;
    if (mode === 'center-h') n.x = cx - o.width / 2;
    if (mode === 'top') n.y = minY;
    if (mode === 'bottom') n.y = maxY - o.height;
    if (mode === 'center-v') n.y = cy - o.height / 2;
    return n;
  });
}
export function distributeObjects(objects: DesignObject[], axis: 'h' | 'v'): DesignObject[] {
  if (objects.length < 3) return objects;
  const sorted = [...objects].sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y));
  const first = sorted[0], last = sorted[sorted.length - 1];
  const total = axis === 'h' ? last.x + last.width - first.x : last.y + last.height - first.y;
  const sumSizes = sorted.reduce((s, o) => s + (axis === 'h' ? o.width : o.height), 0);
  const gap = (total - sumSizes) / (sorted.length - 1);
  let pos = axis === 'h' ? first.x : first.y;
  return sorted.map(o => { const n = { ...o }; if (axis === 'h') { n.x = pos; pos += o.width + gap; } else { n.y = pos; pos += o.height + gap; } return n; });
}
export function snapToGrid(value: number, grid = 10): number { return Math.round(value / grid) * grid; }
