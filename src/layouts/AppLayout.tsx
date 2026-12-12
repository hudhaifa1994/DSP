import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, LayoutTemplate, FolderOpen, Type, Shapes, Files, BadgeCheck, Building2, Printer, Sparkles, Settings, Languages } from 'lucide-react';
import { setLanguage } from '../i18n';
import { useSettingsStore } from '../stores/settingsStore';
const nav = [
 ['/', 'home', Home], ['/templates','templates',LayoutTemplate], ['/projects','projects',FolderOpen], ['/fonts','fonts',Type], ['/icons','icons',Shapes], ['/bulk','bulk',Files], ['/certificates','certificates',BadgeCheck], ['/brand','brand',Building2], ['/print','print',Printer], ['/ai','aiAssistant',Sparkles], ['/settings','settings',Settings],
] as const;
export default function AppLayout() {
 const {t,i18n}=useTranslation();const store=useSettingsStore();
 return <div className="min-h-screen flex flex-col md:flex-row bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
  <aside className="fixed inset-x-0 bottom-0 z-50 h-14 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 flex flex-row md:relative md:inset-auto md:h-screen md:w-56 md:shrink-0 md:border-t-0 md:border-e md:flex-col">
   <div className="hidden md:block px-4 py-5 font-bold text-lg">Design Studio <span className="text-blue-500">Pro</span></div>
   <nav className="flex-1 flex flex-row overflow-x-auto px-1 md:px-2 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:space-y-1">{nav.map(([path,key,Icon])=><NavLink key={path} to={path} end={path==='/'} title={t(key)} className={({isActive})=>`nav-link max-md:!flex max-md:min-w-12 max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:px-1 max-md:py-1 max-md:text-[10px] ${isActive?'active':''}`}><Icon size={17}/><span className="max-md:hidden">{t(key)}</span></NavLink>)}</nav>
   <button title={t('language')} className="nav-link max-md:!flex max-md:min-w-12 max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:px-1 max-md:py-1 max-md:text-[10px] md:border-t md:border-neutral-200 md:dark:border-neutral-800" onClick={()=>{const l=i18n.language==='ar'?'en':'ar';setLanguage(l);store.set({lang:l})}}><Languages size={17}/><span className="max-md:hidden">{i18n.language==='ar'?'English':'العربية'}</span></button>
  </aside><main className="flex-1 min-w-0 overflow-auto pb-14 md:pb-0"><Outlet/></main>
 </div>;
}
