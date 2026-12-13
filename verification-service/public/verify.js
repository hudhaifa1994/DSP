const translations = {
  en: { eyebrow: 'DSP · CREDENTIAL CHECK', title: 'Certificate verification', checking: 'Checking signed record…', intro: 'The signature is checked against the key served by this registry. Issuer identity must be authenticated independently.', number: 'Certificate number', beneficiary: 'Recipient', organization: 'Organization', issued: 'Issue date', issuer: 'Issuer', signature: 'Signature key fingerprint', trustNote: 'For high-trust use, compare the fingerprint with one published independently by the issuing organization. This page alone is not proof of identity.', footer: 'Design Studio Pro · signed certificate registry', valid: 'Signature valid · issuer identity not independently verified', revoked: 'Revoked · signature valid', invalid: 'Signature could not be verified', notFound: 'Certificate record not found', error: 'Verification service is unavailable', unsupported: 'This browser cannot verify Ed25519 signatures.' },
  ar: { eyebrow: 'DSP · التحقق من الشهادة', title: 'التحقق من الشهادة', checking: 'جارٍ فحص السجل الموقّع…', intro: 'يُفحص التوقيع باستخدام المفتاح الذي تنشره هذه الخدمة. يجب التحقق من هوية الجهة عبر قناة مستقلة.', number: 'رقم الشهادة', beneficiary: 'المستفيد', organization: 'الجهة', issued: 'تاريخ الإصدار', issuer: 'الجهة المصدرة', signature: 'بصمة مفتاح التوقيع', trustNote: 'للاستخدام عالي الثقة، قارن البصمة ببصمة نشرتها الجهة عبر قناة مستقلة. هذه الصفحة وحدها لا تثبت الهوية.', footer: 'Design Studio Pro · سجل شهادات موقّع', valid: 'التوقيع صحيح · لم يتم التحقق من هوية الجهة بشكل مستقل', revoked: 'ملغاة · التوقيع صحيح', invalid: 'تعذر التحقق من التوقيع', notFound: 'سجل الشهادة غير موجود', error: 'خدمة التحقق غير متاحة', unsupported: 'هذا المتصفح لا يدعم التحقق من توقيعات Ed25519.' },
};

const language = navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
const text = translations[language];
document.documentElement.lang = language;
document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = text[element.dataset.i18n] || element.textContent;

const stateNode = document.querySelector('#state');
const stateLabel = document.querySelector('#state-label');
const details = document.querySelector('#details');
const setState = (state, label) => { stateNode.className = `state ${state}`; stateLabel.textContent = label; };
const showError = (state, label) => { setState(state, label); details.hidden = true; };
const bytesFromBase64 = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));
const bytesFromPem = value => bytesFromBase64(value.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/gu, ''));
const toHex = bytes => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');

function canonicalPayload(payload) {
  const value = {
    schema: payload.schema,
    issuerId: payload.issuerId,
    id: payload.id,
    number: payload.number,
    beneficiary: payload.beneficiary,
    organization: payload.organization,
    issueDate: payload.issueDate,
    status: payload.status,
    createdAt: payload.createdAt,
    updatedAt: payload.updatedAt,
  };
  if (payload.revokedAt) value.revokedAt = payload.revokedAt;
  return value;
}

async function main() {
  const match = /^\/verify\/([A-Za-z0-9-]{1,80})\/?$/u.exec(location.pathname);
  if (!match) { showError('error', text.notFound); return; }
  try {
    const id = encodeURIComponent(match[1]);
    const [issuerResponse, recordResponse] = await Promise.all([
      fetch('/api/v1/issuer', { cache: 'no-store' }),
      fetch(`/api/v1/verify/${id}`, { cache: 'no-store' }),
    ]);
    if (recordResponse.status === 404) { showError('invalid', text.notFound); return; }
    if (!issuerResponse.ok || !recordResponse.ok) throw new Error('Request failed');
    const [issuer, result] = await Promise.all([issuerResponse.json(), recordResponse.json()]);
    if (result.issuerId !== issuer.issuerId || result.keyId !== issuer.keyId) throw new Error('Issuer mismatch');
    const keyBytes = bytesFromPem(issuer.publicKey);
    const fingerprint = toHex(await crypto.subtle.digest('SHA-256', keyBytes));
    if (fingerprint !== issuer.keyId) throw new Error('Key fingerprint mismatch');
    const key = await crypto.subtle.importKey('spki', keyBytes, { name: 'Ed25519' }, false, ['verify']);
    const envelope = result.certificate;
    if (envelope.payload.issuerId !== issuer.issuerId || !['valid', 'revoked'].includes(envelope.payload.status)) throw new Error('Certificate fields are invalid');
    const valid = await crypto.subtle.verify(
      { name: 'Ed25519' }, key, bytesFromBase64(envelope.signature),
      new TextEncoder().encode(JSON.stringify(canonicalPayload(envelope.payload))),
    );
    if (!valid) { showError('invalid', text.invalid); return; }

    const payload = envelope.payload;
    document.querySelector('#number').textContent = payload.number;
    document.querySelector('#beneficiary').textContent = payload.beneficiary;
    document.querySelector('#organization').textContent = payload.organization;
    document.querySelector('#issued').textContent = payload.issueDate;
    document.querySelector('#issuer').textContent = issuer.issuerId;
    document.querySelector('#fingerprint').textContent = issuer.keyId.match(/.{1,4}/gu).join(' ');
    details.hidden = false;
    setState(payload.status === 'revoked' ? 'revoked' : 'valid', text[payload.status === 'revoked' ? 'revoked' : 'valid']);
  } catch (error) {
    const unsupported = error instanceof DOMException && (error.name === 'NotSupportedError' || error.name === 'OperationError');
    showError('error', unsupported ? text.unsupported : text.error);
  }
}

void main();
