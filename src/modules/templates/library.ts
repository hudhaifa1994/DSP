
import { createDocument, createObject, mmToPx, type DesignDocument } from '../../types/design';

export interface TemplateEntry { id: string; name: string; nameAr: string; category: string; style: string; widthMm: number; heightMm: number; orientation: 'portrait' | 'landscape'; version: number; languageMode?: 'ar' | 'en' | 'bilingual'; direction?: 'rtl' | 'ltr' | 'mixed'; build: () => DesignDocument; }
const STYLES = [
  { style: 'Luxury', bg: '#0f172a', accent: '#d4af37', text: '#f8fafc', sub: '#cbd5e1' },
  { style: 'Royal', bg: '#1e1b4b', accent: '#f59e0b', text: '#ffffff', sub: '#e0e7ff' },
  { style: 'Classic', bg: '#ffffff', accent: '#7c2d12', text: '#1c1917', sub: '#57534e' },
  { style: 'Corporate', bg: '#f8fafc', accent: '#2563eb', text: '#0f172a', sub: '#475569' },
  { style: 'Modern', bg: '#ffffff', accent: '#7c3aed', text: '#111827', sub: '#6b7280' },
  { style: 'Minimal', bg: '#ffffff', accent: '#111827', text: '#111827', sub: '#9ca3af' },
  { style: 'Academic', bg: '#fffbeb', accent: '#92400e', text: '#451a03', sub: '#78350f' },
  { style: 'Islamic', bg: '#064e3b', accent: '#d4af37', text: '#ecfdf5', sub: '#a7f3d0' },
  { style: 'Creative', bg: '#fdf4ff', accent: '#db2777', text: '#500724', sub: '#9d174d' },
  { style: 'Technology', bg: '#020617', accent: '#22d3ee', text: '#f1f5f9', sub: '#94a3b8' },
];
function certDoc(name: string, s: typeof STYLES[number], wMm: number, hMm: number, titleAr = 'شهادة تقدير'): DesignDocument {
  const doc = createDocument(name);
  const W = mmToPx(wMm), H = mmToPx(hMm);
  const page = doc.pages[0]; page.width = W; page.height = H; page.background = s.bg;
  const m = 60;
  page.objects.push(
    createObject({ type: 'rect', name: 'Border', x: m, y: m, width: W - m * 2, height: H - m * 2, fill: 'transparent', stroke: s.accent, strokeWidth: 3 }),
    createObject({ type: 'rect', name: 'Inner border', x: m + 14, y: m + 14, width: W - (m + 14) * 2, height: H - (m + 14) * 2, fill: 'transparent', stroke: s.accent, strokeWidth: 1 }),
    createObject({ type: 'text', name: 'Title', x: 0, y: H * 0.16, width: W, height: 70, text: titleAr, fontSize: 52, fontFamily: "'Noto Naskh Arabic'", fontWeight: 700, textAlign: 'center', fill: s.text, direction: 'rtl' }),
    createObject({ type: 'text', name: 'Subtitle', x: 0, y: H * 0.16 + 80, width: W, height: 40, text: 'CERTIFICATE OF APPRECIATION', fontSize: 20, fontFamily: "'Inter'", textAlign: 'center', fill: s.accent, direction: 'ltr' }),
    createObject({ type: 'text', name: 'Presented to', x: 0, y: H * 0.38, width: W, height: 36, text: 'تُمنح هذه الشهادة إلى', fontSize: 24, fontFamily: "'Tajawal'", textAlign: 'center', fill: s.sub, direction: 'rtl' }),
    createObject({ type: 'text', name: 'Recipient', x: 0, y: H * 0.45, width: W, height: 70, text: '{{full_name}}', fontSize: 46, fontFamily: "'Amiri'", fontWeight: 700, textAlign: 'center', fill: s.accent, direction: 'rtl', placeholder: '{{full_name}}' }),
    createObject({ type: 'text', name: 'Body', x: W * 0.15, y: H * 0.58, width: W * 0.7, height: 80, text: 'تقديراً لجهوده المتميزة في {{course_name}}', fontSize: 22, fontFamily: "'Tajawal'", textAlign: 'center', fill: s.text, direction: 'rtl', placeholder: '{{course_name}}' }),
    createObject({ type: 'text', name: 'Date', x: W * 0.08, y: H * 0.82, width: W * 0.3, height: 30, text: '{{issue_date}}', fontSize: 18, fontFamily: "'Tajawal'", textAlign: 'center', fill: s.sub, direction: 'rtl', placeholder: '{{issue_date}}' }),
    createObject({ type: 'text', name: 'Signature', x: W * 0.62, y: H * 0.82, width: W * 0.3, height: 30, text: '{{trainer_name}}', fontSize: 18, fontFamily: "'Tajawal'", textAlign: 'center', fill: s.sub, direction: 'rtl', placeholder: '{{trainer_name}}' }),
    createObject({ type: 'text', name: 'Org', x: 0, y: H * 0.9, width: W, height: 30, text: '{{organization}}', fontSize: 16, fontFamily: "'Inter'", textAlign: 'center', fill: s.sub, direction: 'ltr', placeholder: '{{organization}}' }),
  );
  return doc;
}
type CardLanguageMode = 'ar' | 'en' | 'bilingual';
type CardTheme = { style: string; bg: string; accent: string; secondary: string; text: string; sub: string; border: string };
const CARD_THEMES: CardTheme[] = [
  { style: 'Studio', bg: '#f5f7fb', accent: '#3657a7', secondary: '#8ba7e2', text: '#17243c', sub: '#5c6d88', border: '#d7dfef' },
  { style: 'Noir', bg: '#171a23', accent: '#d6b36b', secondary: '#778297', text: '#f6f3eb', sub: '#c4c7cf', border: '#55505a' },
  { style: 'Sage', bg: '#edf4ef', accent: '#2b735c', secondary: '#9bc2aa', text: '#17372c', sub: '#597366', border: '#cbdcd0' },
  { style: 'Terracotta', bg: '#fbf2eb', accent: '#b45338', secondary: '#db9a78', text: '#39231d', sub: '#7b5b4f', border: '#e8d5c9' },
];
const CARD_LANGUAGES: { id: CardLanguageMode; name: string; nameAr: string; direction: 'rtl' | 'ltr' | 'mixed' }[] = [
  { id: 'ar', name: 'Arabic · RTL', nameAr: 'عربي · من اليمين لليسار', direction: 'rtl' },
  { id: 'en', name: 'English · LTR', nameAr: 'إنجليزي · من اليسار لليمين', direction: 'ltr' },
  { id: 'bilingual', name: 'Arabic + English', nameAr: 'عربي + إنجليزي', direction: 'mixed' },
];
function cardDoc(name: string, typeName: string, typeNameAr: string, theme: CardTheme, language: CardLanguageMode, layout: number, wMm: number, hMm: number): DesignDocument {
  const doc = createDocument(name);
  const W = mmToPx(wMm), H = mmToPx(hMm);
  const page = doc.pages[0]; page.width = W; page.height = H; page.background = theme.bg;
  const rtl = language === 'ar';
  const bilingual = language === 'bilingual';
  const align: 'right' | 'left' = rtl ? 'right' : 'left';
  const inset = 24;
  const objects = page.objects;
  const rect = (objectName: string, x: number, y: number, width: number, height: number, fill: string, stroke = 'transparent', strokeWidth = 0) =>
    createObject({ type: 'rect', name: objectName, x, y, width, height, fill, stroke, strokeWidth });
  const circle = (objectName: string, x: number, y: number, size: number, fill: string, stroke = 'transparent') =>
    createObject({ type: 'circle', name: objectName, x, y, width: size, height: size, fill, stroke, strokeWidth: stroke === 'transparent' ? 0 : 1 });
  const text = (objectName: string, x: number, y: number, width: number, height: number, value: string, direction: 'rtl' | 'ltr', size: number, fill: string, weight: number | string = 400, family = direction === 'rtl' ? "'Tajawal'" : "'Inter'") =>
    createObject({ type: 'text', name: objectName, x, y, width, height, text: value, direction, textAlign: direction === 'rtl' ? 'right' : 'left', fontSize: size, fontFamily: family, fontWeight: weight, fill, placeholder: value.includes('{{') ? value : undefined });

  objects.push(rect('Card surface', 0, 0, W, H, theme.bg, theme.border, 1));
  if (layout === 0) {
    const stripeX = rtl ? W - 11 : 0;
    objects.push(rect('Signature color rail', stripeX, 0, 11, H, theme.accent));
  } else if (layout === 1) {
    objects.push(rect('Color header band', 0, 0, W, 35, theme.accent));
    objects.push(rect('Header accent edge', 0, 34, W, 2, theme.secondary));
  } else {
    objects.push(rect('Top hairline', 0, 0, W, 5, theme.accent));
    objects.push(rect('Bottom accent block', rtl ? 0 : W - 40, H - 5, 40, 5, theme.secondary));
  }

  const logoX = rtl ? 17 : W - 43;
  const logoY = layout === 1 ? 45 : 17;
  objects.push(circle('Logo mark outer', logoX, logoY, 25, theme.accent));
  objects.push(circle('Logo mark detail', logoX + 7, logoY + 7, 11, theme.bg, theme.bg));

  const label = (language === 'en' ? typeName : typeNameAr);
  if (layout === 1) {
    if (bilingual) {
      objects.push(text('Category Arabic', inset, 8, W * 0.46, 18, typeNameAr, 'rtl', 12, '#ffffff', 700));
      objects.push(text('Category English', W * 0.52, 9, W * 0.42, 16, typeName, 'ltr', 9, '#ffffff', 700));
    } else {
      const direction = rtl ? 'rtl' : 'ltr';
      objects.push(text('Card category', inset, 8, W - inset * 2, 18, label, direction, 12, '#ffffff', 700));
    }
  } else if (bilingual) {
    objects.push(text('Category Arabic', inset, 14, W * 0.43, 17, typeNameAr, 'rtl', 10, theme.accent, 700));
    objects.push(text('Category English', W * 0.53, 14, W * 0.4, 17, typeName, 'ltr', 9, theme.accent, 700));
  } else {
    const direction = rtl ? 'rtl' : 'ltr';
    objects.push(text('Card category', inset, 15, W - inset * 2, 18, label, direction, 11, theme.accent, 700));
  }

  const nameStartY = layout === 1 ? 72 : 58;
  if (bilingual) {
    objects.push(text('Arabic name', inset, nameStartY, W - inset * 2, 24, '{{full_name_ar}}', 'rtl', 19, theme.text, 700, "'Cairo'"));
    objects.push(text('English name', inset, nameStartY + 25, W - inset * 2, 20, '{{full_name_en}}', 'ltr', 12, theme.sub, 600));
    objects.push(text('Arabic role', inset, nameStartY + 50, W * 0.44, 17, '{{job_title_ar}}', 'rtl', 10, theme.accent, 600));
    objects.push(text('English role', W * 0.53, nameStartY + 50, W * 0.4, 17, '{{job_title}}', 'ltr', 9, theme.sub, 500));
  } else {
    const direction = rtl ? 'rtl' : 'ltr';
    const family = rtl ? "'Cairo'" : "'Inter'";
    objects.push(text('Full name', inset, nameStartY, W - inset * 2, 29, '{{full_name}}', direction, 22, theme.text, 700, family));
    objects.push(text('Job title', inset, nameStartY + 31, W - inset * 2, 19, '{{job_title}}', direction, 12, theme.accent, 600));
  }

  const ruleY = H - 47;
  objects.push(rect('Contact separator', inset, ruleY, W - inset * 2, 1, theme.border));
  if (bilingual) {
    objects.push(text('Arabic organization', inset, ruleY + 7, W * 0.45, 17, '{{organization_ar}}', 'rtl', 10, theme.text, 600));
    objects.push(text('English organization', W * 0.53, ruleY + 7, W * 0.4, 17, '{{organization}}', 'ltr', 9, theme.sub, 500));
    objects.push(text('Email contact', inset, ruleY + 25, W - inset * 2, 14, '{{email}}  ·  {{phone}}', 'ltr', 8, theme.sub, 400));
  } else {
    const direction = rtl ? 'rtl' : 'ltr';
    objects.push(text('Organization', inset, ruleY + 7, W - inset * 2, 17, '{{organization}}', direction, 11, theme.text, 600));
    const contact = rtl ? '{{phone}}  ·  {{email}}' : '{{email}}  ·  {{phone}}';
    objects.push(text('Contact details', inset, ruleY + 25, W - inset * 2, 14, contact, direction, 8, theme.sub, 400));
  }
  return doc;
}
const CERT_TYPES = [
  { id: 'appreciation', name: 'Certificate of Appreciation', nameAr: 'شهادة تقدير' },
  { id: 'thanks', name: 'Certificate of Thanks', nameAr: 'شهادة شكر' },
  { id: 'excellence', name: 'Certificate of Excellence', nameAr: 'شهادة تفوق' },
  { id: 'graduation', name: 'Graduation Certificate', nameAr: 'شهادة تخرج' },
  { id: 'training', name: 'Training Certificate', nameAr: 'شهادة تدريب' },
  { id: 'experience', name: 'Experience Certificate', nameAr: 'شهادة خبرة' },
  { id: 'participation', name: 'Participation Certificate', nameAr: 'شهادة مشاركة' },
  { id: 'achievement', name: 'Achievement Certificate', nameAr: 'شهادة إنجاز' },
  { id: 'honor', name: 'Certificate of Honor', nameAr: 'شهادة تكريم' },
  { id: 'attendance', name: 'Attendance Certificate', nameAr: 'شهادة حضور' },
  { id: 'accreditation', name: 'Accreditation Certificate', nameAr: 'شهادة اعتماد' },
];
const CARD_TYPES = [
  { id: 'id', name: 'ID Card', nameAr: 'بطاقة هوية', widthMm: 86, heightMm: 54 },
  { id: 'employee', name: 'Employee Card', nameAr: 'بطاقة موظف', widthMm: 90, heightMm: 50 },
  { id: 'business', name: 'Business Card', nameAr: 'بطاقة عمل', widthMm: 90, heightMm: 50 },
  { id: 'membership', name: 'Membership Card', nameAr: 'بطاقة عضوية', widthMm: 86, heightMm: 54 },
  { id: 'invitation', name: 'Invitation Card', nameAr: 'بطاقة دعوة', widthMm: 100, heightMm: 70 },
  { id: 'occasion', name: 'Occasion Card', nameAr: 'بطاقة مناسبة', widthMm: 100, heightMm: 70 },
  { id: 'congratulations', name: 'Congratulations Card', nameAr: 'بطاقة تهنئة', widthMm: 100, heightMm: 70 },
  { id: 'loyalty', name: 'Loyalty Card', nameAr: 'بطاقة ولاء', widthMm: 86, heightMm: 54 },
  { id: 'identification', name: 'Identification Card', nameAr: 'بطاقة تعريف', widthMm: 86, heightMm: 54 },
  { id: 'event', name: 'Event Card', nameAr: 'بطاقة فعالية', widthMm: 90, heightMm: 50 },
];
export const TEMPLATES: TemplateEntry[] = [
  ...CERT_TYPES.flatMap((c, ci) => STYLES.slice(0, 3).map((s, si) => ({
    id: `tpl-${c.id}-${s.style.toLowerCase()}`, name: `${c.name} — ${s.style}`, nameAr: `${c.nameAr} — ${s.style}`,
    category: 'Certificates', style: s.style, widthMm: 297, heightMm: 210, orientation: 'landscape' as const, version: 1,
    build: () => certDoc(`${c.name} — ${s.style}`, s, 297, 210, c.nameAr),
  }))),
  ...CARD_TYPES.flatMap((card, cardIndex) => CARD_THEMES.flatMap(theme => CARD_LANGUAGES.map(language => ({
    id: `tpl-card-${card.id}-${theme.style.toLowerCase()}-${language.id}`,
    name: `${card.name} — ${theme.style} · ${language.name}`,
    nameAr: `${card.nameAr} — ${theme.style} · ${language.nameAr}`,
    category: 'Cards', style: theme.style, widthMm: card.widthMm, heightMm: card.heightMm,
    orientation: 'landscape' as const, version: 1, languageMode: language.id, direction: language.direction,
    build: () => cardDoc(`${card.name} — ${theme.style} · ${language.name}`, card.name, card.nameAr, theme, language.id, cardIndex % 3, card.widthMm, card.heightMm),
  })))),
];
export const TEMPLATE_CATEGORIES = ['Certificates', 'Cards'];
export const TEMPLATE_STYLES = STYLES.map(s => s.style);
