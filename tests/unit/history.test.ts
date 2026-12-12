
import { describe, it, expect } from 'vitest';
import { HistoryStack } from '../../src/design-engine/history';
describe('HistoryStack',()=>{
 it('undoes and redoes snapshots',()=>{const h=new HistoryStack<{n:number}>();const one={n:1},two={n:2};h.push(one);expect(h.undo(two)).toEqual(one);expect(h.redo(one)).toEqual(two)});
 it('respects bounded history',()=>{const h=new HistoryStack<number>(2);h.push(1);h.push(2);h.push(3);expect(h.undo(4)).toBe(3);expect(h.undo(3)).toBe(2);expect(h.undo(2)).toBeNull()});
});
