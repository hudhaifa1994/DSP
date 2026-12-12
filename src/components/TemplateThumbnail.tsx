import type { DesignDocument, DesignObject } from '../types/design';
export function TemplateThumbnail({ document, className = '' }: { document: DesignDocument; className?: string }) {
  const page = document.pages[0];
  const draw = (o: DesignObject, i: number) => {
    if (!o.visible) return null;
    if (o.type === 'rect' || o.type === 'shape') return <rect key={o.id || i} x={o.x} y={o.y} width={o.width} height={o.height} rx={o.shapeKind === 'rounded' ? 12 : 0} fill={o.fill} stroke={o.strokeWidth ? o.stroke : 'none'} strokeWidth={o.strokeWidth} opacity={o.opacity}/>;
    if (o.type === 'circle') return <ellipse key={o.id || i} cx={o.x + o.width/2} cy={o.y + o.height/2} rx={o.width/2} ry={o.height/2} fill={o.fill} stroke={o.strokeWidth ? o.stroke : 'none'} strokeWidth={o.strokeWidth} opacity={o.opacity}/>;
    if (o.type === 'line') return <line key={o.id || i} x1={o.x} y1={o.y} x2={o.x+o.width} y2={o.y+o.height} stroke={o.stroke || o.fill} strokeWidth={o.strokeWidth || 2}/>;
    if (o.type === 'text') return <text key={o.id || i} x={o.x + (o.textAlign === 'center' ? o.width/2 : o.textAlign === 'right' ? o.width : 0)} y={o.y + (o.fontSize || 20)} fill={o.fill} fontSize={o.fontSize} fontFamily={o.fontFamily || 'Tajawal'} fontWeight={o.fontWeight} textAnchor={o.textAlign === 'center' ? 'middle' : o.textAlign === 'right' ? 'end' : 'start'} direction={o.direction || 'ltr'} opacity={o.opacity}>{(o.text || '').slice(0, 54)}</text>;
    if (o.type === 'svg' && o.svg) return <g key={o.id || i} transform={`translate(${o.x} ${o.y}) scale(${o.width/24} ${o.height/24})`} opacity={o.opacity}><rect x="0" y="0" width="24" height="24" fill="none" stroke={o.fill}/><circle cx="12" cy="12" r="7" fill="none" stroke={o.fill}/></g>;
    return null;
  };
  return <svg className={className} viewBox={`0 0 ${page.width} ${page.height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={document.title}>
    <rect width={page.width} height={page.height} fill={page.background}/>{page.objects.map(draw)}
  </svg>;
}
