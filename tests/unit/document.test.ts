
import { describe, it, expect } from 'vitest';
import { createDocument, createObject } from '../../src/types/design';
import { serializeDocument, deserializeDocument } from '../../src/design-engine/serialize';
import { alignObjects } from '../../src/design-engine/alignment';
import { rgbToCmyk } from '../../src/design-engine/color';
import { assignGroup, clearGroups, expandGroupedSelection } from '../../src/design-engine/groups';
describe('document serialization and design math',()=>{
 it('round trips document with Arabic text',()=>{const d=createDocument('تجربة');d.pages[0].objects.push(createObject({type:'text',text:'أهلاً بالعالم 2026'}));expect(deserializeDocument(serializeDocument(d))).toMatchObject({title:'تجربة',pages:[{objects:[{text:'أهلاً بالعالم 2026'}]}]})});
 it('rejects invalid project JSON shape',()=>expect(()=>deserializeDocument('{"pages":[]}')).toThrow());
 it('rejects remote image URLs in imported projects',()=>{const d=createDocument();d.pages[0].objects.push(createObject({type:'image',src:'https://example.invalid/image.png',imageOriginalSrc:'https://example.invalid/image.png'}));expect(()=>deserializeDocument(serializeDocument(d))).toThrow()});
 it('aligns objects to page center',()=>{const out=alignObjects([{id:'1',x:1,y:1,width:10,height:20} as any],'center-h',100,100,true);expect(out[0].x).toBe(45)});
 it('converts pure black to CMYK black',()=>expect(rgbToCmyk(0,0,0)).toEqual({c:0,m:0,y:0,k:100}));
 it('groups selected elements, expands grouped selection and ungroups together',()=>{const a=createObject({type:'rect'}),b=createObject({type:'text'}),c=createObject({type:'circle'});const grouped=assignGroup([a,b,c],[a.id,b.id],'g1');expect(expandGroupedSelection(grouped,[a.id])).toEqual([a.id,b.id]);const ungrouped=clearGroups(grouped,[b.id]);expect(ungrouped[0].groupId).toBeUndefined();expect(ungrouped[1].groupId).toBeUndefined();expect(ungrouped[2].groupId).toBeUndefined()});
});
