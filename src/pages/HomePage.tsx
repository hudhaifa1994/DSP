import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Clock3, Files, FolderOpen, LayoutTemplate, Plus,
  Sparkles, Star, WandSparkles,
} from 'lucide-react';
import { TEMPLATES } from '../modules/templates/library';
import { listProjects, loadProject } from '../services/projects';
import { useEditorStore } from '../stores/editorStore';
import { createDocument } from '../types/design';
import { TemplateThumbnail } from '../components/TemplateThumbnail';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const setDoc = useEditorStore(s => s.setDoc);
  const isArabic = i18n.language.startsWith('ar');
  const ArrowForward = isArabic ? ArrowLeft : ArrowRight;
  const ArrowBack = isArabic ? ArrowRight : ArrowLeft;
  const projects = useMemo(() => listProjects(), []);
  const recent = projects.slice(0, 3);
  const favorites = projects.filter(project => project.favorite).slice(0, 3);
  const featured = useMemo(() => {
    const cards = TEMPLATES.filter(template => template.category === 'Cards').slice(0, 1);
    const certificates = TEMPLATES.filter(template => template.category === 'Certificates').filter((_, i) => i % 3 === 0).slice(0, 3);
    return [...certificates, ...cards];
  }, []);

  const startBlank = () => {
    setDoc(createDocument(t('newDesign')));
    navigate('/editor');
  };
  const openTemplate = (template: (typeof TEMPLATES)[number]) => {
    setDoc(template.build(), false);
    navigate('/editor');
  };
  const openProject = (id: string) => {
    const document = loadProject(id);
    if (document) {
      setDoc(document, false);
      navigate('/editor');
    } else {
      navigate('/projects');
    }
  };
  const dateLabel = new Intl.DateTimeFormat(isArabic ? 'ar' : 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return (
    <div className="dashboard-page">
      <div className="dashboard-intro">
        <div>
          <p className="eyebrow"><Sparkles size={14} />{t('workspace')}</p>
          <h1>{isArabic ? 'مساحة أفكارك، جاهزة للتصميم' : 'Your ideas, ready to take shape'}</h1>
          <p className="intro-copy">{isArabic ? 'أنشئ الشهادات والبطاقات والمطبوعات، واحفظ مشاريعك على جهازك.' : 'Create certificates, cards and print pieces, with your projects saved on this device.'}</p>
        </div>
        <div className="date-chip"><Clock3 size={15} />{dateLabel}</div>
      </div>

      <section className="dashboard-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="hero-kicker"><WandSparkles size={14} />{isArabic ? 'ابدأ من هنا' : 'A fresh canvas awaits'}</span>
          <h2 id="hero-title">{isArabic ? <>حوّل فكرتك<br /><span>إلى تصميم يلفت النظر.</span></> : <>Turn a good idea<br /><span>into a design worth keeping.</span></>}</h2>
          <p>{isArabic ? 'ابدأ من صفحة فارغة، أو اختر قالباً قابلاً للتعديل يناسب مشروعك.' : 'Start from a blank page or choose an editable template that fits your next project.'}</p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={startBlank}><Plus size={18} />{t('newDesign')}</button>
            <button className="hero-secondary" onClick={() => navigate('/templates')}>{t('browseTemplates')}<ArrowForward size={16} /></button>
          </div>
          <div className="hero-trust"><span className="trust-icon"><ShieldMark /></span><span>{t('savedLocally')}</span><span className="trust-divider" /><span>{TEMPLATES.length} {t('templatesCount')}</span></div>
        </div>
        <div className="hero-art" aria-label={isArabic ? 'معاينة من مكتبة القوالب' : 'Template library preview'}>
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-preview-back"><TemplateThumbnail document={featured[1]?.build() ?? TEMPLATES[0].build()} /></div>
          <div className="hero-preview-front"><TemplateThumbnail document={featured[0]?.build() ?? TEMPLATES[0].build()} /></div>
          <div className="hero-note"><span className="hero-note-icon"><Star size={14} fill="currentColor" /></span><span><b>{TEMPLATES.length}</b><small>{t('editableTemplates')}</small></span></div>
          <div className="hero-floating-chip"><span className="floating-swatch" />{isArabic ? 'مصممة للطباعة' : 'Made for print'}</div>
        </div>
      </section>

      <section className="dashboard-stats" aria-label={t('workspace')}>
        <button className="stat-card" onClick={() => navigate('/projects')}>
          <span className="stat-icon stat-violet"><FolderOpen size={19} /></span>
          <span className="stat-text"><small>{t('projects')}</small><b>{projects.length}</b></span>
          <ArrowForward size={15} className="stat-arrow" />
        </button>
        <button className="stat-card" onClick={() => navigate('/templates')}>
          <span className="stat-icon stat-blue"><LayoutTemplate size={19} /></span>
          <span className="stat-text"><small>{t('templates')}</small><b>{TEMPLATES.length}</b></span>
          <ArrowForward size={15} className="stat-arrow" />
        </button>
        <button className="stat-card" onClick={() => navigate('/bulk')}>
          <span className="stat-icon stat-amber"><Files size={19} /></span>
          <span className="stat-text"><small>{t('bulk')}</small><b>{isArabic ? 'إنشاء دفعة' : 'Create a batch'}</b></span>
          <ArrowForward size={15} className="stat-arrow" />
        </button>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div><p className="eyebrow">{isArabic ? 'واصل من حيث توقفت' : 'Pick up where you left off'}</p><h2><Clock3 size={18} />{t('recentProjects')}</h2></div>
          {recent.length > 0 && <button className="text-link" onClick={() => navigate('/projects')}>{t('viewAll')}<ArrowForward size={15} /></button>}
        </div>
        {recent.length > 0 ? <div className="recent-grid">
          {recent.map((project, index) => {
            const document = loadProject(project.id);
            return <button key={project.id} className="recent-card" onClick={() => openProject(project.id)}>
              <span className={`recent-preview recent-preview-${index}`}>
                {document ? <TemplateThumbnail document={document} /> : <span className="recent-placeholder"><FolderOpen size={22} /></span>}
                {project.favorite && <span className="recent-favorite"><Star size={13} fill="currentColor" /></span>}
                <span className="recent-open"><ArrowForward size={16} /></span>
              </span>
              <span className="recent-meta"><b>{project.title}</b><small>{new Date(project.updatedAt).toLocaleDateString(isArabic ? 'ar' : 'en', { month: 'short', day: 'numeric' })}</small></span>
            </button>;
          })}
        </div> : <div className="empty-projects">
          <span className="empty-icon"><FolderOpen size={21} /></span>
          <div><b>{t('noProjectsYet')}</b><p>{t('startWithTemplate')}</p></div>
          <button className="empty-action" onClick={startBlank}>{t('newDesign')}<ArrowForward size={15} /></button>
        </div>}
      </section>

      <section className="dashboard-section templates-section">
        <div className="section-heading">
          <div><p className="eyebrow">{isArabic ? 'بداية جميلة لمشروعك' : 'A thoughtful place to start'}</p><h2><LayoutTemplate size={18} />{t('featuredTemplates')}</h2></div>
          <button className="text-link" onClick={() => navigate('/templates')}>{t('viewAll')}<ArrowForward size={15} /></button>
        </div>
        <div className="featured-grid">
          {featured.map(template => <button key={template.id} className="featured-card" onClick={() => openTemplate(template)}>
            <span className="featured-thumb"><TemplateThumbnail document={template.build()} /><span className="featured-hover"><Plus size={17} />{t('useTemplate')}</span></span>
            <span className="featured-meta"><span><b>{isArabic ? template.nameAr : template.name}</b><small>{template.category === 'Cards' ? t('cards') : t('certificates')}</small></span><ArrowBack size={16} /></span>
          </button>)}
        </div>
      </section>

      {favorites.length > 0 && <section className="dashboard-section favorite-strip">
        <div className="section-heading">
          <div><p className="eyebrow">{isArabic ? 'تصاميمك المحفوظة' : 'Your saved picks'}</p><h2><Star size={18} />{t('favorites')}</h2></div>
          <button className="text-link" onClick={() => navigate('/projects')}>{t('viewAll')}<ArrowForward size={15} /></button>
        </div>
        <div className="favorite-list">{favorites.map(project => <button key={project.id} onClick={() => openProject(project.id)}><span className="favorite-mini"><BadgeCheck size={17} /></span><span><b>{project.title}</b><small>{t('savedLocally')}</small></span><ArrowForward size={15} /></button>)}</div>
      </section>}

      <footer className="dashboard-footer"><span className="footer-dot" />{t('localWorkspace')}<span>·</span>{t('offlineFirst')}</footer>
    </div>
  );
}

function ShieldMark() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.2 16 4.5v4.8c0 4.1-2.5 6.9-6 8.5-3.5-1.6-6-4.4-6-8.5V4.5l6-2.3Z" stroke="currentColor" strokeWidth="1.5"/><path d="m7.2 9.9 1.8 1.8 3.8-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
