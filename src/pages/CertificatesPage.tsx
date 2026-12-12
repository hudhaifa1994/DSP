import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { useTranslation } from 'react-i18next';
import { issueCertificate, listCertificates, verifyCertificate, generateCertificateNumber, revokeCertificate, type CertificateRecord } from '../services/certificates';

export default function CertificatesPage() {
  const { t } = useTranslation();
  const [number,setNumber]=useState('');const [result,setResult]=useState<CertificateRecord|null>(null);
  const [beneficiary,setBeneficiary]=useState('');const [org,setOrg]=useState('');const [,refresh]=useState(0);
  const [scanOpen,setScanOpen]=useState(false);const [scanError,setScanError]=useState('');const [scanning,setScanning]=useState(false);
  const videoRef=useRef<HTMLVideoElement>(null);const controlsRef=useRef<IScannerControls|null>(null);const scanActiveRef=useRef(false);
  const stopScan=()=>{scanActiveRef.current=false;controlsRef.current?.stop();controlsRef.current=null;setScanning(false)};
  useEffect(()=>()=>{scanActiveRef.current=false;controlsRef.current?.stop();controlsRef.current=null},[]);
  const startScan=async()=>{
    setScanError('');setScanning(true);scanActiveRef.current=true;
    try{
      if(!videoRef.current)throw new Error('Camera preview is not ready');
      const reader=new BrowserMultiFormatReader();
      const controls=await reader.decodeFromVideoDevice(undefined,videoRef.current,(decoded)=>{
        if(!decoded||!scanActiveRef.current)return;
        const value=decoded.getText();setNumber(value);setResult(verifyCertificate(value));stopScan();setScanOpen(false);
      });
      if(scanActiveRef.current)controlsRef.current=controls;else controls.stop();
    }catch(error){setScanError(`Could not access camera or decode a QR code: ${String(error)}`);setScanning(false);scanActiveRef.current=false}
  };
  useEffect(()=>{if(scanOpen&&!scanning&&!scanError)void startScan()},[scanOpen]);
  const scanImage=async(file?:File)=>{
    if(!file)return;setScanError('');
    try{if(file.size>15*1024*1024)throw new Error('Image exceeds 15 MB');const url=URL.createObjectURL(file);try{const decoded=await new BrowserMultiFormatReader().decodeFromImageUrl(url);const value=decoded.getText();setNumber(value);setResult(verifyCertificate(value));}finally{URL.revokeObjectURL(url)}}catch(error){setScanError(`Could not read a QR code from this image: ${String(error)}`)}
  };
  const verify=()=>setResult(verifyCertificate(number));
  const issue=async()=>{
    if(!beneficiary.trim())return alert('Enter a beneficiary name');
    const cert=issueCertificate({number:generateCertificateNumber(),beneficiary:beneficiary.trim(),organization:org.trim(),issueDate:new Date().toISOString().slice(0,10),status:'valid'});
    const qr=await QRCode.toDataURL(cert.qrPayload);const a=document.createElement('a');a.href=qr;a.download=`${cert.number}-QR.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    setBeneficiary('');setResult(cert);refresh(x=>x+1);
  };
  const records=listCertificates();
  return <div className="p-4 md:p-8 max-w-5xl mx-auto"><h1 className="text-2xl font-bold mb-5">{t('certificates')}</h1>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      <section className="border rounded p-4"><h2 className="font-bold mb-3">Issue verification record</h2>
        <label className="block mb-2">{t('beneficiary')}<input className="input w-full" value={beneficiary} onChange={e=>setBeneficiary(e.target.value)}/></label>
        <label className="block mb-2">{t('organization')}<input className="input w-full" value={org} onChange={e=>setOrg(e.target.value)}/></label>
        <button className="btn-primary" onClick={()=>void issue()}>{t('generate')} + QR</button>
        {result&&<p className="mt-3 text-sm">Created local verification record: <b>{result.number}</b>. QR saved to downloads.</p>}
      </section>
      <section className="border rounded p-4"><h2 className="font-bold mb-3">{t('verifyCertificate')}</h2>
        <div className="flex gap-2"><input className="input flex-1" placeholder={t('enterNumber')} value={number} onChange={e=>setNumber(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')verify()}}/><button className="btn-primary" onClick={verify}>{t('verify')}</button></div>
        <div className="flex gap-2 mt-2"><button className="btn" onClick={()=>{setScanError('');setScanOpen(true)}}>Scan with camera</button><label className="btn cursor-pointer">Read QR image<input className="hidden" type="file" accept="image/*" onChange={e=>void scanImage(e.target.files?.[0])}/></label></div>
        {result&&<div className={`mt-3 p-3 rounded ${result.status==='valid'?'bg-green-100 text-green-800':'bg-red-100 text-red-800'}`}><b>{result.status==='valid'?t('valid'):t('invalid')}</b> · {result.number} · {result.beneficiary} · {result.organization} · {result.issueDate}</div>}
        {!result&&number&&<div className="mt-3 text-neutral-500">{t('notFound')}</div>}
        <p className="text-xs text-neutral-500 mt-3">Verification is local to this installation. QR records are not public web verification links.</p>
      </section>
    </div>
    <h2 className="font-bold mt-7 mb-2">Local records</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-start">{t('certificateNumber')}</th><th>{t('beneficiary')}</th><th>{t('organization')}</th><th>{t('status')}</th><th></th></tr></thead><tbody>{records.map(c=><tr key={c.id} className="border-t"><td className="py-2">{c.number}</td><td>{c.beneficiary}</td><td>{c.organization}</td><td>{c.status}</td><td>{c.status==='valid'&&<button className="btn" onClick={()=>{revokeCertificate(c.number);refresh(x=>x+1)}}>Revoke</button>}</td></tr>)}</tbody></table></div>
    {scanOpen&&<div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4"><section className="bg-white dark:bg-neutral-900 rounded-xl p-5 max-w-xl w-full">
      <h2 className="font-bold text-lg">Scan certificate QR</h2><p className="text-xs text-neutral-500 mb-3">Allow camera access to scan. The QR is checked against local verification records.</p>
      <video ref={videoRef} className="w-full max-h-[55vh] bg-black rounded" muted playsInline/>
      {scanError&&<p role="alert" className="text-sm text-red-600 mt-2 break-all">{scanError}</p>}
      <div className="flex justify-end gap-2 mt-4"><button className="btn" onClick={()=>{stopScan();setScanOpen(false)}}>{t('close')}</button>{!scanning&&<button className="btn-primary" onClick={()=>void startScan()}>Try camera again</button>}</div>
    </section></div>}
  </div>;
}
