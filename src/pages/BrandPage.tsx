
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { listBrands, saveBrand, deleteBrand, type BrandProfile } from '../services/brand';
import { BRAND_PALETTES } from '../design-engine/color';
import { useEditorStore } from '../stores/editorStore';
import { createBrandKitObjects } from '../design-engine/brandKit';
export default function BrandPage() {
  const { t } = useTranslation(); const [brands, setBrands] = useState(listBrands()); const [active, setActive] = useState<BrandProfile>({id:`brand-${Date.now()}`,name:'',colors:['#1e3a8a','#d4af37'],fonts:['Tajawal','Inter'],contact:'',letterhead:''});
  const save = () => { if (!active.name.trim()) return; saveBrand(active); setBrands(listBrands()); };
  const apply = () => {
    if (!active.name.trim()) return;
    const doc = structuredClone(useEditorStore.getState().doc);
    const page = doc.pages.find(p => p.id === doc.activePageId);
    if (!page) return;
    const metadataKey = `brand.kit.${page.id}`;
    const groupId = doc.metadata[metadataKey] || `brand-kit-${active.id}-${page.id}`;
    page.objects = page.objects.filter(object => object.groupId !== groupId);
    page.objects.push(...createBrandKitObjects(active, page, groupId));
    doc.metadata[metadataKey] = groupId;
    doc.metadata['brand.profileId'] = active.id;
    useEditorStore.getState().setDoc(doc);
  };
  const importLogo = (file?: File) => {
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      alert('Choose a PNG, JPEG or WebP logo up to 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setActive(current => ({ ...current, logo: typeof reader.result === 'string' ? reader.result : undefined }));
    reader.onerror = () => alert('Could not read the logo file.');
    reader.readAsDataURL(file);
  };
  return <div className="p-4 md:p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-5">{t('brand')}</h1><div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
    <div className="border rounded p-4"><h2 className="font-bold mb-3">{t('brandName')}</h2><input className="input w-full mb-3" value={active.name} onChange={e=>setActive({...active,name:e.target.value})} placeholder={t('brandName')}/>
      <label className="block mb-2">{t('brandContact')}<input className="input w-full" value={active.contact} onChange={e=>setActive({...active,contact:e.target.value})}/></label>
      <label className="block mb-2">{t('brandLetterhead')}<textarea className="input w-full min-h-20" value={active.letterhead} onChange={e=>setActive({...active,letterhead:e.target.value})}/></label>
      <label className="block mb-2">{t('brandLogoUpload')}<input className="input w-full" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>importLogo(e.target.files?.[0])}/></label>
      {active.logo&&<div className="flex items-center gap-3 mb-3"><img src={active.logo} alt={`${active.name} logo preview`} className="w-14 h-14 object-contain border rounded"/><button className="btn" onClick={()=>setActive({...active,logo:undefined})}>{t('removeLogo')}</button></div>}
      <label className="block mb-2">{t('brandFonts')}<input className="input w-full" value={active.fonts.join(',')} onChange={e=>setActive({...active,fonts:e.target.value.split(',').map(x=>x.trim())})}/></label>
      <div className="mb-3"><div className="mb-1">{t('fill')}</div>{active.colors.map((c,i)=><input key={i} type="color" value={c} onChange={e=>setActive({...active,colors:active.colors.map((v,j)=>j===i?e.target.value:v)})}/>)}</div>
      <p className="text-xs text-neutral-500 mb-2">{t('brandAppliedInfo')}</p>
      <div className="flex gap-2"><button className="btn-primary" onClick={save}>{t('save')}</button><button className="btn" disabled={!active.name.trim()} onClick={apply}>{t('applyBrand')}</button></div>
      <div className="mt-3 text-xs text-neutral-500">Palette samples: {Object.keys(BRAND_PALETTES).join(' · ')}</div>
    </div><div><h2 className="font-bold mb-3">{t('brandProfiles')}</h2>{brands.map(b=><div key={b.id} className="border rounded p-3 mb-2 flex items-center"><button className="flex-1 text-start" onClick={()=>setActive(b)}><b>{b.name}</b><div className="flex gap-1 mt-1">{b.colors.map(c=><span key={c} className="w-5 h-5 rounded" style={{background:c}}/>)}</div></button><button className="btn" onClick={()=>{deleteBrand(b.id);setBrands(listBrands())}}>Delete</button></div>)}{!brands.length&&<p className="text-neutral-500">{t('noResults')}</p>}</div>
  </div></div>;
}
