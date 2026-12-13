
import * as fabric from 'fabric';
import type { DesignObject, DesignPage } from '../types/design';

export async function objectToFabric(obj: DesignObject): Promise<fabric.FabricObject | null> {
  const base = { left: obj.x, top: obj.y, angle: obj.rotation, opacity: obj.opacity, visible: obj.visible, flipX: !!obj.flipX, flipY: !!obj.flipY, lockMovementX: obj.locked, lockMovementY: obj.locked, lockScalingX: obj.locked, lockScalingY: obj.locked, lockRotation: obj.locked, lockSkewingX: obj.locked, lockSkewingY: obj.locked, data: { dspId: obj.id } };
  if (obj.type === 'text') {
    const t = new fabric.Textbox(obj.text || '', {
      ...base, width: obj.width, fontSize: obj.fontSize || 24, fontFamily: obj.fontFamily || "'Tajawal'",
      fontWeight: (obj.fontWeight as any) || '400', fontStyle: (obj.fontStyle as any) || 'normal',
      fill: obj.fill, stroke: obj.strokeWidth > 0 ? obj.stroke : undefined, strokeWidth: obj.strokeWidth || 0,
      textAlign: (obj.textAlign as any) || 'left', direction: obj.direction || 'ltr', lineHeight: obj.lineHeight || 1.2,
      charSpacing: (obj.letterSpacing || 0) * 10, underline: !!obj.underline,
      shadow: obj.shadow ? new fabric.Shadow({ color: obj.shadow.color, blur: obj.shadow.blur, offsetX: obj.shadow.offsetX, offsetY: obj.shadow.offsetY }) : undefined,
    });
    return t;
  }
  if (obj.type === 'image' && obj.src) {
    try {
      const img = await fabric.FabricImage.fromURL(obj.src);
      const adj=obj.imageAdjustments;
      const filters: any[]=[];
      if(adj?.brightness) filters.push(new fabric.filters.Brightness({brightness:adj.brightness}));
      if(adj?.contrast) filters.push(new fabric.filters.Contrast({contrast:adj.contrast}));
      if(adj?.saturation) filters.push(new fabric.filters.Saturation({saturation:adj.saturation}));
      if(adj?.blur) filters.push(new fabric.filters.Blur({blur:adj.blur}));
      img.filters=filters; if(filters.length) img.applyFilters();
      img.set({ ...base, scaleX: obj.width / (img.width || 1), scaleY: obj.height / (img.height || 1) }); return img;
    } catch { return null; }
  }
  if (obj.type === 'svg' && obj.svg) {
    try {
      const { objects } = await fabric.loadSVGFromString(obj.svg);
      const group = fabric.util.groupSVGElements(objects.filter((o): o is fabric.FabricObject => o !== null), { ...base });
      group.set({ scaleX: obj.width / (group.width || 1), scaleY: obj.height / (group.height || 1) });
      return group;
    } catch { return null; }
  }
  if (obj.type === 'circle') return new fabric.Circle({ ...base, radius: Math.min(obj.width, obj.height) / 2, fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth });
  if (obj.type === 'line') return new fabric.Line([obj.x, obj.y, obj.x + obj.width, obj.y + obj.height], { ...base, stroke: obj.stroke || obj.fill, strokeWidth: obj.strokeWidth || 2 });
  if (obj.type === 'rect' || obj.type === 'shape') {
    const rx = obj.shapeKind === 'rounded' ? 16 : 0;
    return new fabric.Rect({ ...base, width: obj.width, height: obj.height, rx, ry: rx, fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth });
  }
  if (obj.type === 'path' && obj.svg) {
    try { const p = new fabric.Path(obj.svg, { ...base, fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth }); return p; } catch { return null; }
  }
  return new fabric.Rect({ ...base, width: obj.width, height: obj.height, fill: obj.fill, stroke: obj.stroke, strokeWidth: obj.strokeWidth });
}

export async function renderPageToCanvas(canvas: fabric.StaticCanvas, page: DesignPage, isCurrent: () => boolean = () => true) {
  const prepared: fabric.FabricObject[] = [];
  for (const obj of page.objects) {
    if (!obj.visible) continue;
    const f = await objectToFabric(obj);
    if (f) prepared.push(f);
  }
  if (!isCurrent()) return;
  canvas.clear();
  canvas.backgroundColor = page.background;
  canvas.setDimensions({ width: page.width, height: page.height });
  canvas.add(...prepared);
  canvas.renderAll();
}

export function fabricToPatch(f: fabric.FabricObject): Partial<DesignObject> {
  return { x: f.left || 0, y: f.top || 0, width: (f.width || 0) * (f.scaleX || 1), height: (f.height || 0) * (f.scaleY || 1), rotation: f.angle || 0, opacity: f.opacity ?? 1 };
}
