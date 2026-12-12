
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { listBrands, saveBrand, deleteBrand, type BrandProfile } from '../services/brand';
import { BRAND_PALETTES } from '../design-engine/color';
import { useEditorStore } from '../stores/editorStore';
export default function BrandPage() {
  const { t } = useTranslation(); const [brands, setBrands] = useState(listBrands()); const [active, setActive] = useState<BrandProfile>({id:`brand-${Date.now()}`,name:'',colors:['#1e3a8a','#d4af37'],fonts:['Tajawal','Inter'],contact:'',letterhead:''});
  const save = () => { if (!active.name.trim()) return; saveBrand(active); setBrands(listBrands()); };
  const apply = () => { const doc = structuredClone(useEditorStore.getState().doc); const page = doc.pages.find(p=>p.id===doc.activePageId)!; page.background = '#ffffff'; page.objects.push({id:`brand-${Date.now()}`,type:'text',name:`${active.name} Brand`,x:40,y:25,width:page.width-80,height:30,rotation:0,opacity:1,visible:true,locked:false,fill:active.colors[0],stroke:'#000000',strokeWidth:0,text:active.name,fontFamily:`'${active.fonts[0]}'`,fontSize:20,fontWeight:700,textAlign:'center',direction:'rtl',shadow:null}); useEditorStore.getState().setDoc(doc); };
  return <div className="p-4 md:p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-5">{t('brand')}</h1><div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
    <div className="border rounded p-4"><h2 className="font-bold mb-3">{t('brandName')}</h2><input className="input w-full mb-3" value={active.name} onChange={e=>setActive({...active,name:e.target.value})} placeholder={t('brandName')}/>
      <label className="block mb-2">Contact<input className="input w-full" value={active.contact} onChange={e=>setActive({...active,contact:e.target.value})}/></label>
      <label className="block mb-2">Fonts (comma separated)<input className="input w-full" value={active.fonts.join(',')} onChange={e=>setActive({...active,fonts:e.target.value.split(',').map(x=>x.trim())})}/></label>
      <div className="mb-3"><div className="mb-1">{t('fill')}</div>{active.colors.map((c,i)=><input key={i} type="color" value={c} onChange={e=>setActive({...active,colors:active.colors.map((v,j)=>j===i?e.target.value:v)})}/>)}</div>
      <div className="flex gap-2"><button className="btn-primary" onClick={save}>{t('save')}</button><button className="btn" onClick={apply}>{t('applyBrand')}</button></div>
      <div className="mt-3 text-xs text-neutral-500">Palette samples: {Object.keys(BRAND_PALETTES).join(' · ')}</div>
    </div><div><h2 className="font-bold mb-3">Profiles</h2>{brands.map(b=><div key={b.id} className="border rounded p-3 mb-2 flex items-center"><button className="flex-1 text-start" onClick={()=>setActive(b)}><b>{b.name}</b><div className="flex gap-1 mt-1">{b.colors.map(c=><span key={c} className="w-5 h-5 rounded" style={{background:c}}/>)}</div></button><button className="btn" onClick={()=>{deleteBrand(b.id);setBrands(listBrands())}}>Delete</button></div>)}{!brands.length&&<p className="text-neutral-500">{t('noResults')}</p>}</div>
  </div></div>;
}
