# DSP Certificate Verification API (pilot)

A dependency-free Node.js API for centrally issuing, verifying, and revoking certificate records. Signatures use Ed25519. The issuer's private key stays on the server; public responses include the signed certificate, issuer ID, key ID, and public key.

> This is a self-hostable pilot, not a certified identity or production registry. The desktop issuance UI and QR payloads are not connected to this API yet. Do not publish real personal records until privacy, retention, access control, key recovery, and legal requirements are reviewed.

## Endpoints

- `GET /healthz` — liveness check.
- `GET /api/v1/issuer` — issuer ID, Ed25519 public key, and SHA-256 key fingerprint (`keyId`).
- `GET /verify/:id` — bilingual public page; checks the Ed25519 signature against the key served by this registry and displays current valid/revoked status. The page explicitly warns that this alone does not independently authenticate issuer identity.
- `POST /api/v1/certificates` — issue a signed record; requires `Authorization: Bearer <admin token>`. When `CERTIFICATE_PUBLIC_URL` is configured, the response also includes a ready-to-use `verificationUrl` for a QR code.
- `GET /api/v1/certificates/:id` or `GET /api/v1/verify/:id` — public signed record and current status.
- `POST /api/v1/certificates/:id/revoke` — revoke and re-sign a record; requires the admin token.

The record number is unique case-insensitively. A revocation is a new signed state, so clients can detect stale or altered payloads. Responses never expose the signing key or admin token.

## Local setup

Use Node.js 22 or later. Generate an issuer key pair **outside the repository**:

```sh
node scripts/create-issuer-keys.mjs /secure/path/dsp-issuer
```

Back up `issuer-private.pem` securely and restrict access. The public key may be distributed to verifiers. Losing the private key prevents future issuance/revocation using that key; rotation requires an explicit trusted-key migration.

Start the API for local development:

```sh
export CERTIFICATE_ISSUER_ID='your-organization-id'
export CERTIFICATE_API_TOKEN="$(openssl rand -hex 32)"
export CERTIFICATE_SIGNING_PRIVATE_KEY="$(cat /secure/path/dsp-issuer/issuer-private.pem)"
export CERTIFICATE_DATA_PATH="$PWD/verification-service/data/certificates.json"
export CERTIFICATE_PUBLIC_URL='http://localhost:8787'
npm run start:verification
```

It listens on `0.0.0.0:8787` by default. For a browser client on another origin, set `CERTIFICATE_ALLOWED_ORIGINS` to an exact comma-separated allowlist, for example `https://studio.example.org`. Do not use `*`.

Run the service tests with:

```sh
npm run test:verification
```

## Deployment and trust requirements

A single-host Docker Compose deployment is provided in this directory: Caddy terminates HTTPS automatically and proxies to an API container that is not exposed publicly. Before starting it, point the domain's DNS to the host and allow inbound TCP ports 80 and 443 (plus UDP 443 for HTTP/3):

```sh
cd verification-service
cp .env.example .env
# Edit .env: set your real domain and stable issuer ID.
mkdir -m 700 -p secrets
umask 077
openssl rand -hex 32 > secrets/admin-token
node ../scripts/create-issuer-keys.mjs "$PWD/secrets"
# Keep a separately secured backup of issuer-private.pem. Never commit secrets/ or .env.
docker compose --env-file .env -f compose.yaml up -d --build
```

The compose stack persists certificate records and Caddy's TLS state in named volumes, injects the admin token and signing key as Docker secrets, and keeps the API port private to the internal Docker network. Back up `/data` and issuer keys securely, and test restore procedures. This is still a **single-host, single-process pilot**: Docker volumes are not an off-host backup or a highly available database. For availability, scale, or regulated records, migrate to a transactional managed database and platform secret manager before production.

- For another deployment method, put the API behind a trusted HTTPS reverse proxy; set `CERTIFICATE_PUBLIC_URL=https://verify.example.org` and `NODE_ENV=production`. The container itself serves HTTP and does not terminate TLS.
- Store the private key and admin token in the deployment platform's secret manager, never in the frontend, source control, or client `.env` bundle.
- Mount a persistent, access-controlled volume at `/data` when using the included `verification-service/Dockerfile`. The JSON store uses atomic file replacement and serializes writes within one process, but is **single-instance only**; do not run multiple replicas or share the JSON file over a network filesystem. Use a transactional database before scaling or handling production issuance.
- Rate limiting is in-memory and keyed by the socket peer by default. Set `CERTIFICATE_TRUST_PROXY=1` only when the API is unreachable directly and the trusted last proxy in the chain appends its observed client address to `X-Forwarded-For`; the service uses the last address. The included Caddy deployment meets this topology. For any other proxy chain, verify its header behavior first.
- Pin or independently distribute the issuer key fingerprint. The key returned by the same endpoint as the certificate is not, by itself, a trust anchor. The included public page verifies the signature against the registry's current key and displays the fingerprint, but does not pin it; compare that fingerprint with one published independently before treating issuer identity as authenticated. An integrated client must verify against a previously trusted public key and check revocation online.
- The service returns beneficiary and organization fields publicly. Obtain appropriate consent and minimize public data before deployment.

### Issue / verify example

```sh
curl -X POST https://verify.example.org/api/v1/certificates \
  -H "Authorization: Bearer $CERTIFICATE_API_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"number":"DSP-2026-00001","beneficiary":"Amina Noor","organization":"Example Institute","issueDate":"2026-04-20"}'
```

Use the returned `verificationUrl` (when `CERTIFICATE_PUBLIC_URL` is configured) as the QR target; it opens the human-readable `/verify/:id` page. Without that setting, construct the URL using the deployed public origin and returned opaque `payload.id`. Do not use a certificate number as a secret or as proof of authenticity.
