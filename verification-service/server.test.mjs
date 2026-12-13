import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createPublicKey } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createVerificationServer, verifyCertificateEnvelope } from './server.mjs';

const ADMIN_TOKEN = 'test-only-long-token-never-use-in-production-123456';

async function withServer(run, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'dsp-verification-'));
  const { privateKey, publicKey } = generateKeyPairSync('ed25519', {
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  const app = createVerificationServer({
    issuerId: 'issuer-test', adminToken: ADMIN_TOKEN, privateKey, publicKey,
    dataPath: join(dir, 'certificates.json'), publicUrl: 'https://verify.example.test', allowedOrigins: ['https://studio.example.test'], trustProxy: options.trustProxy === true,
  });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  try { await run(`http://127.0.0.1:${address.port}`, publicKey); }
  finally {
    await new Promise(resolve => app.server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
}

async function issue(base, fields = {}, token = ADMIN_TOKEN) {
  return fetch(`${base}/api/v1/certificates`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ number: 'DSP-2026-00001', beneficiary: 'Amina Noor', organization: 'Test Institute', issueDate: '2026-04-20', ...fields }),
  });
}

test('refuses an issuer configuration whose public key does not match its signer', () => {
  const first = generateKeyPairSync('ed25519', { privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const second = generateKeyPairSync('ed25519', { privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  assert.throws(() => createVerificationServer({ issuerId: 'test', adminToken: ADMIN_TOKEN, privateKey: first.privateKey, publicKey: second.publicKey }), /do not match/u);
});

test('serves a hardened public verification page and external assets', async () => {
  await withServer(async base => {
    const page = await fetch(`${base}/verify/test-id`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /script-src 'self'/u);
    assert.match(await page.text(), /Certificate verification/u);
    assert.equal((await fetch(`${base}/assets/verify.js`)).headers.get('content-type'), 'text/javascript; charset=utf-8');
    assert.equal((await fetch(`${base}/assets/verify.css`)).headers.get('content-type'), 'text/css; charset=utf-8');
    assert.equal((await fetch(`${base}/verify/%3Cscript%3E`)).status, 404);
  });
});

test('trusted proxy rate limiting uses the final appended address, not client-spoofed prefixes', async () => {
  await withServer(async base => {
    let lastStatus = 0;
    for (let index = 1; index <= 121; index += 1) {
      const response = await fetch(`${base}/healthz`, { headers: { 'x-forwarded-for': `198.51.100.${index}, 127.0.0.1` } });
      lastStatus = response.status;
    }
    assert.equal(lastStatus, 429);
  }, { trustProxy: true });
});

test('public health and issuer metadata expose only the public key and its fingerprint', async () => {
  await withServer(async (base, publicKey) => {
    const health = await fetch(`${base}/healthz`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
    const response = await fetch(`${base}/api/v1/issuer`, { headers: { origin: 'https://studio.example.test' } });
    const issuer = await response.json();
    assert.equal(response.status, 200);
    assert.equal(issuer.algorithm, 'Ed25519');
    assert.equal(issuer.issuerId, 'issuer-test');
    assert.match(issuer.keyId, /^[a-f0-9]{64}$/u);
    assert.equal(issuer.publicKey, publicKey);
    assert.equal('privateKey' in issuer, false);
    assert.equal('adminToken' in issuer, false);
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://studio.example.test');
  });
});

test('issuance is authenticated, unique, signed and publicly verifiable', async () => {
  await withServer(async (base, publicKey) => {
    assert.equal((await issue(base, {}, 'wrong-token')).status, 401);
    const response = await issue(base);
    assert.equal(response.status, 201);
    const { certificate, verificationUrl } = await response.json();
    assert.equal(verificationUrl, `https://verify.example.test/verify/${certificate.payload.id}`);
    assert.equal(certificate.payload.status, 'valid');
    assert.equal(verifyCertificateEnvelope(certificate, createPublicKey(publicKey)), true);
    assert.equal((await issue(base)).status, 409);
    const lookup = await fetch(`${base}/api/v1/verify/${certificate.payload.id}`);
    assert.equal(lookup.status, 200);
    const publicResult = await lookup.json();
    assert.equal(verifyCertificateEnvelope(publicResult.certificate, createPublicKey(publicKey)), true);
    assert.equal((await fetch(`${base}/api/v1/verify/missing-id`)).status, 404);
  });
});

test('serializes concurrent issuance so duplicate numbers cannot race', async () => {
  await withServer(async base => {
    const responses = await Promise.all([issue(base), issue(base)]);
    assert.deepEqual(responses.map(response => response.status).sort(), [201, 409]);
  });
});

test('revocation changes the signed public state and tampering fails verification', async () => {
  await withServer(async (base, publicKey) => {
    const created = await (await issue(base)).json();
    const id = created.certificate.payload.id;
    const revoked = await fetch(`${base}/api/v1/certificates/${id}/revoke`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_TOKEN}` }, body: JSON.stringify({ reason: 'Administrative correction' }),
    });
    const envelope = (await revoked.json()).certificate;
    assert.equal(revoked.status, 200);
    assert.equal(envelope.payload.status, 'revoked');
    assert.ok(envelope.payload.revokedAt);
    assert.equal(verifyCertificateEnvelope(envelope, createPublicKey(publicKey)), true);
    assert.equal(verifyCertificateEnvelope({ ...envelope, payload: { ...envelope.payload, beneficiary: 'Tampered' } }, createPublicKey(publicKey)), false);
    assert.equal((await (await fetch(`${base}/api/v1/verify/${id}`)).json()).certificate.payload.status, 'revoked');
  });
});

test('rejects untrusted web origins and malformed issuance fields', async () => {
  await withServer(async base => {
    const blocked = await fetch(`${base}/api/v1/issuer`, { headers: { origin: 'https://attacker.example' } });
    assert.equal(blocked.status, 403);
    const badDate = await issue(base, { issueDate: '2026-02-30' });
    assert.equal(badDate.status, 400);
    const badContentType = await fetch(`${base}/api/v1/certificates`, { method: 'POST', headers: { authorization: `Bearer ${ADMIN_TOKEN}` }, body: '{}' });
    assert.equal(badContentType.status, 415);
  });
});
