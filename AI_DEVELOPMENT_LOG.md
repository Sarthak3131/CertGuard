# AI Development Log

**CertGuard — Domain & Certificate Lifecycle Intelligence**  
*Software Developer Internship Technical Assessment | Frigga Cloud*  
**Development period:** 22–24 December 2026

> AI was used as a development collaborator, not as a substitute for engineering judgment. Generated plans and code were reviewed, tested, corrected when necessary, and integrated incrementally.

## 1. Tools and development approach

| Tool | Role in this project |
| --- | --- |
| Code0 (Frigga Cloud VS Code extension) | Architecture planning, initial scaffolding, live TLS inspection implementation, and a focused security review. |
| GitHub Copilot | Implementation assistance, scaffold corrections, additional feature development, UI review, security remediation, and README preparation. |
| Developer verification | Local execution, Git review and commits, MongoDB Atlas checks, browser workflows, live TLS requests, and regression testing. |

The four activities below describe actual Code0 usage. Task descriptions are summaries, not purported verbatim prompts. Commit references identify the resulting project milestones, which may include subsequent human-directed or Copilot-assisted corrections.

## 2. Code0 activities

### Activity 01 — Architecture planning and scope refinement

**Objective:** Design a feasible MERN application that treats domain registration expiry and TLS certificate expiry as distinct operational risks.

**Code0 contribution:** Code0 assisted in planning the application architecture, feature boundaries, data models, and implementation sequence. The planning discussion helped establish separate domain and certificate records, historical observations, renewal records, and an incremental implementation approach.

**Independent review and decisions:** I reviewed the proposed plan against the project requirements rather than treating it as an authoritative specification. Some plan details were inconsistent and required refinement during implementation. I retained a modular Express backend, React frontend and MongoDB persistence, with on-demand inspection and derived alerts. I limited the initial scope to a single-user application rather than adding background monitoring or multi-user authentication.

**Outcome:** An implementable architecture that evolved into four Mongoose models, reusable services, validation schemas and nine frontend pages.

**Related milestones:** `ea7e649` (MERN foundation), `476f886` (MongoDB and domain management), `672fdbf` (certificate inventory and drift), `090ab72` (renewals and deployment gate).

### Activity 02 — MERN application scaffolding

**Objective:** Establish a runnable, maintainable full-stack foundation before implementing business workflows.

**Code0 contribution:** Code0 generated the initial project scaffold and starter files. This accelerated initial setup but required further review and corrections before the foundation was ready to use.

**Independent review and corrections:** I used GitHub Copilot to assist with separating Express application construction from server startup, improving configuration validation and error handling, setting up the development proxy, and removing unused scaffold elements. I independently ran the initial test suite, production frontend build and dependency audit. The initial verification returned three passing tests, a successful build, and no reported dependency vulnerabilities.

A later MongoDB Atlas connection issue was diagnosed using local DNS checks. A configurable DNS resolver workaround was implemented with Copilot assistance and verified against the live database; it is optional rather than a hard-coded requirement.

**Outcome:** A working npm-workspaces foundation with independent health and readiness behavior, shared configuration and a clean starting point for feature development.

**Related milestones:** `ea7e649` — `feat: initialize secure MERN scaffold with health checks`; `476f886` — `feat: integrate MongoDB, domain CRUD and expiry classification`.

### Activity 03 — Secure live SSL/TLS inspection

**Objective:** Implement real, on-demand certificate inspection without relying on mock certificate data or a paid external inspection API.

**Code0 contribution:** Code0 assisted with the implementation of `POST /api/ssl/inspect`, including hostname validation, public-address checks, DNS resolution, IP pinning, original-hostname SNI, network deadlines and certificate metadata extraction. The service distinguishes certificate inspection from certificate trust and reports expiry and hostname-verification information.

**Independent verification:** I executed live inspections against `google.com` and `github.com`. Both returned certificate metadata, TLS 1.3, trusted status and matching hostnames at the time of testing. I also checked that `localhost` and `192.168.1.1` were rejected. The backend suite at this milestone passed 45 tests; the frontend build succeeded and `npm audit` reported no vulnerabilities. I reviewed the staged files before committing.

**Outcome:** A reusable TLS inspection service later used by the certificate inventory, drift detection and deployment gate. The local-host and IP rejection checks verified those specific inputs; they were not an exhaustive independent assessment of all SSRF or DNS rebinding cases.

**Related milestone:** `f3bbbf4` — `feat: implement secure live TLS certificate inspection`.

