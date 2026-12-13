
import { create } from 'zustand';
import type { DesignDocument, DesignObject } from '../types/design';
import { createDocument } from '../types/design';
import { HistoryStack } from '../design-engine/history';

interface EditorState {
  doc: DesignDocument;
  selectedIds: string[];
  zoom: number;
  showGrid: boolean; showGuides: boolean; showSafeArea: boolean; showBleed: boolean; showCropMarks: boolean;
  dirty: boolean; lastSaved: string | null;
  history: HistoryStack<DesignDocument>;
  setDoc: (doc: DesignDocument, pushHistory?: boolean) => void;
  updateObject: (id: string, patch: Partial<DesignObject>) => void;
  updateObjects: (updates: { id: string; patch: Partial<DesignObject> }[]) => void;
  addObject: (obj: DesignObject) => void;
  removeObjects: (ids: string[]) => void;
  setSelected: (ids: string[]) => void;
  setZoom: (z: number) => void;
  toggle: (key: 'showGrid' | 'showGuides' | 'showSafeArea' | 'showBleed' | 'showCropMarks') => void;
  undo: () => void; redo: () => void;
  markSaved: () => void;
}
export const useEditorStore = create<EditorState>((set, get) => ({
  doc: createDocument(), selectedIds: [], zoom: 1,
  showGrid: true, showGuides: true, showSafeArea: false, showBleed: false, showCropMarks: false,
  dirty: false, lastSaved: null, history: new HistoryStack<DesignDocument>(80),
  setDoc: (doc, pushHistory = true) => { const s = get(); if (pushHistory) s.history.push(s.doc); set({ doc, dirty: true }); },
  updateObject: (id, patch) => { const s = get(); const doc = structuredClone(s.doc); const page = doc.pages.find(p => p.id === doc.activePageId)!; const obj = page.objects.find(o => o.id === id); if (obj) { s.history.push(s.doc); Object.assign(obj, patch); } set({ doc, dirty: true }); },
  updateObjects: (updates) => { const s=get();if(!updates.length)return;const doc=structuredClone(s.doc);const page=doc.pages.find(p=>p.id===doc.activePageId)!;let changed=false;for(const u of updates){const obj=page.objects.find(o=>o.id===u.id);if(obj){Object.assign(obj,u.patch);changed=true}}if(changed){s.history.push(s.doc);set({doc,dirty:true})} },
  addObject: (obj) => { const s = get(); const doc = structuredClone(s.doc); const page = doc.pages.find(p => p.id === doc.activePageId)!; page.objects.push(obj); s.history.push(s.doc); set({ doc, dirty: true, selectedIds: [obj.id] }); },
  removeObjects: (ids) => { const s = get(); const doc = structuredClone(s.doc); const page = doc.pages.find(p => p.id === doc.activePageId)!; page.objects = page.objects.filter(o => !ids.includes(o.id)); s.history.push(s.doc); set({ doc, dirty: true, selectedIds: [] }); },
  setSelected: (ids) => set({ selectedIds: ids }),
  setZoom: (z) => set({ zoom: Math.max(0.1, Math.min(4, z)) }),
  toggle: (key) => set((s) => ({ [key]: !s[key] } as any)),
  undo: () => { const s = get(); const prev = s.history.undo(s.doc); if (prev) set({ doc: prev, dirty: true }); },
  redo: () => { const s = get(); const next = s.history.redo(s.doc); if (next) set({ doc: next, dirty: true }); },
  markSaved: () => set({ dirty: false, lastSaved: new Date().toISOString() }),
}));
