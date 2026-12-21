<p align="center"><img src="assets/banner.svg" alt="SIGHTLINE" width="720"></p>

# SIGHTLINE

**Continuous external attack-surface monitoring for small security teams: add the domains you own, and SIGHTLINE discovers their subdomains from Certificate Transparency, snapshots each host's HTTP and TLS state, diffs it over time and raises findings for expiring certificates, missing security headers and exposed staging/admin hosts.** Self-hosted, Next.js + PostgreSQL, passive only.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6.svg)](tsconfig.json)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000.svg)](package.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791.svg)](db/schema.sql)
[![Last commit](https://img.shields.io/github/last-commit/zwanski2019/SIGHTLINE)](https://github.com/zwanski2019/SIGHTLINE/commits/main)
[![GitHub stars](https://img.shields.io/github/stars/zwanski2019/SIGHTLINE?style=social)](https://github.com/zwanski2019/SIGHTLINE/stargazers)

[Features](#features) • [Install](#install) • [Usage](#usage) • [How it works](#how-it-works) • [Contributing](#contributing)

> **Status: early (v0.1.0).** Works in `npm run dev`. See [Known gaps](#known-gaps) before deploying it for anyone else.

## Features

**Recon engine** (`lib/recon/`)
- **Discover:** subdomains from Certificate Transparency (crt.sh), resolved to A records over DNS-over-HTTPS (Cloudflare).
- **Snapshot:** per host, the HTTP status, response headers, `Server`/`X-Powered-By` tech hints, and the TLS certificate issuer and expiry (direct TLS handshake).
- **Diff:** change events when a host's status code, tech stack or certificate changes between snapshots.
- **Score:** findings for expired or soon-to-expire certificates (high under 14 days, medium under 30), missing HSTS and CSP, and live hosts whose names contain `staging`, `dev`, `test`, `admin`, `internal` or `old`.
- **Alert:** new findings queue an email per org user; delivery goes through Resend when `RESEND_API_KEY` is set and is logged otherwise.

**App**
- Multi-tenant: orgs, users (NextAuth credentials, bcrypt), per-org domains, assets, findings and change history.
- Dashboard pages: Domains, Assets, Findings (status and severity filters), Settings (schedule, webhooks, export).
- Findings export as CSV or JSON; finding status workflow (`PATCH /api/findings`).
- Scan on demand (`POST /api/scan`) or for every verified domain via a cron endpoint protected by `CRON_SECRET`.
- Built-in API reference page at `/api/docs`.

## Install

You need Node.js 18+ and PostgreSQL 15 (Docker is the quickest way to get one).

```bash
git clone https://github.com/zwanski2019/SIGHTLINE.git
cd SIGHTLINE
npm install
docker run -d --name sightline-postgres -e POSTGRES_PASSWORD=postgres -p 5434:5432 postgres:15-alpine
cat > .env.local <<'ENV'
DATABASE_URL=postgresql://postgres:postgres@localhost:5434/sightline
NEXTAUTH_SECRET=change-me
NEXTAUTH_URL=http://localhost:3000
CRON_SECRET=change-me-too
ENV
npm run db:migrate
npm run db:seed        # demo org + user demo@sightline.app / demo123
npm run dev            # http://localhost:3000
```

`docker compose up` starts Postgres and the app together once the production build passes again (see [Known gaps](#known-gaps)). All variables are listed in [`.env.example`](.env.example).

## Usage

1. Register (or log in as the seeded demo user) and add a root domain you own on **Domains**.
2. Verify it, then start a scan with `POST /api/scan` (body `{"domain_id": "…"}`, logged-in session) or the cron endpoint below.
3. Review **Assets** and **Findings**, mark findings as acknowledged/resolved, export CSV/JSON.
4. Schedule recurring scans by calling the cron endpoint from Vercel Cron, systemd or crontab.

```bash
# scan every verified domain (what your scheduler should call)
curl -s "http://localhost:3000/api/cron/scan-all?secret=$CRON_SECRET" | jq .

# export open findings
curl -s -b cookies.txt "http://localhost:3000/api/findings/export?format=csv" -o findings.csv
```

| Endpoint | Method | What it does |
|----------|--------|--------------|
| `/api/register` | POST | Create an org and admin user |
| `/api/domains` | GET, POST | List or add root domains |
| `/api/domains/[id]/verify` | POST | Mark a domain verified |
| `/api/scan` | POST | Run discover → snapshot → diff → score → alert for one domain |
| `/api/cron/scan-all?secret=…` | GET | Same pipeline for every verified domain |
| `/api/assets` | GET | Discovered hosts with finding counts |
| `/api/findings` | GET, PATCH | List (filter by status/severity) or update findings |
| `/api/findings/export?format=csv\|json` | GET | Export findings |
| `/api/scan-schedule` | GET, POST | Store the org's schedule (`hourly`, `daily`, `weekly`, `monthly`) |
| `/api/webhooks` | GET, POST, DELETE | Store Discord/Slack webhook targets |

[LOCAL_TESTING.md](LOCAL_TESTING.md) has more curl examples and [`test-cron.sh`](test-cron.sh) exercises the cron endpoint.

## How it works

```
verified domain ──► discover (crt.sh + DoH A records) ──► assets
                         │
                         ▼
                   snapshot (HTTPS GET + TLS handshake) ──► snapshots
                         │
                         ▼
                   diff (status / tech / cert) ──► change_events
                         │
                         ▼
                   score (cert expiry, headers, exposed names) ──► findings
                         │
                         ▼
                   alert (email queue → Resend) ──► alerts
```

Next.js App Router serves both the UI (`app/app/*`) and the REST API (`app/api/*`). Data lives in PostgreSQL ([`db/schema.sql`](db/schema.sql): orgs, users, domains, assets, snapshots, findings, change_events, alerts, scan_runs, sessions). Every query is scoped by `org_id` from the session. The engine sends ordinary requests only: a CT log query, DNS lookups, and one HTTPS request and TLS handshake per discovered host. No port scanning, no payloads.

## Known gaps

Honest list, so you know what you're running:

- **Production build fails on Next.js 16.** A dependency bump moved `next` from 14 to 16, where dynamic route `params` is a Promise; `npm run build` (and therefore the Dockerfile) stops at type errors in `app/api/domains/[id]/verify/route.ts` and the session typing. `npm run dev` works.
- **Domain verification does not query DNS yet.** The UI shows a `_sightline` TXT token, but the verify endpoint only compares the submitted token with the stored one. Until a DNS lookup is added, any logged-in user can verify any domain, so do not offer SIGHTLINE to untrusted users.
- **Webhooks are stored, not sent.** Discord/Slack targets can be saved through the API; alert delivery is email only for now.
- **Schedules are stored, not enforced.** The cron endpoint scans all verified domains whenever it is called.

## Use it on what you own

SIGHTLINE is for monitoring domains you own or are authorised to monitor. Its checks are passive, but discovered hosts still receive requests from your server.

## Contributing

Fixes for the gaps above are the most useful contribution: see [CONTRIBUTING.md](CONTRIBUTING.md). Security issues in SIGHTLINE itself go through [private vulnerability reporting](SECURITY.md).

## More tools by @zwanski2019

- [huntleash](https://github.com/zwanski2019/huntleash): scope firewall for AI hacking agents: live bug bounty scope enforced at the hook, the proxy and MCP
- [forkgap](https://github.com/zwanski2019/forkgap): find the forks, release branches and vendored copies a security fix never reached
- [patchsiblings](https://github.com/zwanski2019/patchsiblings): learn bug patterns from a repo's own security fixes and find the unfixed siblings at HEAD
- [racepwn](https://github.com/zwanski2019/racepwn): HTTP/2 single-packet race condition harness (last-byte sync)
- [ssrfmap](https://github.com/zwanski2019/ssrfmap): blind SSRF detection with Interactsh out-of-band callback correlation
- [subtak](https://github.com/zwanski2019/subtak): subdomain takeover verification scanner
- [routez](https://github.com/zwanski2019/routez): API route fuzzer with a recon playbook engine and web GUI

## License

No license has been chosen yet, so default copyright applies: © Mohamed Zwanski ([@zwanski2019](https://github.com/zwanski2019)). Open an issue if you want to use it in a project.
