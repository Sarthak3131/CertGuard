# CertGuard - Domain and SSL Lifecycle Manager

## Setup

From the repository root in PowerShell:

```powershell
node --version  # Node.js 20.19.0 or newer
Copy-Item .env.example .env
npm install
```

Set `MONGO_URI` in the root `.env` to your MongoDB Atlas URI and keep `.env`
private. The server validates it only when opening a database connection;
`MONGO_CONNECT_TIMEOUT_MS` defaults to 10 seconds. `GET /api/health` remains
available when MongoDB is disconnected, while `GET /api/ready` returns 503
until the database is connected. Domain routes return 503 while disconnected.

For Atlas SRV lookup failures on Windows, optionally set
`DNS_SERVERS=8.8.8.8,1.1.1.1` in `.env`. The configured IP addresses are
applied immediately before Mongoose connects; when unset, Node's default DNS
servers are unchanged.

Domain endpoints support CRUD at `/api/domains` and `/api/domains/:id`; list
filters include `q`, `environment`, `autoRenewal`, `expiryStatus`,
`expiryAfter`, and `expiryBefore`, with `sort`, `order`, `page`, and `limit`.
Expiry classifications use exact elapsed time: Critical (≤7 days), Warning
(>7–15), Expiring Soon (>15–30), Healthy (>30), and Expired at or before now.
Tests use model mocks and never connect to or modify Atlas.

The React workspace includes the overview, domain and certificate inventory,
live SSL inspector, drift ledger, alerts and expiry runway. Run client utility
tests with `npm run test -w client`; development API calls use the Vite `/api`
proxy.

`POST /api/ssl/inspect` accepts `{ "hostname": "example.com", "port": 443 }`
(`port` may be omitted). It inspects only public hostnames on port 443, pins a
validated public DNS address for TLS, and reports certificate details even
when the certificate is expired, untrusted, or does not match the hostname.

Certificate management is available at `GET/POST /api/certificates` and
`GET/DELETE /api/certificates/:id`; `POST /api/certificates/:id/scan` refreshes
certificate metadata. Registration and rescans use the existing public-host
TLS inspection service; only successful observations update stored certificate
data. List filters include `q`, `domainId`, `trustStatus`, `expiryStatus`,
`expiryAfter`, and `expiryBefore`, with `sort`, `order`, `page`, and `limit`.
Certificate detail includes the latest 100 scan-history entries. Deletion
returns 409 while scan or renewal history references the certificate.

Drift compares successive successful snapshots with SANs normalized as sorted,
deduplicated hostnames. Same-issuer renewals with an extended expiry and no SAN
loss are informational; issuer changes and removed SANs are warnings;
untrusted observations are critical. `GET /api/alerts` dynamically lists domain
and certificate expiry, trust failures, and current certificate drift alerts.

## Renewal history

`POST /api/domains/:id/renewals` records a domain renewal explicitly confirmed
by your team. Send `newExpiryDate` as an ISO-8601 timestamp with timezone and
optional `notes`. The date must be in the future and later than the current
expiry. The endpoint updates the domain and creates a `manual-confirmation`
history row in one MongoDB transaction when transactions are supported. On a
standalone MongoDB deployment it uses an expiry compare-and-set and compensates
if writing the history fails. These compensating writes are not atomic and
cannot protect against a process or machine failure between writes; use a
transaction-capable replica set (including Atlas) for atomic guarantees.
Editing `expiryDate` with `PATCH /api/domains/:id` is a manual correction and
does not create a renewal record.

Successful certificate rescans create a `certificate-observation` renewal
entry only when the fingerprint changes, validity is extended, and the new
certificate is trusted. A fingerprint change alone is not a renewal; failed
scans never replace the last successful observation. Rescans for one
certificate are serialized within each server process. This in-memory lock is
not shared across multiple server instances, so multi-instance deployments
need distributed coordination for strict scan ordering. Scan history,
certificate metadata, and renewal history are persisted in one transaction
when the MongoDB deployment supports transactions. On a standalone deployment
the service attempts compensating writes after a persistence failure, but those
writes are not atomic and cannot recover from process or machine failure; use a
transaction-capable replica set (including Atlas) for consistent persistence.
Drift classification continues to be reported separately.

