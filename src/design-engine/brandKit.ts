import { createObject, uid, type DesignObject, type DesignPage } from '../types/design';
import type { BrandProfile } from '../services/brand';

/** Builds a locked, grouped brand header/footer kit sized to the active page. */
export function createBrandKitObjects(profile: BrandProfile, page: DesignPage, groupId = uid('brand-kit')): DesignObject[] {
  const primary = profile.colors[0] || '#1e3a8a';
  const accent = profile.colors[1] || primary;
  const family = profile.fonts.find(Boolean) || 'Tajawal';
  const pad = Math.max(18, Math.round(page.width * 0.045));
  const bandHeight = Math.max(8, Math.round(page.height * 0.035));
  const titleY = bandHeight + Math.max(12, Math.round(page.height * 0.025));
  const titleHeight = Math.max(28, Math.round(page.height * 0.07));
  const smallFont = Math.max(10, Math.min(16, Math.round(page.height * 0.018)));
  const textWidth = Math.max(20, page.width - pad * 2);
  const objects: DesignObject[] = [
    createObject({
      id: uid('brand-object'), type: 'rect', name: `${profile.name} · accent band`,
      x: 0, y: 0, width: page.width, height: bandHeight,
      fill: accent, stroke: accent, strokeWidth: 0, groupId, locked: true,
    }),
    createObject({
      id: uid('brand-object'), type: 'text', name: `${profile.name} · name`,
      x: pad, y: titleY, width: textWidth, height: titleHeight,
      text: profile.name, fill: primary, stroke: '#000000', strokeWidth: 0,
      fontFamily: `'${family}'`, fontSize: Math.max(18, Math.min(34, Math.round(page.width * 0.03))),
      fontWeight: 700, textAlign: 'center', direction: /[\u0600-\u06FF]/u.test(profile.name) ? 'rtl' : 'ltr',
      groupId, locked: true,
    }),
  ];
  const footerY = Math.max(titleY + titleHeight + 6, page.height - Math.max(26, Math.round(page.height * 0.09)));
  if (profile.letterhead.trim()) {
    objects.push(createObject({
      id: uid('brand-object'), type: 'text', name: `${profile.name} · letterhead`,
      x: pad, y: footerY - smallFont - 4, width: textWidth, height: smallFont + 8,
      text: profile.letterhead.trim(), fill: primary, stroke: '#000000', strokeWidth: 0,
      fontFamily: `'${profile.fonts[1] || family}'`, fontSize: smallFont,
      textAlign: 'center', direction: /[\u0600-\u06FF]/u.test(profile.letterhead) ? 'rtl' : 'ltr',
      groupId, locked: true,
    }));
  }
  if (profile.contact.trim()) {
    objects.push(createObject({
      id: uid('brand-object'), type: 'text', name: `${profile.name} · contact`,
      x: pad, y: footerY, width: textWidth, height: smallFont + 8,
      text: profile.contact.trim(), fill: primary, stroke: '#000000', strokeWidth: 0,
      fontFamily: `'${profile.fonts[1] || family}'`, fontSize: smallFont,
      textAlign: 'center', direction: /[\u0600-\u06FF]/u.test(profile.contact) ? 'rtl' : 'ltr',
      groupId, locked: true,
    }));
  }
  if (profile.logo) {
    const size = Math.max(28, Math.min(page.width * 0.12, page.height * 0.2));
    objects.push(createObject({
      id: uid('brand-object'), type: 'image', name: `${profile.name} · logo`,
      x: pad, y: titleY, width: size, height: size, src: profile.logo,
      imageWidth: size, imageHeight: size, groupId, locked: true,
    }));
  }
  return objects;
}