### Activity 04 — Read-only security review and remediation handoff

**Objective:** Review security-sensitive code after implementing the major features, with emphasis on TLS safety, authentication, persistence consistency and environment file handling.

**Code0 contribution:** A focused Code0 security reviewer reported the following findings. A subsequent Code0 inspection confirmed the concurrent rescan race in the service's read/write sequence.

| Finding | Severity reported by Code0 | Resolution |
| --- | --- | --- |
| Concurrent certificate rescans could read the same prior observation and interleave persistence operations (`server/src/services/certificates.js`, then lines 174–199). | Medium | Added per-certificate, single-process serialization and transaction-backed persistence where supported, with regression tests. |
| Environment variants such as `.env.production` were not covered by the existing ignore rules. | Low / hardening | Broadened ignore rules to `.env.*`, preserving `.env.example`. |
| Standalone MongoDB compensating writes could leave inconsistent history after a process or machine failure. | Low / hardening | Documented the limitation and recommendation to use transaction-capable MongoDB; retained explicit compensation and reconciliation error handling. |

**Independent review and remediation:** Code0 could not implement the remediation because its authenticated work-approval workflow returned `Not authenticated`. No edits were made by Code0 during the blocked attempts. I used GitHub Copilot to implement the scoped fixes and tests instead. Copilot reported lock cleanup, transactional persistence, standalone compensation and regression coverage for concurrent scans and persistence failures.

I independently reran the backend and frontend suites, the production frontend build, the dependency audit and Git diff validation. I also verified the ignore rules using `git check-ignore` without disclosing environment values. All 95 automated tests passed, and the security changes were committed separately.

**Outcome:** The audit produced actionable improvements with a traceable remediation commit. The in-memory lock is limited to one server process; transaction-capable MongoDB is recommended for atomic persistence, and multi-instance scan ordering requires additional coordination. No comprehensive security certification is claimed.

**Related milestone:** `6c77063` — `fix: harden certificate scan consistency and environment security`.

## 3. Independent verification summary

Final regression checks were executed locally on **24 December 2026**, after the security remediation.

| Check | Result |
| --- | --- |
| `npm test` | 82 backend tests passed |
| `npm run test -w client` | 13 frontend tests passed |
| Total automated tests | **95 passed, 0 failed** |
| `npm run build` | Production frontend build passed |
| `npm audit` | 0 reported dependency vulnerabilities |
| `git diff --check` | Passed; Windows line-ending notices only |
| Environment ignore rules | `.env` and tested environment variants ignored; `.env.example` not ignored |

Additional live checks during feature development included Atlas-backed domain and certificate operations, a successful unchanged certificate rescan, a demonstration domain renewal, and deployment gate acceptance and rejection. The deployment gate accepted Google and GitHub under a 15-day minimum-validity policy, rejected GitHub under a 365-day policy, rejected an incorrect API key, and rejected `localhost`.

Automated service tests use mocks; the live checks above are separate manual verification. The demonstration domain registration dates were manually entered, not retrieved from a registrar. A remote CI deployment and distributed concurrency were not independently tested end-to-end. Dependency audit results do not establish that the application is free from all security issues.

## 4. Traceable development milestones

| Commit | Milestone |
| --- | --- |
| `ea7e649` | MERN scaffold and health checks |
| `476f886` | MongoDB integration, domain CRUD and expiry classification |
| `f3bbbf4` | Secure live TLS inspection |
| `672fdbf` | Certificate inventory, scan history, drift and alerts |
| `624031b` | Responsive lifecycle dashboard |
| `090ab72` | Renewal tracking and authenticated CI/CD deployment gate |
| `6c77063` | Code0-informed security remediation implemented with Copilot assistance |
| `31d1989` | Project documentation and application showcase |

See the [README](README.md) for setup, architecture, API contracts, screenshots, security decisions and known limitations.

## 5. Reflection on responsible AI use

AI accelerated planning, implementation and review, but its output required scrutiny. The scaffold needed corrections, the security review exposed a real consistency risk, and authentication prevented Code0 from completing its proposed remediation. Switching to Copilot for the scoped fix was a practical fallback, not a reason to attribute work to the wrong tool.

My acceptance criteria were working behavior, understandable architecture, regression tests, safe configuration and clear limitations. The most useful Code0 contributions were the initial planning, live TLS inspection, and the security review that led to measurable improvements. Final implementation and submission decisions remained developer-directed.
