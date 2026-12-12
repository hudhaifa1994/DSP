
/** History engine: bounded snapshot stack with undo/redo. */
export class HistoryStack<T> {
  private past: T[] = []; private future: T[] = [];
  constructor(private limit = 80) {}
  push(state: T) { this.past.push(structuredClone(state)); if (this.past.length > this.limit) this.past.shift(); this.future = []; }
  undo(current: T): T | null { if (!this.past.length) return null; this.future.push(structuredClone(current)); return this.past.pop()!; }
  redo(current: T): T | null { if (!this.future.length) return null; this.past.push(structuredClone(current)); return this.future.pop()!; }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  clear() { this.past = []; this.future = []; }
}
