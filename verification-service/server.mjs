import { createServer } from 'node:http';
import { createHash, createPrivateKey, createPublicKey, randomUUID, sign, timingSafeEqual, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BODY_BYTES = 16 * 1024;
const MAX_CERTIFICATES = 1_000_000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 120;

function cleanText(value, label, maxLength, { optional = false } = {}) {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string') throw Object.assign(new Error(`${label} must be a string`), { status: 400 });
  const text = value.trim();
  if (!text && !optional) throw Object.assign(new Error(`${label} is required`), { status: 400 });
  if (text.length > maxLength) throw Object.assign(new Error(`${label} exceeds ${maxLength} characters`), { status: 400 });
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(text)) throw Object.assign(new Error(`${label} contains control characters`), { status: 400 });
  return text;
}

function validDate(value) {
  if (value === undefined || value === '') return new Date().toISOString().slice(0, 10);
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) throw Object.assign(new Error('issueDate must use YYYY-MM-DD'), { status: 400 });
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw Object.assign(new Error('issueDate is invalid'), { status: 400 });
  return value;
}

function stablePayload(input) {
  const payload = {
    schema: 'dsp-certificate-v1',
    issuerId: input.issuerId,
    id: input.id,
    number: input.number,
    beneficiary: input.beneficiary,
    organization: input.organization,
    issueDate: input.issueDate,
    status: input.status,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  };
  if (input.revokedAt) payload.revokedAt = input.revokedAt;
  return payload;
}

function envelopeFor(payload, privateKey) {
  const canonical = Buffer.from(JSON.stringify(payload), 'utf8');
  return { payload, signature: sign(null, canonical, privateKey).toString('base64') };
}

export function verifyCertificateEnvelope(envelope, publicKey) {
  try {
    if (!envelope || typeof envelope.signature !== 'string' || !envelope.payload || envelope.payload.schema !== 'dsp-certificate-v1') return false;
    const payload = stablePayload(envelope.payload);
    return verify(null, Buffer.from(JSON.stringify(payload), 'utf8'), publicKey, Buffer.from(envelope.signature, 'base64'));
  } catch {
    return false;
  }
}

async function readBody(request) {
  const contentType = request.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('application/json')) throw Object.assign(new Error('Content-Type must be application/json'), { status: 415 });
  const declared = Number(request.headers['content-length'] || 0);
  if (declared > MAX_BODY_BYTES) throw Object.assign(new Error('Request body is too large'), { status: 413 });
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw Object.assign(new Error('Request body is too large'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Request body must be valid JSON'), { status: 400 }); }
}

function bearerMatches(request, expected) {
  const header = request.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/iu.exec(header);
  if (!match) return false;
  const supplied = Buffer.from(match[1], 'utf8');
  const wanted = Buffer.from(expected, 'utf8');
  return supplied.length === wanted.length && timingSafeEqual(supplied, wanted);
}

function send(response, status, body, origin) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    'referrer-policy': 'no-referrer',
    ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
  });
  response.end(JSON.stringify(body));
}

function sendStatic(response, status, body, contentType) {
  response.writeHead(status, {
    'content-type': contentType,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'referrer-policy': 'no-referrer',
  });
  response.end(body);
}

