import { beforeEach,describe,it,expect } from 'vitest';
import { issueCertificate, verifyCertificate, revokeCertificate, generateCertificateNumber } from '../../src/services/certificates';
beforeEach(()=>localStorage.clear());
describe('local certificate verification',()=>{
 it('creates and verifies a local certificate record by its QR payload',()=>{const certificate=issueCertificate({number:generateCertificateNumber(),beneficiary:'أمل',organization:'Design Studio',issueDate:'2026-12-11',status:'valid'});expect(verifyCertificate(certificate.number)?.beneficiary).toBe('أمل');expect(verifyCertificate(certificate.qrPayload)?.id).toBe(certificate.id)});
 it('marks a revoked certificate invalid while retaining its audit record',()=>{const c=issueCertificate({number:'DSP-2026-00001',beneficiary:'Test',organization:'Org',issueDate:'2026-12-11',status:'valid'});revokeCertificate(c.number);expect(verifyCertificate(c.number)?.status).toBe('revoked')});
 it('does not report an unknown certificate as valid',()=>expect(verifyCertificate('DSP-missing')).toBeNull());
});
