import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowLeft, Search, LayoutTemplate, Languages, Sparkles } from 'lucide-react';
import { TEMPLATES } from '../modules/templates/library';
import { TemplateThumbnail } from '../components/TemplateThumbnail';
import { useEditorStore } from '../stores/editorStore';

type LanguageFilter = 'all' | 'ar' | 'en' | 'bilingual';
export default function TemplatesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const setDoc = useEditorStore(s => s.setDoc);
  const [category, setCategory] = useState('All');
  const [languageMode, setLanguageMode] = useState<LanguageFilter>('all');
  const [query, setQuery] = useState('');
  const isArabic = i18n.language.startsWith('ar');
  const ArrowForward = isArabic ? ArrowLeft : ArrowRight;
  const rows = useMemo(() => TEMPLATES.filter(template => {
    const matchesCategory = category === 'All' || template.category === category;
    const matchesLanguage = languageMode === 'all' || template.languageMode === languageMode;
    const haystack = `${template.name} ${template.nameAr} ${template.style}`.toLocaleLowerCase();
    return matchesCategory && matchesLanguage && haystack.includes(query.toLocaleLowerCase());
  }), [category, languageMode, query]);
  const openTemplate = (template: (typeof TEMPLATES)[number]) => {
    setDoc(template.build(), false);
    navigate('/editor');
  };
  const categories = [
    { id: 'All', label: t('all') },
    { id: 'Certificates', label: t('certificates') },
    { id: 'Cards', label: t('cards') },
  ];
  const languageFilters: { id: LanguageFilter; label: string }[] = [
    { id: 'all', label: t('allDirections') },
    { id: 'ar', label: t('arabicRtl') },
    { id: 'en', label: t('englishLtr') },
    { id: 'bilingual', label: t('arabicEnglish') },
  ];
  const languageLabel = (mode?: 'ar' | 'en' | 'bilingual') => {
    if (mode === 'ar') return t('arabicRtl');
    if (mode === 'en') return t('englishLtr');
    if (mode === 'bilingual') return t('arabicEnglish');
    return null;
  };

  return (
    <div className="template-library-page">
      <div className="template-library-heading">
        <div>
          <p className="eyebrow"><Sparkles size={14} />{t('designLibrary')}</p>
          <h1>{t('templates')} <span>{TEMPLATES.length}</span></h1>
          <p>{t('templateLibraryIntro')}</p>
        </div>
        <div className="template-library-mark"><LayoutTemplate size={21} /><Languages size={17} /></div>
      </div>

      <div className="template-toolbar">
        <label className="template-search"><Search size={17} /><input aria-label={t('search')} placeholder={t('searchTemplates')} value={query} onChange={event => setQuery(event.target.value)} /><kbd>⌕</kbd></label>
        <div className="template-categories" role="group" aria-label={t('categories')}>
          {categories.map(item => <button key={item.id} className={category === item.id ? 'filter-chip filter-chip-active' : 'filter-chip'} onClick={() => setCategory(item.id)}>{item.label}{category === item.id && <span>{item.id === 'All' ? TEMPLATES.length : TEMPLATES.filter(x => x.category === item.id).length}</span>}</button>)}
        </div>
      </div>

      <div className="template-direction-row">
        <span className="direction-caption"><Languages size={15} />{t('textDirection')}</span>
        <div className="direction-filters" role="group" aria-label={t('textDirection')}>
          {languageFilters.map(filter => <button key={filter.id} className={languageMode === filter.id ? 'direction-chip direction-chip-active' : 'direction-chip'} onClick={() => setLanguageMode(filter.id)}>{filter.label}</button>)}
        </div>
      </div>

      <div className="template-results-bar"><span>{t('showingTemplates', { count: rows.length })}</span><span className="local-template-note"><span />{t('editableLocalTemplates')}</span></div>
      {rows.length > 0 ? <div className="template-catalog-grid">
        {rows.map(template => {
          const language = languageLabel(template.languageMode);
          return <button key={template.id} className="catalog-template-card" onClick={() => openTemplate(template)}>
            <span className={`catalog-template-preview ${template.category === 'Cards' ? 'catalog-card-preview' : ''}`}>
              <TemplateThumbnail document={template.build()} />
              <span className="catalog-preview-action">{t('useTemplate')}<ArrowForward size={15} /></span>
              <span className={`catalog-style-tag catalog-style-${template.style.toLowerCase()}`}>{template.style}</span>
            </span>
            <span className="catalog-template-info">
              <span className="catalog-title-line"><b>{isArabic ? template.nameAr : template.name}</b><ArrowForward size={15} /></span>
              <span className="catalog-meta-line"><span>{template.category === 'Cards' ? t('cards') : t('certificates')}</span><span>·</span><span>{template.widthMm}×{template.heightMm} mm</span></span>
              {language && <span className={`catalog-language-tag catalog-language-${template.languageMode}`}>{language}</span>}
            </span>
          </button>;
        })}
      </div> : <div className="template-empty-state"><span><LayoutTemplate size={23} /></span><b>{t('noMatchingTemplates')}</b><p>{t('changeTemplateFilters')}</p><button onClick={() => { setQuery(''); setCategory('All'); setLanguageMode('all'); }}>{t('clearFilters')}</button></div>}
    </div>
  );
}
