
import { createDocument, createObject, mmToPx, type DesignDocument } from '../../types/design';

export interface TemplateEntry { id: string; name: string; nameAr: string; category: string; style: string; widthMm: number; heightMm: number; orientation: 'portrait' | 'landscape'; version: number; build: () => DesignDocument; }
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
function cardDoc(name: string, s: typeof STYLES[number], wMm: number, hMm: number, labelAr = 'بطاقة تعريف'): DesignDocument {
  const doc = createDocument(name);
  const W = mmToPx(wMm), H = mmToPx(hMm);
  const page = doc.pages[0]; page.width = W; page.height = H; page.background = s.bg;
  page.objects.push(
    createObject({ type: 'rect', name: 'Card bg', x: 0, y: 0, width: W, height: H, fill: s.bg, stroke: s.accent, strokeWidth: 2 }),
    createObject({ type: 'rect', name: 'Accent bar', x: 0, y: 0, width: 14, height: H, fill: s.accent }),
    createObject({ type: 'text', name: 'Card category', x: 40, y: 12, width: W - 80, height: 24, text: labelAr, fontSize: 16, fontFamily: "'Tajawal'", fontWeight: 700, fill: s.accent, direction: 'rtl' }),
    createObject({ type: 'text', name: 'Name', x: 40, y: H * 0.3, width: W - 80, height: 50, text: '{{full_name}}', fontSize: 34, fontFamily: "'Cairo'", fontWeight: 700, fill: s.text, direction: 'rtl', placeholder: '{{full_name}}' }),
    createObject({ type: 'text', name: 'Role', x: 40, y: H * 0.3 + 56, width: W - 80, height: 34, text: '{{job_title}}', fontSize: 20, fontFamily: "'Tajawal'", fill: s.accent, direction: 'rtl', placeholder: '{{job_title}}' }),
    createObject({ type: 'text', name: 'Org', x: 40, y: H - 60, width: W - 80, height: 30, text: '{{organization}}', fontSize: 16, fontFamily: "'Tajawal'", fill: s.sub, direction: 'rtl', placeholder: '{{organization}}' }),
  );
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
  { id: 'id', name: 'ID Card', nameAr: 'بطاقة هوية' },
  { id: 'employee', name: 'Employee Card', nameAr: 'بطاقة موظف' },
  { id: 'business', name: 'Business Card', nameAr: 'بطاقة عمل' },
  { id: 'membership', name: 'Membership Card', nameAr: 'بطاقة عضوية' },
  { id: 'invitation', name: 'Invitation Card', nameAr: 'بطاقة دعوة' },
  { id: 'occasion', name: 'Occasion Card', nameAr: 'بطاقة مناسبة' },
  { id: 'congratulations', name: 'Congratulations Card', nameAr: 'بطاقة تهنئة' },
  { id: 'loyalty', name: 'Loyalty Card', nameAr: 'بطاقة ولاء' },
  { id: 'identification', name: 'Identification Card', nameAr: 'بطاقة تعريف' },
  { id: 'event', name: 'Event Card', nameAr: 'بطاقة فعالية' },
];
export const TEMPLATES: TemplateEntry[] = [
  ...CERT_TYPES.flatMap((c, ci) => STYLES.slice(0, 3).map((s, si) => ({
    id: `tpl-${c.id}-${s.style.toLowerCase()}`, name: `${c.name} — ${s.style}`, nameAr: `${c.nameAr} — ${s.style}`,
    category: 'Certificates', style: s.style, widthMm: 297, heightMm: 210, orientation: 'landscape' as const, version: 1,
    build: () => certDoc(`${c.name} — ${s.style}`, s, 297, 210, c.nameAr),
  }))),
  ...CARD_TYPES.flatMap((c) => STYLES.slice(0, 1).map((s) => ({
    id: `tpl-card-${c.id}`, name: `${c.name} — ${s.style}`, nameAr: `${c.nameAr} — ${s.style}`,
    category: 'Cards', style: s.style, widthMm: 90, heightMm: 50, orientation: 'landscape' as const, version: 1,
    build: () => cardDoc(`${c.name} — ${s.style}`, s, 90, 50, c.nameAr),
  }))),
];
export const TEMPLATE_CATEGORIES = ['Certificates', 'Cards'];
export const TEMPLATE_STYLES = STYLES.map(s => s.style);
