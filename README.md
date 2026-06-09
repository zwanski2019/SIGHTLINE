# SIGHTLINE — Continuous External Attack-Surface Monitoring

Passive-only ASM for SMBs. Add a domain, verify ownership via DNS TXT, and SIGHTLINE continuously monitors for certificate expiry, new assets, missing security headers, and other findings. Built for the H0: Hack the Zero Stack hackathon.

## Stack

- **Frontend:** Next.js (App Router, TypeScript) on Vercel
- **Backend:** Next.js Route Handlers + Vercel Cron
- **Database:** Amazon Aurora PostgreSQL (Serverless v2) via Vercel Marketplace
- **Auth:** Auth.js (NextAuth) with PostgreSQL session storage
- **Recon:** TypeScript modules (CT logs, DoH, HTTP fingerprinting)

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL client (`psql`)
- An Aurora PostgreSQL database (Vercel Marketplace recommended)

### Setup

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your database URL, auth secrets, etc.

npm run db:migrate
npm run db:seed
npm run dev
```

Visit `http://localhost:3000` to begin.

## Architecture

```
User → Vercel (Next.js + RSC) → Aurora PostgreSQL
         ↓
      Recon Engine (CT + DoH + HTTP + TLS)
         ↓
      Change Detection + Findings
         ↓
      Alerts (Email + Webhook)
```

### Auth Flow
- Credentials-based registration creates an org + first admin.
- Auth.js manages sessions in the database.
- Every query is org-scoped; cross-tenant access is blocked at the middleware layer.

### Recon Flow (per verified domain)
1. **Discovery** (`discover.ts`): Query Certificate Transparency logs, resolve hostnames via DoH, upsert assets.
2. **Snapshot** (`snapshot.ts`): HTTP fetch + TLS cert inspection per active asset.
3. **Diff** (`diff.ts`): Compare to previous snapshot, emit change events.
4. **Score** (`score.ts`): Assign severity to findings (expiry, new asset, missing headers, exposed service).
5. **Alert** (`alert.ts`): Enqueue and send alerts (email + webhook).

## Data Model

Key tables (see `db/schema.sql` for full DDL):

- `orgs` — organizations
- `users` — users (org-scoped, email unique)
- `domains` — verified root domains
- `assets` — discovered hostnames (subdomains, apex, services)
- `snapshots` — HTTP/TLS snapshots per asset per scan
- `findings` — security issues (cert expiring, new asset, missing headers, etc.)
- `change_events` — diff events (asset added, status changed, tech changed, cert changed)
- `alerts` — email/webhook delivery log
- `scan_runs` — scan execution log

UUIDs for all PKs; org_id on every table (org-scoped access control).

## Recon Constraints

- **Verified-ownership only.** A domain must pass DNS TXT verification before any recon runs.
- **Passive only.** Allowed: CT logs, DoH, HTTP(S) fingerprinting of own verified assets. No active scanning, exploitation, or traffic to unverified targets.
- **Serverless-safe.** Every recon unit is bounded (timeouts, pagination, concurrency limits).

## Vercel Cron

Configure a daily re-scan:

```bash
# Protect with CRON_SECRET environment variable
GET /api/cron/scan-all?secret=<CRON_SECRET>
```

## Deployment

1. Push to GitHub.
2. Create Vercel project, link repo.
3. Provision Aurora PostgreSQL via Vercel Marketplace (OIDC/IAM auth automatic).
4. Run migrations and seed.
5. Set env vars: `NEXTAUTH_SECRET`, `CRON_SECRET`, optional `RESEND_API_KEY`.
6. Configure Vercel Cron endpoint.
7. Deploy.

## Env Vars

See `.env.example`.

## License

MIT. Built by zwanski for H0 Hackathon 2026.
