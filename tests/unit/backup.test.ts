import { beforeEach,describe,it,expect } from 'vitest';
import { buildBackupPayload,restoreBackupFile } from '../../src/services/backup';
import { createDocument } from '../../src/types/design';
beforeEach(()=>localStorage.clear());
describe('backup and restore validation',()=>{
 it('builds a portable backup with project documents and local settings',()=>{const doc=createDocument('Backup');localStorage.setItem('dsp.project.'+doc.id,JSON.stringify(doc));localStorage.setItem('dsp.projects',JSON.stringify([{id:doc.id,title:doc.title,updatedAt:doc.updatedAt,favorite:false,category:'General'}]));localStorage.setItem('dsp.settings','{"lang":"ar"}');const payload=buildBackupPayload();expect(payload.projects).toHaveLength(1);expect(payload.settings).toEqual({lang:'ar'})});
 it('rejects malformed backups before changing current settings',async()=>{localStorage.setItem('dsp.settings','{"theme":"dark"}');const file=new File(['{"format":"bad"}'],'bad.json',{type:'application/json'});await expect(restoreBackupFile(file)).rejects.toThrow();expect(localStorage.getItem('dsp.settings')).toBe('{"theme":"dark"}')});
 it('restores validated backup state and project metadata',async()=>{const doc=createDocument('Restored');const payload={format:'DesignStudioProBackup',version:1,createdAt:new Date().toISOString(),settings:{lang:'en'},brands:[],certificates:[],projects:[{meta:{id:doc.id,title:doc.title,updatedAt:doc.updatedAt,favorite:false,category:'General'},document:doc}]};const file=new File([JSON.stringify(payload)],'backup.json',{type:'application/json'});const result=await restoreBackupFile(file);expect(result.projects).toBe(1);expect(JSON.parse(localStorage.getItem('dsp.projects')||'[]')[0].id).toBe(doc.id)});
});
