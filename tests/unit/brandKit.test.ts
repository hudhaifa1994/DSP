import { describe, expect, it } from 'vitest';
import { createBrandKitObjects } from '../../src/design-engine/brandKit';
import { createDocument } from '../../src/types/design';
import type { BrandProfile } from '../../src/services/brand';

const profile: BrandProfile = {
  id: 'brand-test', name: 'جامعة النور', colors: ['#17365d', '#caa54b'], fonts: ['Tajawal', 'Inter'],
  contact: 'info@example.test', letterhead: 'شهادة تقدير', logo: 'data:image/png;base64,AA==',
};

describe('reusable brand kits', () => {
  it('creates locked, grouped brand elements with RTL-aware text and optional logo', () => {
    const doc = createDocument();
    const groupId = 'brand-kit-test';
    const objects = createBrandKitObjects(profile, doc.pages[0], groupId);
    expect(objects.map(object => object.type)).toEqual(['rect', 'text', 'text', 'text', 'image']);
    expect(objects.every(object => object.locked && object.groupId === groupId)).toBe(true);
    expect(objects.find(object => object.name.endsWith('· name'))?.direction).toBe('rtl');
    expect(objects.find(object => object.name.endsWith('· logo'))?.src).toBe(profile.logo);
    expect(objects.find(object => object.name.endsWith('· accent band'))?.fill).toBe(profile.colors[1]);
  });

  it('omits empty letterhead, contact, and logo components', () => {
    const doc = createDocument();
    const minimal = { ...profile, letterhead: ' ', contact: '', logo: undefined };
    const objects = createBrandKitObjects(minimal, doc.pages[0], 'brand-kit-minimal');
    expect(objects).toHaveLength(2);
    expect(objects.every(object => object.locked)).toBe(true);
  });
});
