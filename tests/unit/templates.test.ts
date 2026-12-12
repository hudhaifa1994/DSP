
import { describe,it,expect } from 'vitest';
import { TEMPLATES } from '../../src/modules/templates/library';
describe('starter template library',()=>{
 it('contains more than 150 editable templates',()=>expect(TEMPLATES.length).toBeGreaterThanOrEqual(150));
 it('builds independent editable documents',()=>{const a=TEMPLATES[0].build(),b=TEMPLATES[0].build();expect(a.pages[0].objects.length).toBeGreaterThan(5);a.title='Changed';expect(b.title).not.toBe('Changed')});
 it('provides Arabic RTL, English LTR, and mixed bilingual card variants',()=>{
  const cards=TEMPLATES.filter(template=>template.category==='Cards');
  expect(cards).toHaveLength(120);
  expect(new Set(cards.map(template=>template.id)).size).toBe(cards.length);
  const arabic=cards.find(template=>template.languageMode==='ar')!;
  const english=cards.find(template=>template.languageMode==='en')!;
  const bilingual=cards.find(template=>template.languageMode==='bilingual')!;
  expect(arabic.direction).toBe('rtl');
  expect(english.direction).toBe('ltr');
  expect(bilingual.direction).toBe('mixed');
  expect(arabic.build().pages[0].objects.find(object=>object.name==='Full name')?.direction).toBe('rtl');
  expect(english.build().pages[0].objects.find(object=>object.name==='Full name')?.direction).toBe('ltr');
  const bilingualObjects=bilingual.build().pages[0].objects;
  expect(bilingualObjects.find(object=>object.name==='Arabic name')?.direction).toBe('rtl');
  expect(bilingualObjects.find(object=>object.name==='English name')?.direction).toBe('ltr');
 });
});
