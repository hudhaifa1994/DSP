import mammoth from 'mammoth/mammoth.browser';
import { createDocument, createObject, createPage, mmToPx } from '../types/design';
import type { DesignDocument, DesignObject, DesignPage } from '../types/design';

const MAX_DOCX_BYTES = 25 * 1024 * 1024;
const PAGE_WIDTH = mmToPx(210);
const PAGE_HEIGHT = mmToPx(297);
const MARGIN_X = 54;
const MARGIN_Y = 56;
const BODY_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

function isArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(text);
}

/** Imports DOCX content as editable text and image objects. It intentionally reflows content to A4. */
export async function importWordDocument(file: File): Promise<DesignDocument> {
  if (file.size === 0 || file.size > MAX_DOCX_BYTES) throw new Error('Word file must be between 1 byte and 25 MB');
  if (!file.name.toLowerCase().endsWith('.docx')) throw new Error('Only modern .docx Word files are supported');

  const converted = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, {
    convertImage: mammoth.images.dataUri,
    externalFileAccess: false,
  });
  const parsed = new DOMParser().parseFromString(converted.value, 'text/html');
  const title = file.name.replace(/\.docx$/i, '').trim() || 'Imported Word document';
  const document = createDocument(title);
  const pages: DesignPage[] = [];
  let page = createPage('Page 1', PAGE_WIDTH, PAGE_HEIGHT);
  page.background = '#ffffff';
  let y = MARGIN_Y;
  let objectCount = 0;

  const nextPage = () => {
    pages.push(page);
    page = createPage(`Page ${pages.length + 1}`, PAGE_WIDTH, PAGE_HEIGHT);
    page.background = '#ffffff';
    y = MARGIN_Y;
  };
  const addObject = (object: DesignObject) => {
    if (++objectCount > 5000) throw new Error('Word document contains too many elements (maximum 5,000)');
    page.objects.push(object);
  };
  const ensureRoom = (height: number) => {
    if (y + height > PAGE_HEIGHT - MARGIN_Y && y > MARGIN_Y) nextPage();
  };
  const addText = (rawText: string, tag: string) => {
    const text = rawText.replace(/\s+/gu, ' ').trim();
    if (!text) return;
    const headingLevel = /^h[1-6]$/i.test(tag) ? Number(tag.slice(1)) : 0;
    const listItem = tag.toLowerCase() === 'li';
    const fontSize = headingLevel === 1 ? 32 : headingLevel === 2 ? 27 : headingLevel === 3 ? 23 : headingLevel ? 20 : 18;
    const capacity = Math.max(12, Math.floor(BODY_WIDTH / (fontSize * 0.56)));
    const lines = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / capacity)), 0);
    const height = Math.max(fontSize * 1.55, lines * fontSize * 1.45 + 6);
    ensureRoom(Math.min(height, PAGE_HEIGHT - MARGIN_Y * 2));
    const rtl = isArabic(text);
    const content = listItem ? `• ${text}` : text;
    addObject(createObject({
      type: 'text', name: headingLevel ? `Heading ${headingLevel}` : 'Word paragraph',
      x: MARGIN_X, y, width: BODY_WIDTH, height: Math.min(height, PAGE_HEIGHT - MARGIN_Y - y),
      text: content, fontSize, fontFamily: "'Tajawal'", fontWeight: headingLevel <= 2 && headingLevel > 0 ? 700 : 400,
      fill: '#172033', direction: rtl ? 'rtl' : 'ltr', textAlign: rtl ? 'right' : 'left',
      lineHeight: 1.35,
    }));
    y += height + (headingLevel ? 10 : 6);
  };
  const addImage = (image: HTMLImageElement) => {
    const src = image.getAttribute('src') || '';
    if (!src.startsWith('data:image/')) return;
    const width = Number(image.getAttribute('width')) || 360;
    const height = Number(image.getAttribute('height')) || 220;
    const scale = Math.min(1, BODY_WIDTH / width, 420 / height);
    const boxWidth = Math.max(1, width * scale);
    const boxHeight = Math.max(1, height * scale);
    ensureRoom(boxHeight + 12);
    addObject(createObject({
      type: 'image', name: image.getAttribute('alt') || 'Word image',
      x: MARGIN_X, y, width: boxWidth, height: boxHeight,
      imageWidth: width, imageHeight: height, src,
    }));
    y += boxHeight + 12;
  };

  const processNode = (node: Element) => {
    const tag = node.tagName.toLowerCase();
    if (tag === 'table') {
      for (const row of Array.from(node.querySelectorAll('tr'))) {
        const cells = Array.from(row.querySelectorAll('th,td')).map(cell => cell.textContent?.trim() || '');
        addText(cells.join('   |   '), 'p');
      }
      return;
    }
    if (/^(p|h[1-6]|li|blockquote|pre)$/.test(tag)) {
      const text = node.textContent || '';
      addText(text, tag);
      node.querySelectorAll('img').forEach(addImage);
      return;
    }
    if (tag === 'img') { addImage(node as HTMLImageElement); return; }
    for (const child of Array.from(node.children)) processNode(child);
  };
  for (const child of Array.from(parsed.body.children)) processNode(child);
  if (!objectCount) throw new Error('No text or embedded images could be read from this Word document');
  pages.push(page);
  document.pages = pages;
  document.activePageId = pages[0].id;
  document.metadata = {
    ...document.metadata,
    importedFrom: 'docx',
    importNote: 'Word content was reflowed to editable A4 pages; exact Word pagination, columns, and advanced formatting are not preserved.',
    importWarnings: String(converted.messages.filter(message => message.type === 'warning').length),
  };
  return document;
}
