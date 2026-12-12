
import React from 'react';
import ReactDOM from 'react-dom/client';
import './i18n';
import './styles/index.css';
import App from './App';
import { useSettingsStore } from './stores/settingsStore';
import '@fontsource/inter/latin-400.css'; import '@fontsource/inter/latin-700.css';
import '@fontsource/tajawal/arabic-400.css'; import '@fontsource/tajawal/arabic-700.css'; import '@fontsource/tajawal/latin-400.css';
import '@fontsource/amiri/arabic-400.css'; import '@fontsource/amiri/arabic-700.css';
import '@fontsource/cairo/arabic-400.css'; import '@fontsource/cairo/arabic-700.css';
import '@fontsource/noto-naskh-arabic/arabic-400.css'; import '@fontsource/noto-naskh-arabic/arabic-700.css';
import '@fontsource/noto-kufi-arabic/arabic-400.css'; import '@fontsource/rubik/latin-400.css'; import '@fontsource/playfair-display/latin-400.css';
const theme=useSettingsStore.getState().theme;document.documentElement.classList.toggle('dark',theme==='dark');
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
