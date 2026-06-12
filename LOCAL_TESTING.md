# Local Testing Guide - Sightline Cron Orchestration

## ✓ Current Status
- ✓ PostgreSQL running on port 5434
- ✓ Database migrations completed
- ✓ Seed data loaded
- ✓ Dev server running on port 3000
- ✓ All tests passing

## Prerequisites (Already Set Up)
```bash
# Environment file
cat .env.local
# DATABASE_URL=postgresql://postgres:postgres@localhost:5434/sightline
# NEXTAUTH_SECRET=test-secret-key-12345-do-not-use-in-prod
# NEXTAUTH_URL=http://localhost:3000
# CRON_SECRET=test-cron-secret-12345
```

## Manual Testing Commands

### 1. **Server Status**
```bash
# Check if Next.js dev server is running
curl -s http://localhost:3000 | head -20

# Or via browser
open http://localhost:3000
```

### 2. **Cron Endpoint - Unauthorized Access**
```bash
# Without secret (should return 401)
curl -i http://localhost:3000/api/cron/scan-all

# With wrong secret (should return 401)
curl -i "http://localhost:3000/api/cron/scan-all?secret=wrong"
```

### 3. **Cron Endpoint - Authorized Full Scan**
```bash
# Single scan with proper formatting
curl -s "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345" | jq .

# Or with detailed headers
curl -i "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345"
```

### 4. **Monitor Server Logs in Real-Time**
```bash
# Watch the dev server logs as you run cron
tail -f /tmp/dev.log

# In another terminal, trigger a scan
curl -s "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345" | jq .

# You'll see detailed timing for each step:
# [cron] ✓ Starting daily re-scan
# [cron] Found 1 verified domains
# [cron] Processing: zwanski.bio (org: ...)
#   ✓ discover (8156ms)
#   ✓ snapshot (1168ms)
#   ✓ diff (10ms)
#   ✓ score (7ms)
#   ✓ alert (10ms)
```

### 5. **Database Queries**
```bash
# Connect to database
export PGPASSWORD=postgres
psql -U postgres -h localhost -p 5434 -d sightline

# Check domain data
SELECT id, root_domain, verified, created_at FROM domains;

# Check discovered assets
SELECT id, domain_id, type, asset_url, discovered_at FROM assets;

# Check snapshots
SELECT id, asset_id, http_status, headers_hash, created_at FROM snapshots ORDER BY created_at DESC;

# Check findings
SELECT id, asset_id, type, title, severity, created_at FROM findings ORDER BY created_at DESC;

# Check scans
SELECT id, domain_id, status, assets_count, findings_count, started_at FROM scans;

# Quick stats
SELECT 
  (SELECT COUNT(*) FROM domains WHERE verified = true) as verified_domains,
  (SELECT COUNT(*) FROM assets) as total_assets,
  (SELECT COUNT(*) FROM findings) as total_findings,
  (SELECT COUNT(*) FROM scans) as total_scans;
```

### 6. **Response Structure Analysis**
```bash
# Get full response and analyze
curl -s "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345" | jq '
{
  message: .message,
  timestamp: .timestamp,
  summary: .summary,
  first_domain_result: .results[0]
}'

# Expected output:
# {
#   "message": "Cron scan completed",
#   "timestamp": "2026-06-12T20:33:18.950Z",
#   "summary": {
#     "total": 1,
#     "successful": 1,
#     "failed": 0,
#     "totalDuration": 9353
#   },
#   "first_domain_result": {
#     "domain": "zwanski.bio",
#     "status": "success",
#     "duration": 9352,
#     "steps": {
#       "discover": 8156,
#       "snapshot": 1168,
#       "diff": 10,
#       "score": 7,
#       "alert": 10
#     }
#   }
# }
```

### 7. **Performance Testing**
```bash
# Run scan and measure response time
time curl -s "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345" | jq '.summary.totalDuration'

# Run multiple scans back-to-back
for i in {1..3}; do 
  echo "Scan $i:"
  time curl -s "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345" | jq '.summary.totalDuration'
  echo "---"
done

# Expected: ~5-10 seconds per full scan (discover is the slowest step)
```

### 8. **Automated Testing (Pre-configured)**
```bash
# Run the full test suite
./test-cron.sh

# Expected output:
# ✓ Server is running on http://localhost:3000
# ✓ Correctly rejected request without secret (HTTP 401)
# ✓ Correctly rejected request with wrong secret (HTTP 401)
# ✓ Response is valid JSON
# ✓ Scan completed in Xms
# ✓ Domains processed: 1 (Success: 1, Failed: 0)
# ✓ Full pipeline executed for at least 1 domain
```

## Pipeline Breakdown

Each scan executes these steps in sequence (per domain):

1. **Discover** (8-10s) - Enumerate assets via CT logs + DoH TXT records
2. **Snapshot** (1s) - Take HTTP/TLS snapshots of each asset
3. **Diff** (10ms) - Compare snapshots to previous versions
4. **Score** (7ms) - Calculate severity/CVSS for findings
5. **Alert** (10ms) - Dispatch alerts for new/updated findings

## Stopping Services

```bash
# Stop dev server
pkill -f "next dev"

# Stop PostgreSQL container
docker stop sightline-postgres

# Kill all Node processes
pkill -f node
```

## Restarting

```bash
# Start PostgreSQL
docker start sightline-postgres

# Verify database is ready
export PGPASSWORD=postgres
psql -U postgres -h localhost -p 5434 -d sightline -c "SELECT 'OK';"

# Start dev server
cd /home/zwanski/Desktop/H0\ HACKATHON
export DATABASE_URL=postgresql://postgres:postgres@localhost:5434/sightline
npm run dev
```

## Troubleshooting

### Server won't start
```bash
# Check if port 3000 is in use
lsof -i :3000

# Check if database is running
docker ps | grep sightline-postgres
```

### Database connection issues
```bash
# Verify PostgreSQL is running
docker logs sightline-postgres

# Test connection
export PGPASSWORD=postgres
psql -U postgres -h localhost -p 5434 -d sightline -c "SELECT 1;"

# Restart if needed
docker restart sightline-postgres
sleep 5
```

### Cron returning 401
```bash
# Verify secret matches .env.local
cat .env.local | grep CRON_SECRET

# Use correct secret in URL
curl "http://localhost:3000/api/cron/scan-all?secret=test-cron-secret-12345"
```

## Key Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/cron/scan-all` | GET | Secret | Run full recon pipeline on all verified domains |
| `/` | GET | None | Landing page |
| `/auth/signin` | GET | None | Login page |
| `/dashboard` | GET | Session | Main dashboard |

## Testing Checklist

- [x] Server starts without errors
- [x] Database migrations run successfully
- [x] Cron endpoint rejects unauthorized requests
- [x] Cron endpoint accepts authorized requests
- [x] Full pipeline executes (discover → snapshot → diff → score → alert)
- [x] Response includes valid JSON with timing metrics
- [x] Database records are created/updated
- [x] Performance is consistent (5-12s per scan)
- [x] All 5 pipeline steps complete successfully
