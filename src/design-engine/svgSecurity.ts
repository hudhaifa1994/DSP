/** Strictly removes active or remote SVG content before the imported markup is rendered. */
export function sanitizeSvg(source: string): string {
  if (source.length > 5_000_000) throw new Error('SVG is larger than 5 MB');
  const parser = new DOMParser();
  const doc = parser.parseFromString(source, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('Malformed SVG document');
  const root = doc.documentElement;
  if (root.localName.toLowerCase() !== 'svg') throw new Error('File is not an SVG');
  doc.querySelectorAll('script,style,foreignObject,iframe,object,embed,audio,video').forEach(n => n.remove());
  for (const node of Array.from(doc.querySelectorAll('*'))) {
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase(); const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) node.removeAttribute(attr.name);
      if ((name === 'href' || name.endsWith(':href')) && value && !value.startsWith('#') && !/^data:image\/(png|jpeg|gif|webp);/i.test(value)) node.removeAttribute(attr.name);
      if (name === 'style') node.removeAttribute(attr.name);
      if ((name === 'fill' || name === 'stroke') && /url\s*\(/i.test(attr.value) && !/^url\(\s*#[\w.-]+\s*\)$/i.test(attr.value.trim())) node.removeAttribute(attr.name);
    }
  }
  return new XMLSerializer().serializeToString(root);
}
