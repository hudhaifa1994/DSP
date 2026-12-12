import { describe,it,expect } from 'vitest';
import JSZip from 'jszip';
import { createDocument } from '../../src/types/design';
import { serializeDocument } from '../../src/design-engine/serialize';
import { createProjectPackage, openProjectPackage, isZipHeader } from '../../src/services/projectPackage';

describe('project archive format',()=>{
 it('round-trips a project through the .designstudio package',async()=>{const doc=createDocument('شهادة اختبار');const bytes=await createProjectPackage(doc);const opened=await openProjectPackage(bytes);expect(opened.title).toBe(doc.title);expect(opened.pages[0].id).toBe(doc.pages[0].id);expect(isZipHeader(bytes.slice(0,4))).toBe(true)});
 it('rejects path traversal entries',async()=>{const zip=new JSZip();zip.file('../outside.txt','unsafe');zip.file('project.json',serializeDocument(createDocument()));const bytes=await zip.generateAsync({type:'uint8array'});await expect(openProjectPackage(bytes)).rejects.toThrow('Unsafe project archive path')});
 it('rejects archives missing project.json',async()=>{const zip=new JSZip();zip.file('manifest.json','{}');const bytes=await zip.generateAsync({type:'uint8array'});await expect(openProjectPackage(bytes)).rejects.toThrow('missing project.json')});
});