export function createVerificationServer(config) {
  const issuerId = cleanText(config.issuerId, 'issuerId', 100);
  if (typeof config.adminToken !== 'string' || config.adminToken.length < 32) throw new Error('CERTIFICATE_API_TOKEN must be at least 32 characters');
  if (typeof config.privateKey !== 'string' || !config.privateKey.includes('PRIVATE KEY')) throw new Error('A PKCS#8 Ed25519 private key is required');
  const privateKey = createPrivateKey(config.privateKey);
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('The issuer signing key must use Ed25519');
  const derivedPublicKey = createPublicKey(privateKey);
  const publicKey = config.publicKey ? createPublicKey(config.publicKey) : derivedPublicKey;
  if (publicKey.asymmetricKeyType !== 'ed25519') throw new Error('The issuer public key must use Ed25519');
  const derivedDer = derivedPublicKey.export({ type: 'spki', format: 'der' });
  const configuredDer = publicKey.export({ type: 'spki', format: 'der' });
  if (derivedDer.length !== configuredDer.length || !timingSafeEqual(derivedDer, configuredDer)) throw new Error('The configured signing and verification keys do not match');
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const keyId = createHash('sha256').update(publicKey.export({ type: 'spki', format: 'der' })).digest('hex');
  const publicUrl = (config.publicUrl || '').replace(/\/+$/u, '');
  if (publicUrl) {
    let parsedPublicUrl;
    try { parsedPublicUrl = new URL(publicUrl); } catch { throw new Error('publicUrl must be an HTTP(S) origin'); }
    if (!['http:', 'https:'].includes(parsedPublicUrl.protocol) || parsedPublicUrl.pathname !== '/' || parsedPublicUrl.search || parsedPublicUrl.hash || parsedPublicUrl.username || parsedPublicUrl.password) throw new Error('publicUrl must be an HTTP(S) origin without path or credentials');
  }
  const dataPath = resolve(config.dataPath || './verification-service/data/certificates.json');
  const allowedOrigins = new Set(config.allowedOrigins || []);
  const trustProxy = config.trustProxy === true;
  const rates = new Map();
  let writeQueue = Promise.resolve();

  const readRecords = async () => {
    try {
      const raw = JSON.parse(await readFile(dataPath, 'utf8'));
      if (!Array.isArray(raw) || raw.length > MAX_CERTIFICATES) throw new Error('Certificate store is invalid or exceeds capacity');
      return raw;
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  };
  const updateRecords = operation => {
    const run = writeQueue.then(async () => {
      const records = await readRecords();
      const result = operation(records);
      await mkdir(dirname(dataPath), { recursive: true, mode: 0o700 });
      const temporary = `${dataPath}.${process.pid}.${randomUUID()}.tmp`;
      await writeFile(temporary, JSON.stringify(records), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
      await rename(temporary, dataPath);
      return result;
    });
    writeQueue = run.catch(() => {});
    return run;
  };

  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    if (origin && !allowedOrigins.has(origin)) {
      send(response, 403, { error: 'Origin is not allowed' });
      return;
    }
    const corsOrigin = origin && allowedOrigins.has(origin) ? origin : undefined;
    if (request.method === 'OPTIONS') {
      response.writeHead(204, {
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type, Authorization',
        'access-control-max-age': '600',
        ...(corsOrigin ? { 'access-control-allow-origin': corsOrigin, vary: 'Origin' } : {}),
      });
      response.end();
      return;
    }

    const forwardedFor = request.headers['x-forwarded-for'];
    const address = trustProxy && typeof forwardedFor === 'string' && forwardedFor.trim()
      ? forwardedFor.split(',').at(-1).trim() : (request.socket.remoteAddress || 'unknown');
    const now = Date.now();
    let rate = rates.get(address);
    if (!rate && rates.size >= 10_000) {
      for (const [key, value] of rates) if (now - value.start >= RATE_WINDOW_MS) rates.delete(key);
      if (rates.size >= 20_000) { send(response, 503, { error: 'Service is temporarily busy' }, corsOrigin); return; }
    }
    if (rate && now - rate.start < RATE_WINDOW_MS && rate.count >= RATE_LIMIT) {
      send(response, 429, { error: 'Rate limit exceeded' }, corsOrigin);
      return;
    }
    rates.set(address, !rate || now - rate.start >= RATE_WINDOW_MS ? { start: now, count: 1 } : { ...rate, count: rate.count + 1 });

    try {
      const url = new URL(request.url || '/', 'http://localhost');
      if (request.method === 'GET' && /^\/verify\/[A-Za-z0-9-]{1,80}\/?$/u.test(url.pathname)) {
        sendStatic(response, 200, await readFile(new URL('./public/verify.html', import.meta.url)), 'text/html; charset=utf-8');
        return;
      }
      if (request.method === 'GET' && url.pathname === '/assets/verify.js') {
        sendStatic(response, 200, await readFile(new URL('./public/verify.js', import.meta.url)), 'text/javascript; charset=utf-8');
        return;
      }
      if (request.method === 'GET' && url.pathname === '/assets/verify.css') {
        sendStatic(response, 200, await readFile(new URL('./public/verify.css', import.meta.url)), 'text/css; charset=utf-8');
        return;
      }
      if (request.method === 'GET' && url.pathname === '/healthz') {
        send(response, 200, { status: 'ok' }, corsOrigin);
        return;
      }
      if (request.method === 'GET' && url.pathname === '/api/v1/issuer') {
        send(response, 200, { issuerId, algorithm: 'Ed25519', keyId, publicKey: publicKeyPem, ...(publicUrl ? { publicUrl } : {}) }, corsOrigin);
        return;
      }
      const match = /^\/api\/v1\/(?:certificates|verify)\/([A-Za-z0-9-]{1,80})$/u.exec(url.pathname);
      if (request.method === 'GET' && match) {
        const records = await readRecords();
        const found = records.find(record => record.payload.id === match[1]);
        send(response, found ? 200 : 404, found ? { issuerId, keyId, certificate: found, ...(publicUrl ? { verificationUrl: `${publicUrl}/verify/${found.payload.id}` } : {}) } : { error: 'Certificate not found' }, corsOrigin);
        return;
      }
      if (request.method === 'POST' && url.pathname === '/api/v1/certificates') {
        if (!bearerMatches(request, config.adminToken)) { send(response, 401, { error: 'Unauthorized' }, corsOrigin); return; }
        const body = await readBody(request);
        const number = cleanText(body.number, 'number', 80);
        if (!/^[\p{L}\p{N}._/-]+$/u.test(number)) throw Object.assign(new Error('number contains unsupported characters'), { status: 400 });
        const payload = stablePayload({
          schema: 'dsp-certificate-v1', issuerId, id: randomUUID(), number,
          beneficiary: cleanText(body.beneficiary, 'beneficiary', 160),
          organization: cleanText(body.organization, 'organization', 160),
          issueDate: validDate(body.issueDate), status: 'valid',
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        const envelope = await updateRecords(records => {
          if (records.length >= MAX_CERTIFICATES) throw Object.assign(new Error('Issuer record limit reached'), { status: 507 });
          if (records.some(record => record.payload.number.toLowerCase() === number.toLowerCase())) throw Object.assign(new Error('Certificate number already exists'), { status: 409 });
          const signed = envelopeFor(payload, privateKey);
          records.push(signed);
          return signed;
        });
        send(response, 201, { issuerId, keyId, certificate: envelope, ...(publicUrl ? { verificationUrl: `${publicUrl}/verify/${envelope.payload.id}` } : {}) }, corsOrigin);
        return;
      }
      const revokeMatch = /^\/api\/v1\/certificates\/([A-Za-z0-9-]{1,80})\/revoke$/u.exec(url.pathname);
      if (request.method === 'POST' && revokeMatch) {
        if (!bearerMatches(request, config.adminToken)) { send(response, 401, { error: 'Unauthorized' }, corsOrigin); return; }
        await readBody(request);
        const revoked = await updateRecords(records => {
          const index = records.findIndex(record => record.payload.id === revokeMatch[1]);
          if (index < 0) throw Object.assign(new Error('Certificate not found'), { status: 404 });
          const prior = records[index].payload;
          if (prior.status === 'revoked') return records[index];
          const revokedAt = new Date().toISOString();
          const payload = stablePayload({ ...prior, status: 'revoked', updatedAt: revokedAt, revokedAt });
          const signed = envelopeFor(payload, privateKey);
          records[index] = signed;
          return signed;
        });
        send(response, 200, { issuerId, keyId, certificate: revoked, ...(publicUrl ? { verificationUrl: `${publicUrl}/verify/${revoked.payload.id}` } : {}) }, corsOrigin);
        return;
      }
      send(response, 404, { error: 'Not found' }, corsOrigin);
    } catch (error) {
      send(response, error.status || 500, { error: error.status ? error.message : 'Internal server error' }, corsOrigin);
    }
  });
  return { server, issuerId, keyId, publicKeyPem };
}

function secretValue(environmentName, fileEnvironmentName) {
  const secretFile = process.env[fileEnvironmentName];
  if (secretFile) return readFileSync(secretFile, 'utf8').trimEnd();
  return process.env[environmentName] || '';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const publicUrl = process.env.CERTIFICATE_PUBLIC_URL || '';
  const privateKey = secretValue('CERTIFICATE_SIGNING_PRIVATE_KEY', 'CERTIFICATE_SIGNING_PRIVATE_KEY_FILE').replaceAll('\\n', '\n');
  const publicKey = secretValue('CERTIFICATE_SIGNING_PUBLIC_KEY', 'CERTIFICATE_SIGNING_PUBLIC_KEY_FILE');
  const config = {
    issuerId: process.env.CERTIFICATE_ISSUER_ID || '',
    adminToken: secretValue('CERTIFICATE_API_TOKEN', 'CERTIFICATE_API_TOKEN_FILE'),
    privateKey,
    publicKey: publicKey ? publicKey.replaceAll('\\n', '\n') : undefined,
    dataPath: process.env.CERTIFICATE_DATA_PATH || './verification-service/data/certificates.json',
    publicUrl: publicUrl || undefined,
    allowedOrigins: (process.env.CERTIFICATE_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean),
    trustProxy: process.env.CERTIFICATE_TRUST_PROXY === '1',
  };
  if (process.env.NODE_ENV === 'production' && !publicUrl.startsWith('https://')) throw new Error('Set CERTIFICATE_PUBLIC_URL to an HTTPS URL in production and terminate TLS at a trusted proxy.');
  const { server } = createVerificationServer(config);
  const port = Number(process.env.PORT || 8787);
  server.listen(port, process.env.HOST || '0.0.0.0', () => console.log(`Certificate verification API listening on ${process.env.HOST || '0.0.0.0'}:${port}`));
}
