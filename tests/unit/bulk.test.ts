
import { describe, it, expect } from 'vitest';
import { replacePlaceholders, extractPlaceholders, buildFilename, findDuplicates } from '../../src/design-engine/bulk';
describe('bulk data helpers',()=>{
 it('replaces placeholders and leaves unknown fields empty',()=>expect(replacePlaceholders('Hi {{full_name}} {{missing}}',{full_name:'أمل'})).toBe('Hi أمل '));
 it('extracts unique fields',()=>expect(extractPlaceholders(['{{a}}/{{b}}','{{a}}'])).toEqual(['a','b']));
 it('sanitizes output names',()=>expect(buildFilename('{{name}}/{index}',{name:'A/B'},0)).toBe('A_B_0001'));
 it('finds duplicate values while ignoring blanks',()=>expect(findDuplicates(['x','y','x','',' '])).toEqual(['x']));
});
