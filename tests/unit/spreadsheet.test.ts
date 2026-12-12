import { describe,it,expect } from 'vitest';
import { normalizeSpreadsheetRows } from '../../src/services/spreadsheet';
describe('spreadsheet normalization',()=>{
 it('converts values to trimmed strings and normalizes dates',()=>{const result=normalizeSpreadsheetRows([{Name:'  آمال ',Date:new Date('2026-06-07T00:00:00Z'),Count:4}]);expect(result.rows[0]).toEqual({Name:'آمال',Date:'2026-06-07',Count:'4'});expect(result.columns).toEqual(['Name','Date','Count'])});
 it('caps returned rows and reports truncation',()=>{const records=Array.from({length:4},(_,i)=>({id:i}));const result=normalizeSpreadsheetRows(records,2);expect(result.rows).toHaveLength(2);expect(result.truncated).toBe(true)});
 it('handles an empty worksheet',()=>expect(normalizeSpreadsheetRows([])).toMatchObject({rows:[],columns:[],truncated:false}));
});
