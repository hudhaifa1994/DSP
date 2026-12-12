
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { ar, en } from './locales';
const saved = localStorage.getItem('dsp.lang') || 'ar';
i18n.use(initReactI18next).init({
  lng: saved, fallbackLng: 'ar',
  resources: { ar: { translation: ar }, en: { translation: en } },
  interpolation: { escapeValue: false },
});
export function setLanguage(lang: string) {
  localStorage.setItem('dsp.lang', lang);
  i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
document.documentElement.lang = saved;
document.documentElement.dir = saved === 'ar' ? 'rtl' : 'ltr';
export default i18n;
