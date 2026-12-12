
import { create } from 'zustand';
import { persistAppData } from '../services/appDataStorage';
interface SettingsState {
  lang: string; theme: 'light' | 'dark'; autosave: boolean; autosaveMinutes: number;
  defaultDpi: number; exportPath: string; projectPath: string;
  set: (patch: Partial<SettingsState>) => void;
}
const saved = (() => { try { return JSON.parse(localStorage.getItem('dsp.settings') || '{}'); } catch { return {}; } })();
export const useSettingsStore = create<SettingsState>((set) => ({
  lang: saved.lang || 'ar', theme: saved.theme || 'dark', autosave: saved.autosave ?? true,
  autosaveMinutes: saved.autosaveMinutes || 2, defaultDpi: saved.defaultDpi || 300,
  exportPath: saved.exportPath || '', projectPath: saved.projectPath || '',
  set: (patch) => { set(patch); const s = useSettingsStore.getState(); const value={lang:s.lang,theme:s.theme,autosave:s.autosave,autosaveMinutes:s.autosaveMinutes,defaultDpi:s.defaultDpi,exportPath:s.exportPath,projectPath:s.projectPath};localStorage.setItem('dsp.settings',JSON.stringify(value));void persistAppData('dsp.settings',value).catch(console.error); },
}));
