<p align="center">
  <img src="docs/assets/certguard-mark.svg" width="68" height="68" alt="CertGuard certificate mark">
</p>

<p align="center"><strong>certguard.</strong></p>
Find files matching `docs/screenshots/**/*`

Ran terminal command: if (Test-Path 'docs\screenshots') { Get-ChildItem 'docs\screenshots' -File -Recurse | Select-Object -ExpandProperty FullName } else { 'docs\screenshots does not exist.' }

Search for `## Application showcase|docs/screenshots`

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\overview.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\runway.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\ssl-inspector.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\drift-monitor.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\renewals.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-pass.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-fail.png"
}

All seven existing screenshots are present and visually inspected. I’m replacing only the outdated showcase placeholder with the dashboard preview and a two-column gallery.

Edit 

Ran terminal command: $readme = Get-Content 'README.md' -Raw; $paths = [regex]::Matches($readme, '<img[^>]+src="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }; $missing = @($paths | Where-Object { -not (Test-Path $_ -PathType Leaf) }); if ($missing.Count -gt 0) { throw ('Missing image paths: ' + ($missing -join ', ')) }; "Verified $($paths.Count) relative image paths."; git diff --check

Updated the **Application showcase** in `README.md` with a large Overview preview and a two-column gallery for Runway, SSL Inspector, Drift Monitor, Renewal History, and Gate PASS/FAIL. I visually inspected the screenshots and added descriptive captions and alt text.

All eight README image paths (including the brand mark) exist. `git diff --check` passed. No tests or builds were rerun; no application code was changed.Find files matching `docs/screenshots/**/*`

Ran terminal command: if (Test-Path 'docs\screenshots') { Get-ChildItem 'docs\screenshots' -File -Recurse | Select-Object -ExpandProperty FullName } else { 'docs\screenshots does not exist.' }

Search for `## Application showcase|docs/screenshots`

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\overview.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\runway.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\ssl-inspector.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\drift-monitor.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\renewals.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-pass.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-fail.png"
}

All seven existing screenshots are present and visually inspected. I’m replacing only the outdated showcase placeholder with the dashboard preview and a two-column gallery.

Edit 

Ran terminal command: $readme = Get-Content 'README.md' -Raw; $paths = [regex]::Matches($readme, '<img[^>]+src="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }; $missing = @($paths | Where-Object { -not (Test-Path $_ -PathType Leaf) }); if ($missing.Count -gt 0) { throw ('Missing image paths: ' + ($missing -join ', ')) }; "Verified $($paths.Count) relative image paths."; git diff --check

Updated the **Application showcase** in `README.md` with a large Overview preview and a two-column gallery for Runway, SSL Inspector, Drift Monitor, Renewal History, and Gate PASS/FAIL. I visually inspected the screenshots and added descriptive captions and alt text.

All eight README image paths (including the brand mark) exist. `git diff --check` passed. No tests or builds were rerun; no application code was changed.Find files matching `docs/screenshots/**/*`

Ran terminal command: if (Test-Path 'docs\screenshots') { Get-ChildItem 'docs\screenshots' -File -Recurse | Select-Object -ExpandProperty FullName } else { 'docs\screenshots does not exist.' }

Search for `## Application showcase|docs/screenshots`

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\overview.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\runway.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\ssl-inspector.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\drift-monitor.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\renewals.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-pass.png"
}

Read 
Completed with input: {
  "path": "E:\\LPU live\\Project\\CertGuard\\docs\\screenshots\\gate-fail.png"
}

All seven existing screenshots are present and visually inspected. I’m replacing only the outdated showcase placeholder with the dashboard preview and a two-column gallery.

Edit 

