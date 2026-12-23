# CertGuard - Domain and SSL Lifecycle Manager

## Setup

From the repository root in PowerShell:

```powershell
node --version  # Node.js 20.19.0 or newer
Copy-Item .env.example .env
npm install
```

The server reads `PORT` and `CORS_ORIGIN`; Vite uses
`VITE_API_PROXY_TARGET` for its `/api` proxy. The MongoDB connection helper is
still a stub, so `GET /api/health` does not require MongoDB.

Run `npm test` and `npm run build` to validate the scaffold.
