
import { describe,it,expect } from 'vitest';
import { TEMPLATES } from '../../src/modules/templates/library';
describe('starter template library',()=>{
 it('contains more than forty editable templates',()=>expect(TEMPLATES.length).toBeGreaterThanOrEqual(40));
 it('builds independent editable documents',()=>{const a=TEMPLATES[0].build(),b=TEMPLATES[0].build();expect(a.pages[0].objects.length).toBeGreaterThan(5);a.title='Changed';expect(b.title).not.toBe('Changed')});
});
