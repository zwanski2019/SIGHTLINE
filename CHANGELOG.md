# Changelog

Dates are commit dates on `main`.

## Unreleased (2026-12-21)

### Docs
- README rewritten: accurate feature list from the code, install steps, API table, pipeline diagram and a "Known gaps" section.
- Added `CONTRIBUTING.md`, `SECURITY.md`, issue forms, PR template, banner and social preview image.

## 2026-06-13

### Changed
- Dependabot: `next` bumped from 14 to 16 (npm_and_yarn group). The production build has failed type checks since this bump.

### Added
- Tier 3: Dockerfile and docker-compose, API docs page, findings page refinements.

## 2026-06-12

### Added
- Tier 2: webhooks API, scan scheduling, findings export (CSV/JSON), collaboration features.
- Tier 1: dashboard bound to real data and API endpoints.
- Assets, Findings and Settings pages.
- Cron orchestration: daily re-scan of all verified domains, with monitoring and logging.
- Local testing guide (`LOCAL_TESTING.md`) and `test-cron.sh`.

### Fixed
- NextAuth v4 configuration and route handlers; `SessionProvider` in the root layout.

## 2026-06-09

### Added
- P4: recon engine (discover via CT + DoH, HTTP/TLS snapshot, diff, score, alert) and scan orchestration.
- P3: domain management UI and API, verification flow.
- P2: NextAuth credentials auth, org model, login/register pages, dashboard.
- P1: data layer (schema, migrations, pg client, types, seed).
- P0: Next.js + TypeScript + Tailwind scaffold and landing page.
