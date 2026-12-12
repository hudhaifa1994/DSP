
import { persistAppData } from './appDataStorage';
export interface CertificateRecord { id: string; number: string; beneficiary: string; organization: string; issueDate: string; status: 'valid' | 'revoked'; qrPayload: string; }
const KEY = 'dsp.certificates';
export function listCertificates(): CertificateRecord[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export function issueCertificate(rec: Omit<CertificateRecord, 'id' | 'qrPayload'>): CertificateRecord {
  const full: CertificateRecord = { ...rec, id: `cert-${Date.now()}`, qrPayload: `DSP-VERIFY:${rec.number}` };
  const list=[...listCertificates(),full];localStorage.setItem(KEY, JSON.stringify(list));void persistAppData(KEY,list).catch(console.error);
  return full;
}
export function verifyCertificate(number: string): CertificateRecord | null {
  const raw=number.trim().replace(/^DSP-VERIFY:/i,'').trim();
  return listCertificates().find(c => c.number.trim().toLowerCase() === raw.toLowerCase()) ?? null;
}
export function revokeCertificate(number: string) {
  const list=listCertificates().map(c => c.number === number ? { ...c, status: 'revoked' as const } : c);localStorage.setItem(KEY,JSON.stringify(list));void persistAppData(KEY,list).catch(console.error);
}
export function generateCertificateNumber(prefix = 'DSP'): string {
  const y = new Date().getFullYear(); const seq = String(listCertificates().length + 1).padStart(5, '0');
  return `${prefix}-${y}-${seq}`;
}
