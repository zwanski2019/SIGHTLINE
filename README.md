# SIGHTLINE — Attack Surface Monitoring

Continuous external attack-surface monitoring for security teams. Discover your internet-facing assets, track changes, and get alerted to security issues.

## Features

### Reconnaissance Engine (P4)
- **Discover** — Asset enumeration via Certificate Transparency + DoH TXT records
- **Snapshot** — HTTP/TLS snapshots of discovered assets
- **Diff** — Change detection between snapshots
- **Score** — Severity calculation for findings
- **Alert** — Webhook notifications (Discord, Slack)

### Dashboard & UI (P5)
- **Assets** — Browse discovered assets with finding counts
- **Findings** — View security findings with status tracking
- **Domains** — Add domains and manage verification
- **Settings** — Webhooks, scheduling, exports

### Orchestration (P5+)
- **Cron Scans** — Automated daily/hourly/weekly/monthly scans
- **Webhooks** — Discord/Slack alerts for new findings
- **Export** — CSV/JSON export of findings
- **API** — Full REST API for programmatic access

## Quick Start

### Local Development (Docker)

\`\`\`bash
docker-compose up
# Open http://localhost:3000
# Login: demo@sightline.app / demo123
\`\`\`

### Manual Setup

\`\`\`bash
npm install
docker run -d --name sightline-postgres -e POSTGRES_PASSWORD=postgres -p 5434:5432 postgres:15-alpine
npm run db:migrate
npm run db:seed
npm run dev
\`\`\`

## API Endpoints

- \`GET /api/assets\` — List assets
- \`GET /api/findings\` — List findings (queryable by status/severity)
- \`PATCH /api/findings\` — Update finding status
- \`GET /api/domains\` — List domains
- \`POST /api/domains\` — Add domain
- \`GET /api/webhooks\` — List webhooks
- \`POST /api/webhooks\` — Add webhook (Discord/Slack)
- \`GET /api/findings/export?format=csv\` — Export findings
- \`GET /api/cron/scan-all?secret=CRON_SECRET\` — Trigger scan

## Configuration

Environment variables:
\`\`\`
DATABASE_URL=postgresql://postgres:postgres@localhost:5434/sightline
NEXTAUTH_SECRET=test-secret-key
CRON_SECRET=test-cron-secret
\`\`\`

## Testing

\`\`\`bash
./test-cron.sh
cat LOCAL_TESTING.md  # 50+ curl examples
\`\`\`

## Architecture

- **Frontend**: Next.js 14 + React 18 + Tailwind
- **Auth**: NextAuth.js (Credentials provider)
- **Database**: PostgreSQL
- **Recon**: Discover + Snapshot + Diff + Score + Alert
- **API**: REST endpoints with session auth

## Roadmap

- Tier 3: Advanced search, timeline visualization, API docs, Docker
- Multi-user teams
- Slack native app
- Real-time WebSocket updates
- ML anomaly detection

## License

MIT
