import { generateKeyPairSync } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const outputDir = resolve(process.argv[2] || './issuer-keys');
await mkdir(outputDir, { recursive: true, mode: 0o700 });
const { privateKey, publicKey } = generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
await writeFile(resolve(outputDir, 'issuer-private.pem'), privateKey, { mode: 0o600, flag: 'wx' });
await writeFile(resolve(outputDir, 'issuer-public.pem'), publicKey, { mode: 0o644, flag: 'wx' });
console.log(`Created a new Ed25519 issuer key pair in ${outputDir}. Keep issuer-private.pem secret and backed up securely.`);
