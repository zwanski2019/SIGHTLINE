# Contributing

Bug reports and PRs are welcome. The [Known gaps](README.md#known-gaps) in the README are the best place to start.

## Dev setup

Node.js 18+ and Docker (for Postgres).

```bash
git clone https://github.com/zwanski2019/SIGHTLINE
cd SIGHTLINE
npm install
docker run -d --name sightline-postgres -e POSTGRES_PASSWORD=postgres -p 5434:5432 postgres:15-alpine
cp .env.example .env.local   # then set DATABASE_URL=postgresql://postgres:postgres@localhost:5434/sightline
npm run db:migrate && npm run db:seed
npm run dev
```

## Before you open a PR

```bash
npx tsc --noEmit
npm run build
./test-cron.sh
```

`tsc` and `build` currently fail on `main` (see Known gaps); a PR should not add new type errors, and a PR that fixes them is very welcome.

## Guidelines

- Keep the engine passive: no port scans, no payloads, no brute force. New checks should read what a normal client sees.
- Every query must stay scoped to the session's `org_id`.
- Test against domains you own. Never put real customer domains, tokens or findings in code, tests or issues.

## Where things live

| Path | What it is |
|------|------------|
| `lib/recon/` | discover, snapshot, diff, score, alert |
| `app/api/` | REST API routes |
| `app/app/` | Dashboard pages |
| `app/(auth)/` | Login and register |
| `db/` | Schema, migration runner, seed |
| `lib/auth.ts` | NextAuth configuration |