`GET /api/renewals` returns newest-first paginated history. Query parameters:
`resourceType=all|domain|certificate`, optional 24-character `resourceId`,
`page`, and `limit`. Each row includes the previous/new expiry, source, resource
reference, notes, and timestamp.

## CI/CD deployment gate

Set `GATE_API_KEY` in the server environment (at least 32 random characters)
to enable `POST /api/gate/check`. Keep it server-side; never use a `VITE_`
variable, commit the key, put it in a URL, or log request headers. The API
requires the `X-API-Key` header and authenticates before DNS or TLS inspection.
An unset or too-short key disables the endpoint (503); invalid keys return
401. Rate limits apply.

Request example:

```json
{
  "hostname": "api.example.com",
  "minValidityDays": 15
}
```

`minValidityDays` defaults to 15 and accepts integer values from 1 to 365.
PASS returns HTTP 200. Policy FAIL returns HTTP 422 with machine-readable
`reasonCodes`; DNS/TLS failures return 502 or 504. The gate requires a trusted
chain, hostname match, a certificate currently inside its exact validity
window, complete issuer/serial/fingerprint/validity/SAN metadata, and the exact
minimum remaining duration. A threshold-edge certificate passes when its
expiration timestamp is exactly the required duration after `checkedAt`.
Codes include `UNTRUSTED_CERTIFICATE`, `HOSTNAME_MISMATCH`,
`CERTIFICATE_EXPIRED`, `CERTIFICATE_NOT_YET_VALID`,
`INSUFFICIENT_VALIDITY`, `DNS_RESOLUTION_FAILED`, `DNS_TIMEOUT`, and
`TLS_TIMEOUT`. The SSL Inspector remains able to inspect untrusted certificates;
that inspection does not make one eligible to pass the gate.

PowerShell example (set these variables in the current shell without saving
the API key in application settings):

```powershell
$headers = @{ 'X-API-Key' = $env:CERTGUARD_GATE_API_KEY }
$body = @{ hostname = 'api.example.com'; minValidityDays = 15 } | ConvertTo-Json
try {
  $result = Invoke-RestMethod -Uri "$env:CERTGUARD_API_URL/api/gate/check" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
  if ($result.result -ne 'PASS') { exit 1 }
} catch {
  Write-Error 'CertGuard deployment gate failed.'
  exit 1
}
```

For a one-line Windows curl check, set `CERTGUARD_API_URL` and
`CERTGUARD_GATE_API_KEY` in the current PowerShell session and run:

```powershell
curl.exe --fail-with-body --silent --show-error "$env:CERTGUARD_API_URL/api/gate/check" -H "X-API-Key: $env:CERTGUARD_GATE_API_KEY" -H "Content-Type: application/json" -d '{"hostname":"api.example.com","minValidityDays":15}'
```

GitHub Actions example using repository secrets; curl exits unsuccessfully on
the gate's non-2xx FAIL response, so the step and job fail:

```yaml
- name: CertGuard deployment gate
  env:
    CERTGUARD_API_URL: ${{ secrets.CERTGUARD_API_URL }}
    CERTGUARD_GATE_API_KEY: ${{ secrets.CERTGUARD_GATE_API_KEY }}
  shell: bash
  run: curl --fail-with-body --silent --show-error "${CERTGUARD_API_URL%/}/api/gate/check" -H "X-API-Key: ${CERTGUARD_GATE_API_KEY}" -H "Content-Type: application/json" -d '{"hostname":"api.example.com","minValidityDays":15}'
```

The pipeline—not CertGuard—enforces deployment blocking by treating any
non-2xx response as a failed check. A remote CI runner cannot access a
developer's `localhost`; provide a reachable, HTTPS-protected CertGuard API
endpoint and restrict network access appropriately. The gate is a point-in-time
check, not continuous monitoring, and it does not deploy or renew resources.

Run `npm test`, `npm run build`, and `npm audit` to validate the project.