Ran terminal command: $readme = Get-Content 'README.md' -Raw; $paths = [regex]::Matches($readme, '<img[^>]+src="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }; $missing = @($paths | Where-Object { -not (Test-Path $_ -PathType Leaf) }); if ($missing.Count -gt 0) { throw ('Missing image paths: ' + ($missing -join ', ')) }; "Verified $($paths.Count) relative image paths."; git diff --check

Updated the **Application showcase** in `README.md` with a large Overview preview and a two-column gallery for Runway, SSL Inspector, Drift Monitor, Renewal History, and Gate PASS/FAIL. I visually inspected the screenshots and added descriptive captions and alt text.

All eight README image paths (including the brand mark) exist. `git diff --check` passed. No tests or builds were rerun; no application code was changed.
<h1 align="center">CertGuard — Domain &amp; Certificate Lifecycle Intelligence</h1>

<p align="center"><strong>Know what expires. Understand what changes.</strong></p>

<p align="center">
  A focused MERN application for tracking domain registration dates and TLS
  certificate health, history and deployment policy.
</p>

<p align="center">
  <kbd>React 18</kbd> &nbsp; <kbd>Node.js</kbd> &nbsp; <kbd>Express 4</kbd>
  &nbsp; <kbd>MongoDB</kbd> &nbsp; <kbd>95 verified automated tests</kbd>
</p>

<p align="center">
  <a href="#product">Product</a> ·
  <a href="#signature-capabilities">Capabilities</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api-reference">API</a> ·
  <a href="#security-engineering">Security</a> ·
  <a href="#testing-and-verification">Verification</a>
</p>

---

## Product

Domain registration expiry and TLS certificate expiry are separate operational
risks. A registrar date is maintained by a team; certificate validity is
observed from a live TLS endpoint. Teams need to see both, understand how a
certificate changes over time, and decide whether its current state meets a
deployment policy.

CertGuard brings that work into one **single-user lifecycle intelligence
application**: it tracks domain and certificate inventory, performs bounded
on-demand TLS inspections, records successful observations, and exposes
expiry, drift and deployment decisions. It is a working portfolio project, not
a production-ready enterprise SaaS platform.

Repository history shows an incremental path from the MERN scaffold and domain
inventory through secure TLS inspection, drift history, the dashboard,
renewal tracking, the deployment gate and final consistency hardening.

## Signature capabilities

### Expiry Runway

An interactive shared 30/60/90-day view places domain registration and
certificate expirations on the same timeline. Severity states distinguish
overdue and near-term risk from later renewals; the inventory and the runway
remain separate data types.

### Certificate drift detection

CertGuard compares successive **successful** TLS observations across
fingerprint, issuer, serial number, SANs and validity dates. SANs are normalized
before comparison so a different list order is not reported as drift.

- A trusted certificate with a changed fingerprint, extended validity and
  unchanged issuer/SAN set is classified as an informational likely renewal.
- Issuer changes and removed SANs are warnings.
- Untrusted observations are critical.

Drift is a comparison signal, not automatic proof of an attack. Interpretation
depends on the observation history available for that certificate.

### CI/CD deployment gate

`POST /api/gate/check` authenticates a caller and evaluates a public TLS
endpoint against a minimum remaining-validity policy. It requires a trusted
chain, successful hostname verification, a current validity window and
complete certificate metadata. The validity threshold uses exact timestamps.

CertGuard returns `PASS` or `FAIL`; the CI pipeline is responsible for stopping
deployment when the response is not a valid `PASS`.

### Inventory and audit history

The application also provides domain CRUD with manually maintained registration
dates, certificate inventory and scan history, a live SSL Inspector, dynamic
expiry/trust/drift alerts, and a chronological renewal ledger. CertGuard does
not purchase or automatically renew domains or certificates.

## Application showcase

Captured application views; displayed inventory and observation data is
specific to the screenshot state.

<p align="center">
  <img src="docs/screenshots/overview.png" alt="CertGuard overview dashboard with domain and certificate counts, upcoming expiry, certificate posture and recent alerts" width="100%">
</p>
<p align="center"><strong>Overview</strong> · Inventory posture and the next operational signals.</p>

<table>
  <tbody>
    <tr>
      <td width="50%" align="center">
        <img src="docs/screenshots/runway.png" alt="Expiry Runway showing domain registration and TLS certificate dates on a shared 60-day timeline" width="100%">
        <br><strong>Expiry Runway</strong><br>
        <sub>Compare domain and certificate expirations on one date-proportional timeline.</sub>
      </td>
      <td width="50%" align="center">
        <img src="docs/screenshots/ssl-inspector.png" alt="SSL Inspector showing a live public TLS observation, trust result and certificate validity window" width="100%">
        <br><strong>SSL Inspector</strong><br>
        <sub>Examine the live certificate identity, trust and validity window.</sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <img src="docs/screenshots/drift-monitor.png" alt="Drift Monitor ledger distinguishing a baseline certificate observation from an unchanged rescan" width="100%">
        <br><strong>Drift Monitor</strong><br>
        <sub>Review successive observations, including baseline and unchanged scans.</sub>
      </td>
      <td width="50%" align="center">
        <img src="docs/screenshots/renewals.png" alt="Renewal History ledger with previous and new expiry dates, extension duration and manual confirmation source" width="100%">
        <br><strong>Renewal History</strong><br>
        <sub>Trace a confirmed domain renewal and its expiry extension.</sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <img src="docs/screenshots/gate-pass.png" alt="Deployment Gate PASS for github.com with a 15-day minimum validity policy" width="100%">
        <br><strong>Deployment Gate · PASS</strong><br>
        <sub>A trusted endpoint meets the configured 15-day validity policy.</sub>
      </td>
      <td width="50%" align="center">
        <img src="docs/screenshots/gate-fail.png" alt="Deployment Gate FAIL for a DNS timeout, with certificate validity unavailable" width="100%">
        <br><strong>Deployment Gate · FAIL</strong><br>
        <sub>A DNS timeout returns a fail-closed decision without certificate metadata.</sub>
      </td>
    </tr>
  </tbody>
</table>

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser"]
    UI["React pages and components"]
    Client["Axios API client"]
    UI --> Client
  end

  Proxy["Vite /api proxy<br/>(development only)"]
  API["Express application"]
  Global["CORS, Helmet, JSON limit<br/>and global rate limit"]
  Routes["API routes and DB readiness checks"]
  Controllers["Controllers<br/>Zod validation and responses"]
  DomainService["Domain service"]
  CertificateService["Certificate service"]
  RenewalService["Renewal service"]
  AlertService["Dynamic alert service"]
  ODM["Mongoose models"]
  DB[("MongoDB")]

  Client -->|/api in development| Proxy
  Proxy --> API
  Client -. same-origin /api when deployed .-> API
  API --> Global --> Routes --> Controllers
  Controllers --> DomainService
  Controllers --> CertificateService
  Controllers --> RenewalService
  Controllers --> AlertService

  SSLRoute["SSL Inspector route"]
  GateRoute["Deployment Gate route"]
  GateAuth["Gate rate limit and API-key auth"]
  GateService["Gate policy service"]
  TLS["Shared TLS inspection service"]
  DNS["Public DNS resolution<br/>and address filtering"]
  Endpoint["Public TLS endpoint<br/>TCP 443"]

  Routes --> SSLRoute --> Controllers --> TLS
  Routes --> GateRoute --> GateAuth --> Controllers --> GateService --> TLS
  CertificateService --> TLS
  TLS --> DNS --> Endpoint
  DomainService --> ODM
  CertificateService --> ODM
  RenewalService --> ODM
  AlertService --> ODM
  ODM --> DB
```

In development, Vite proxies `/api` to the Express server. A deployed frontend
must serve or route the same-origin `/api` path to the API; this repository
does not provide deployment infrastructure.

Architectural choices:

- Express app construction is separate from server startup, which keeps HTTP
  handlers testable without binding a persistent listener.
- Routes, request schemas, controllers, services and Mongoose models have
  distinct responsibilities. Zod schemas validate and normalize boundary
  inputs; centralized error middleware maps expected failures to HTTP errors.
- `/api/health` is independent of MongoDB. `/api/ready` reports whether the
  database connection is ready; inventory and history routes require database
  readiness.
- The SSL Inspector and deployment gate reuse one bounded TLS inspection
  service. Live inspection is distinct from a saved certificate observation;
  failed inspections do not replace the last successful observation.
- Certificate scans and domain renewals use MongoDB transactions when
  supported, with best-effort compensation on standalone deployments.
- Alerts are derived from current domain and certificate records rather than
  persisted in a separate alert collection. Scan and renewal histories are
  stored because they represent past observations and events.

## Data model

```mermaid
erDiagram
  DOMAIN ||--o{ CERTIFICATE : tracks
  DOMAIN ||--o{ RENEWAL_HISTORY : "domainId when domain renewal"
  CERTIFICATE ||--o{ SCAN_HISTORY : observes
  CERTIFICATE ||--o{ RENEWAL_HISTORY : "certificateId when observed renewal"

  DOMAIN {
    ObjectId _id
    string name UK
    string registrar
    Date expiryDate
    string environment
    boolean autoRenewal
    string notes
    Date createdAt
    Date updatedAt
  }
  CERTIFICATE {
    ObjectId _id
    ObjectId domainId FK
    string hostname
    string issuer
    string fingerprint
    string serial
    string sans
    Date validFrom
    Date validTo
    string trustStatus
    Date scannedAt
    object drift
  }
  SCAN_HISTORY {
    ObjectId _id
    ObjectId certificateId FK
    object normalizedSnapshot
    object drift
    Date scannedAt
  }
  RENEWAL_HISTORY {
    ObjectId _id
    ObjectId domainId FK
    ObjectId certificateId FK
    Date previousExpiryDate
    Date newExpiryDate
    string source
    string notes
    Date timestamp
  }
```

Every renewal row references exactly one domain or certificate. Unique
resource-and-expiry indexes prevent duplicate renewal entries. Domain names are
unique; certificate hostnames are unique within a domain. A domain cannot be
deleted while certificate or renewal history references it, and a certificate
cannot be deleted while scan or renewal history references it.

`ScanHistory` preserves normalized point-in-time certificate observations and
their drift comparison. `RenewalHistory` records a confirmed domain renewal or
a likely renewal observed during a successful scan. They are separate so a
routine scan is not mistaken for a renewal event.

## Technology stack

Versions below are those declared by the workspace manifests; npm lockfile
resolutions are reproducible through `npm ci`.

| Area | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js `>=20.19.0` | ESM runtime for client tooling and API |
| Frontend | React `18.3`, React Router `7.1`, Axios `1.7` | UI, navigation and centralized API client |
| Frontend tooling | Vite `6.4`, Tailwind CSS `3.4`, PostCSS | Development server, production bundling and CSS pipeline |
| API | Express `4.21` | REST API and middleware |
| Persistence | Mongoose `9.13`, MongoDB | Schemas, validation, indexes and persistence |
| Validation | Zod `4.6` | Request validation and normalization |
| Security | Helmet `8.0`, Express Rate Limit `7.5` | HTTP hardening and request throttling |
| TLS inspection | Native Node.js `dns`, `net` and `tls` modules | DNS resolution, address checks and TLS handshakes |
| Backend tests | Vitest `4.1`, Supertest `7.0` | Isolated service and HTTP tests |
| Frontend tests | Node.js built-in test runner | API and display utility tests |
| Development | npm workspaces, Concurrently `9.1`, Nodemon `3.1` | Workspace scripts and local server reload |

## Repository map

```text
client/
  src/
    components/  Shared UI and feedback components
    layouts/     Application shell
    pages/       Overview, inventory, inspection and monitoring views
    services/    Centralized HTTP API client
    hooks/       Reusable asynchronous and UI hooks
    utils/       Display, validation and policy helpers
    tests/       Frontend utility tests
server/
  src/
    routes/      HTTP route registration and route middleware
    controllers/ Request parsing and response shaping
    services/    Domain, certificate, TLS, gate and alert logic
    models/      Mongoose persistence schemas and indexes
    schemas/     Zod request contracts
    middleware/  Authentication, readiness and error handling
    utils/       Shared connection, domain and expiry helpers
    tests/       Mocked service and HTTP tests
docs/
  assets/        Original local project branding
```

## Quick start

### Requirements

- Node.js `20.19.0` or newer and npm.
- MongoDB Atlas or a local MongoDB instance. A transaction-capable replica set
  is recommended for atomic scan and renewal persistence.
- Internet connectivity for live public TLS inspection.

### Install and configure

From the repository root:

```powershell
Copy-Item .env.example .env
npm ci
notepad .env
```

Set `MONGO_URI` to a local MongoDB URI or your own Atlas connection URI. Keep
Atlas network access restricted to trusted sources; do not make a database
publicly accessible just to run this project. The example file uses a local
MongoDB URI and contains no credentials.

To enable the Deployment Gate, generate a random key and place it in
`GATE_API_KEY` in the private root `.env`:

```powershell
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('base64url'))"
```

Keep the generated value server-side; never expose it through a `VITE_`
variable, source code, a URL, a screenshot or a committed file. The gate is
disabled until a key of at least 32 characters is configured.

Cross-platform equivalents:

```sh
cp .env.example .env
npm ci
${EDITOR:-vi} .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('base64url'))"
```

### Run the application

```sh
npm run dev
```

This starts both npm workspaces: the Vite frontend at
[http://localhost:5173](http://localhost:5173) and the Express API at
[http://localhost:3000](http://localhost:3000). Database-backed routes remain
unavailable until MongoDB connects.

Check liveness and readiness from PowerShell:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:3000/api/ready
```

Or with curl:

```sh
curl --fail-with-body --silent --show-error http://localhost:3000/api/health
curl --fail-with-body --silent --show-error http://localhost:3000/api/ready
```

`/api/health` can return 200 without MongoDB. `/api/ready` returns 503 until
the database connection is established.

## Environment configuration

The root `.env` is private and ignored by Git. `.env.example` contains
non-secret examples only.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | Express listening port (`1`–`65535`) |
| `MONGO_URI` | For database access | None in configuration | MongoDB connection URI; accepts `mongodb://` and `mongodb+srv://` |
| `MONGO_CONNECT_TIMEOUT_MS` | No | `10000` | Connection timeout (`1000`–`60000` ms) |
| `DNS_SERVERS` | No | Operating-system defaults | Optional comma-separated resolver IPs for DNS lookups; useful for relevant Windows Atlas SRV failures |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed browser origin |
| `VITE_API_PROXY_TARGET` | No | `http://localhost:3000` | Vite development proxy target for `/api` |
| `GATE_API_KEY` | Only to enable the gate | Unset (gate disabled) | Server-side secret of at least 32 characters; never prefix it with `VITE_` |

When `DNS_SERVERS` is unset, Node's default DNS behavior is preserved. When
configured, the provided IPs are used by database and TLS hostname resolution.
For example, `DNS_SERVERS=8.8.8.8,1.1.1.1` is an optional workaround for
Windows Atlas SRV resolution failures; choose resolvers appropriate to your
network.

## API reference

Database-backed routes require `/api/ready` to report `READY`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness; independent of MongoDB |
| `GET` | `/api/ready` | Database readiness |
| `GET`, `POST` | `/api/domains` | List or create domain registration records |
| `GET`, `PATCH`, `DELETE` | `/api/domains/:id` | Read, correct or delete a domain |
| `POST` | `/api/domains/:id/renewals` | Record a team-confirmed domain renewal |
| `GET`, `POST` | `/api/certificates` | List certificates or inspect and register one |
| `GET`, `DELETE` | `/api/certificates/:id` | Read certificate detail/history or delete a certificate |
| `POST` | `/api/certificates/:id/scan` | Perform and persist a successful rescan |
| `POST` | `/api/ssl/inspect` | Inspect a public TLS endpoint without recording it |
| `GET` | `/api/alerts` | Derive current expiry, trust and drift alerts |
| `GET` | `/api/renewals` | List paginated domain and certificate renewal history |
| `POST` | `/api/gate/check` | Return an authenticated deployment policy decision |

List endpoints return `{ "data": [...], "pagination": { "page", "limit", "total" } }`.
Creation endpoints return HTTP 201. The deployment gate returns its policy
object directly, not inside a `data` property.

<details>
<summary>Domain and certificate request contracts and list filters</summary>

Create a domain with `name`, ISO-8601 `expiryDate` including a timezone, and
`environment`; `registrar`, `autoRenewal` and `notes` are optional.
`PATCH /api/domains/:id` changes stored domain fields but does not create a
renewal event.

Create a certificate with:

```json
{
  "domainId": "507f1f77bcf86cd799439011",
  "hostname": "api.example.com"
}
```

| List | Filters and controls |
| --- | --- |
| `GET /api/domains` | `q`, `environment`, `autoRenewal`, `expiryStatus`, `expiryAfter`, `expiryBefore`, `sort`, `order`, `page`, `limit` |
| `GET /api/certificates` | `q`, `domainId`, `trustStatus`, `expiryStatus`, `expiryAfter`, `expiryBefore`, `sort`, `order`, `page`, `limit` |
| `GET /api/renewals` | `resourceType=all|domain|certificate`, optional 24-character `resourceId`, `page`, `limit` |

Domain sorting supports `name`, `expiryDate`, `createdAt`, `updatedAt`,
`registrar`, `environment` and `autoRenewal`. Certificate sorting supports
`hostname`, `issuer`, `validTo`, `scannedAt` and `trustStatus`. `order` is
`asc` or `desc`; `page` starts at 1 and `limit` is 1–100 (default 25).

`POST /api/ssl/inspect` accepts `{ "hostname": "example.com" }`; `port` may be
omitted and only `443` is allowed. Inspection can return certificate metadata
for an invalid certificate; it does not assert that the certificate is trusted.

</details>

<details>
<summary>Renewal and Deployment Gate contracts</summary>

Record a confirmed domain renewal:

```json
{
  "newExpiryDate": "2030-01-01T00:00:00.000Z",
  "notes": "Renewal confirmed by the team"
}
```

The new date must be in the future and later than the currently stored expiry.
The history row uses `source: "manual-confirmation"`. CertGuard does not
contact registrars or purchase renewals.

Deployment Gate request:

```json
{
  "hostname": "api.example.com",
  "minValidityDays": 15
}
```

Send the server-side secret as `X-API-Key`. `minValidityDays` defaults to 15
and accepts integers from 1 to 365. A response includes `result`,
`reasonCodes`, `hostname`, `validFrom`, `expiresAt`, `remainingValidityMs`,
`minValidityDays` and `checkedAt`. HTTP 200 means policy `PASS`; policy `FAIL`
returns HTTP 422. Exact threshold equality passes.

</details>

### Expiry classification

Classifications use exact elapsed timestamps, not rounded display days:

| Status | Boundary |
| --- | --- |
| Expired | At or before now |
| Critical | Positive remaining time up to and including 7 days |
| Warning | More than 7 and up to and including 15 days |
| Expiring Soon | More than 15 and up to and including 30 days |
| Healthy | More than 30 days |

### HTTP errors and limits

Common responses include `400` for invalid input, `401` for a missing or
incorrect gate key, `404` for a missing record, `409` for duplicate/conflicting
records or protected deletion, `422` for gate policy failure, `429` for
rate-limited inspection, `502` for DNS/TLS failures, `503` for unavailable
database readiness or missing gate configuration, and `504` for DNS/TLS
timeouts. Validation errors include field details where applicable.

The API has a global limit of 100 requests per 15 minutes. Gate checks are
limited to 20 per 15 minutes; certificate scans/registration and live SSL
inspections are each limited to 10 per 15 minutes.

## Security engineering

- **Public destinations only:** hostname schemas normalize and validate public
  hostnames. TLS inspection uses fixed TCP port 443.
- **SSRF and DNS rebinding defenses:** A and AAAA results are checked; a
  hostname is rejected if it resolves to any non-public address. The selected
  public address is pinned for the TLS connection, while the original hostname
  remains the SNI name and the identity checked against the certificate.
- **Bounded network operations:** DNS resolution has a 4-second deadline and
  TLS handshakes a 5-second deadline. Inspection and scan routes are
  rate-limited.
- **Inspection versus trust:** the SSL Inspector retrieves metadata with TLS
  verification disabled for collection, then separately reports trust and
  hostname matching. The Deployment Gate requires both trust and hostname
  verification; an inspectable invalid certificate can never pass the gate.
- **Gate authentication:** `X-API-Key` authentication runs before DNS/TLS
  work. The server requires at least 32 characters and compares fixed-length
  SHA-256 digests with Node's timing-safe comparison. Missing configuration
  fails closed.
- **Gate policy:** the certificate must be within its exact validity interval,
  include required metadata and meet the minimum remaining validity by exact
  timestamp. Network errors, timeouts and malformed/unavailable observations
  fail closed.
- **Secrets:** `.env` and `.env.*` are ignored, with `.env.example` explicitly
  allowed. Keep actual credentials out of commits, frontend variables, logs
  and screenshots.
- **Rescan ordering:** a per-certificate in-memory lock serializes rescans
  within one server process. It is not a distributed lock and does not
  serialize work across server instances.
- **Persistence:** scan and renewal writes use a transaction where supported.
  Standalone MongoDB uses compensating writes as a best effort; they are not
  atomic or crash-safe. A transaction-capable replica set, such as MongoDB
  Atlas, is recommended for consistent persistence.

These controls reduce specific risks; they do not establish that the
application is vulnerability-free or suitable for production without a
deployment-specific security review.

## Continuous integration gate

```mermaid
flowchart LR
  Build["Build and tests"] --> Check["POST /api/gate/check"]
  Check --> Decision{"HTTP 200 and valid result PASS?"}
  Decision -->|Yes| Continue["Deployment may continue"]
  Decision -->|No, error or malformed response| Stop["Fail the job; stop deployment"]
```

The gate supplies a policy decision; the pipeline enforces the block. Store
`CERTGUARD_API_URL` and `CERTGUARD_GATE_API_KEY` as protected CI secrets. The
API URL must point to a reachable, HTTPS-protected deployment. A remote runner
cannot reach a developer's `localhost`. Remote CI integration has not been
deployed or verified end-to-end.

### PowerShell

`Invoke-RestMethod` throws for HTTP/network errors; the response shape is
validated so malformed or non-PASS responses exit unsuccessfully.

```powershell
$headers = @{ 'X-API-Key' = $env:CERTGUARD_GATE_API_KEY }
$body = @{ hostname = 'api.example.com'; minValidityDays = 15 } | ConvertTo-Json

try {
  $response = Invoke-RestMethod `
    -Uri "$env:CERTGUARD_API_URL/api/gate/check" `
    -Method Post `
    -Headers $headers `
    -ContentType 'application/json' `
    -Body $body `
    -ErrorAction Stop

  if ($null -eq $response -or
      $response.result -cne 'PASS' -or
      $response.reasonCodes -isnot [System.Array] -or
      $response.reasonCodes.Count -ne 0) {
    throw 'The gate did not return a valid PASS response.'
  }
} catch {
  Write-Error 'CertGuard deployment gate failed.'
  exit 1
}
```

### curl

The shell pipeline fails on HTTP/network errors; Node parses the JSON and
requires an explicit, reason-free `PASS`.

```sh
set -euo pipefail
response_file="$(mktemp)"
trap 'rm -f "$response_file"' EXIT

http_status="$(curl --fail-with-body --silent --show-error \
  --output "$response_file" \
  --write-out '%{http_code}' \
  --request POST "${CERTGUARD_API_URL%/}/api/gate/check" \
  --header "X-API-Key: ${CERTGUARD_GATE_API_KEY}" \
  --header "Content-Type: application/json" \
  --data '{"hostname":"api.example.com","minValidityDays":15}')"

HTTP_STATUS="$http_status" RESPONSE_FILE="$response_file" \
  node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const result = JSON.parse(readFileSync(process.env.RESPONSE_FILE, "utf8"));
    if (process.env.HTTP_STATUS !== "200" ||
        result?.result !== "PASS" ||
        !Array.isArray(result.reasonCodes) ||
        result.reasonCodes.length !== 0) {
      console.error("CertGuard deployment gate did not return PASS.");
      process.exit(1);
    }
  '
```

### GitHub Actions

The step requires HTTP 200, valid JSON and an explicit empty-reason `PASS`.
`set -euo pipefail`, curl and JSON parsing all fail the step on transport,
HTTP or malformed-response errors.

```yaml
- name: CertGuard deployment gate
  env:
    CERTGUARD_API_URL: ${{ secrets.CERTGUARD_API_URL }}
    CERTGUARD_GATE_API_KEY: ${{ secrets.CERTGUARD_GATE_API_KEY }}
  shell: bash
  run: |
    set -euo pipefail
    response_file="$(mktemp)"
    trap 'rm -f "$response_file"' EXIT

    http_status="$(curl --fail-with-body --silent --show-error \
      --output "$response_file" \
      --write-out '%{http_code}' \
      --request POST "${CERTGUARD_API_URL%/}/api/gate/check" \
      --header "X-API-Key: ${CERTGUARD_GATE_API_KEY}" \
      --header "Content-Type: application/json" \
      --data '{"hostname":"api.example.com","minValidityDays":15}')"

    HTTP_STATUS="$http_status" RESPONSE_FILE="$response_file" \
      node --input-type=module -e '
        import { readFileSync } from "node:fs";
        const result = JSON.parse(readFileSync(process.env.RESPONSE_FILE, "utf8"));
        if (process.env.HTTP_STATUS !== "200" ||
            result?.result !== "PASS" ||
            !Array.isArray(result.reasonCodes) ||
            result.reasonCodes.length !== 0) {
          console.error("CertGuard deployment gate did not return PASS.");
          process.exit(1);
        }
      '
```

## Testing and verification

Latest independently verified code results:

| Check | Result |
| --- | --- |
| Backend `npm test` | 82 tests passed |
| Frontend `npm run test -w client` | 13 tests passed |
| Total automated tests | 95 passed |
| `npm run build` | Production frontend build passed |
| `npm audit` | 0 dependency vulnerabilities reported |
| `git diff --check` | Passed |

Run the checks from the repository root:

```sh
npm test
npm run test -w client
npm run build
npm audit
git diff --check
```

Automated backend tests use mocks and do not alter Atlas data. Covered areas
include domain CRUD and validation, exact expiry boundaries, bounded TLS
inspection, drift classification, failed rescans, concurrent rescan
serialization and lock cleanup, transactional and compensating persistence,
renewal validation/consistency, API-key authentication and deployment policy
acceptance/rejection. Frontend tests cover API and display utilities. These
results are not a claim of full end-to-end coverage or a coverage percentage.

**Reported manual checks** (not repeated during this documentation change):

- MongoDB Atlas domain and certificate operations.
- Live Google and GitHub TLS inspections.
- A successful certificate rescan with unchanged drift, and a manually
  recorded domain renewal.
- Google and GitHub passed the 15-day deployment policy; GitHub failed the
  365-day policy.
- An incorrect API key was rejected and `localhost` was rejected as a public
  inspection target.

## Responsible AI-assisted development

Code0 supported initial architecture planning, MERN scaffolding and the secure
live TLS inspection implementation. Its security review identified the
concurrent certificate rescan race. Code0 authentication prevented it from
remediating the finding; GitHub Copilot subsequently implemented the rescan
consistency and environment-file protection fixes. Changes were checked
against the code and regression tests rather than accepted on tool output
alone.

`AI_DEVELOPMENT_LOG.md` is currently empty and is intentionally not linked
until it contains reviewable entries.

## Known limitations and unimplemented roadmap

- The application is scoped to a single-user/local workflow; it has no general
  user authentication or authorization.
- Domain registration expiry is entered and confirmed manually.
- TLS inspections are on demand, not scheduled monitoring. Historical drift
  and renewal conclusions depend on available successful observations.
- CertGuard does not automatically renew domains or certificates, and it does
  not send email or push notifications.
- Rescan locks are process-local. Multiple server instances require distributed
  coordination for strict rescan ordering.
- Standalone MongoDB compensating writes are not atomic or crash-safe.
  Transaction-capable MongoDB is recommended.
- A remote CI runner needs a reachable, appropriately secured API. The sample
  integration has not been deployed or verified end-to-end.
- Future, unimplemented work may include user authentication, scheduled scans,
  notification delivery and distributed coordination. None is represented as
  an existing feature.
