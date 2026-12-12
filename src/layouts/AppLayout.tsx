import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home, LayoutTemplate, FolderOpen, Type, Shapes, Files, BadgeCheck, Building2,
  Printer, Sparkles, Settings, Languages, Plus, Sun, Moon, MoreHorizontal,
  ShieldCheck, X, Palette,
} from 'lucide-react';
import { setLanguage } from '../i18n';
import { useSettingsStore } from '../stores/settingsStore';
import { useEditorStore } from '../stores/editorStore';
import { createDocument } from '../types/design';

const nav = [
  ['/', 'home', Home],
  ['/templates', 'templates', LayoutTemplate],
  ['/projects', 'projects', FolderOpen],
  ['/fonts', 'fonts', Type],
  ['/icons', 'icons', Shapes],
  ['/bulk', 'bulk', Files],
  ['/certificates', 'certificates', BadgeCheck],
  ['/brand', 'brand', Building2],
  ['/print', 'print', Printer],
  ['/ai', 'aiAssistant', Sparkles],
  ['/settings', 'settings', Settings],
] as const;
const mobileNav = ['/', '/templates', '/projects', '/bulk'] as const;

export default function AppLayout() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const store = useSettingsStore();
  const setDoc = useEditorStore(s => s.setDoc);
  const [moreOpen, setMoreOpen] = useState(false);
  const isArabic = i18n.language.startsWith('ar');
  const activeItem = nav.find(([path]) => path === location.pathname);
  const newDesign = () => {
    setDoc(createDocument(t('newDesign')));
    navigate('/editor');
  };
  const toggleLanguage = () => {
    const language = isArabic ? 'en' : 'ar';
    setLanguage(language);
    store.set({ lang: language });
  };
  const toggleTheme = () => {
    const theme = store.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    store.set({ theme });
  };
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `side-link ${isActive ? 'side-link-active' : ''}`;

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">
        <NavLink to="/" className="brand-lockup" aria-label={t('appName')}>
          <span className="brand-mark"><Palette size={21} strokeWidth={2.1} /></span>
          <span className="min-w-0">
            <span className="brand-title">Design Studio <b>Pro</b></span>
            <span className="brand-caption">{t('workspace')}</span>
          </span>
        </NavLink>

        <button className="sidebar-create" onClick={newDesign}>
          <Plus size={18} strokeWidth={2.5} />
          <span>{t('newDesign')}</span>
          <span className="create-shortcut">N</span>
        </button>

        <div className="sidebar-scroll">
          <p className="sidebar-label">{t('workspace')}</p>
          <nav aria-label={t('workspace')} className="side-nav">
            {nav.slice(0, 3).map(([path, key, Icon]) => (
              <NavLink key={path} to={path} end={path === '/'} className={navClass}>
                <Icon size={18} strokeWidth={1.8} /><span>{t(key)}</span>
                {path === '/projects' && <span className="nav-count">{localStorageProjectCount()}</span>}
              </NavLink>
            ))}
          </nav>

          <p className="sidebar-label sidebar-label-spaced">{t('creativeTools')}</p>
          <nav aria-label={t('creativeTools')} className="side-nav">
            {nav.slice(3, 10).map(([path, key, Icon]) => (
              <NavLink key={path} to={path} className={navClass}>
                <Icon size={18} strokeWidth={1.8} /><span>{t(key)}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="local-status"><span className="status-indicator" /><span>{t('localWorkspace')}</span><ShieldCheck size={15} /></div>
          <div className="sidebar-controls">
            <button className="icon-control" onClick={toggleTheme} title={store.theme === 'dark' ? t('light') : t('dark')} aria-label={store.theme === 'dark' ? t('light') : t('dark')}>
              {store.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button className="language-control" onClick={toggleLanguage} aria-label={isArabic ? 'English' : 'العربية'}>
              <Languages size={16} />{isArabic ? 'English' : 'العربية'}
            </button>
            <NavLink to="/settings" className="icon-control" aria-label={t('settings')} title={t('settings')}><Settings size={17} /></NavLink>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="workspace-header">
          <div className="header-context">
            <span className="mobile-brand-mark"><Palette size={19} /></span>
            <div className="header-page-title">{activeItem ? t(activeItem[1]) : t('appName')}</div>
            <div className="header-local-pill"><span className="status-indicator" />{t('localWorkspace')}</div>
          </div>
          <div className="header-actions">
            <button className="header-icon-button desktop-hide" onClick={toggleTheme} aria-label={store.theme === 'dark' ? t('light') : t('dark')} title={store.theme === 'dark' ? t('light') : t('dark')}>
              {store.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="header-icon-button desktop-hide" onClick={toggleLanguage} aria-label={isArabic ? 'English' : 'العربية'} title={t('language')}><Languages size={18} /></button>
            <button className="header-create" onClick={newDesign}><Plus size={17} /><span>{t('newDesign')}</span></button>
          </div>
        </header>

        <main className="page-canvas"><Outlet /></main>
      </div>

      <nav className="mobile-bottom-nav" aria-label={t('workspace')}>
        {nav.filter(([path]) => mobileNav.includes(path as (typeof mobileNav)[number])).map(([path, key, Icon]) => (
          <NavLink key={path} to={path} end={path === '/'} onClick={() => setMoreOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? 'mobile-nav-active' : ''}`}>
            <Icon size={19} strokeWidth={1.9} /><span>{t(key)}</span>
          </NavLink>
        ))}
        <button className={`mobile-nav-link ${moreOpen ? 'mobile-nav-active' : ''}`} onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen} aria-label={moreOpen ? t('close') : t('more')}>
          {moreOpen ? <X size={19} /> : <MoreHorizontal size={19} />}<span>{t('more')}</span>
        </button>
      </nav>

      {moreOpen && <>
        <button className="mobile-menu-backdrop" aria-label={t('close')} onClick={() => setMoreOpen(false)} />
        <div className="mobile-more-panel">
          <div className="mobile-more-heading"><span>{t('creativeTools')}</span><button className="icon-control" onClick={() => setMoreOpen(false)} aria-label={t('close')}><X size={17} /></button></div>
          <div className="mobile-more-grid">
            {nav.filter(([path]) => !mobileNav.includes(path as (typeof mobileNav)[number])).map(([path, key, Icon]) => (
              <NavLink key={path} to={path} onClick={() => setMoreOpen(false)} className={({ isActive }) => `mobile-more-link ${isActive ? 'mobile-more-active' : ''}`}>
                <Icon size={19} /><span>{t(key)}</span>
              </NavLink>
            ))}
            <button className="mobile-more-link" onClick={() => { toggleTheme(); setMoreOpen(false); }}>
              {store.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}<span>{store.theme === 'dark' ? t('light') : t('dark')}</span>
            </button>
            <button className="mobile-more-link" onClick={() => { toggleLanguage(); setMoreOpen(false); }}>
              <Languages size={19} /><span>{isArabic ? 'English' : 'العربية'}</span>
            </button>
          </div>
        </div>
      </>}
    </div>
  );
}

function localStorageProjectCount() {
  try {
    const projects = JSON.parse(localStorage.getItem('dsp.projects') || '[]');
    return Array.isArray(projects) ? projects.length : 0;
  } catch {
    return 0;
  }
}
