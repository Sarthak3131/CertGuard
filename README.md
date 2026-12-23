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

`POST /api/ssl/inspect` accepts `{ "hostname": "example.com", "port": 443 }`
(`port` may be omitted). It inspects only public hostnames on port 443, pins a
validated public DNS address for TLS, and reports certificate details even
when the certificate is expired, untrusted, or does not match the hostname.

Run `npm test`, `npm run build`, and `npm audit` to validate the project.
