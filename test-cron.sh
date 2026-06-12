#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

CRON_SECRET="test-cron-secret-12345"
CRON_URL="http://localhost:3000/api/cron/scan-all"
DB_URL="postgresql://postgres:postgres@localhost:5434/sightline"

# Helper functions
log_section() {
  echo -e "\n${BLUE}═══════════════════════════════════════════${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}═══════════════════════════════════════════${NC}\n"
}

log_success() {
  echo -e "${GREEN}✓ $1${NC}"
}

log_error() {
  echo -e "${RED}✗ $1${NC}"
}

log_info() {
  echo -e "${YELLOW}ℹ $1${NC}"
}

# Test 1: Server health check
log_section "Test 1: Server Health Check"
if curl -s http://localhost:3000 > /dev/null 2>&1; then
  log_success "Server is running on http://localhost:3000"
else
  log_error "Server is not responding on http://localhost:3000"
  exit 1
fi

# Test 2: Unauthorized cron access (no secret)
log_section "Test 2: Unauthorized Access (No Secret)"
RESPONSE=$(curl -s -w "\n%{http_code}" "$CRON_URL")
STATUS=$(echo "$RESPONSE" | tail -1)
if [ "$STATUS" = "401" ]; then
  log_success "Correctly rejected request without secret (HTTP 401)"
else
  log_error "Expected 401, got $STATUS"
fi

# Test 3: Unauthorized with wrong secret
log_section "Test 3: Unauthorized Access (Wrong Secret)"
RESPONSE=$(curl -s -w "\n%{http_code}" "$CRON_URL?secret=wrong-secret")
STATUS=$(echo "$RESPONSE" | tail -1)
if [ "$STATUS" = "401" ]; then
  log_success "Correctly rejected request with wrong secret (HTTP 401)"
else
  log_error "Expected 401, got $STATUS"
fi

# Test 4: Authorized cron scan with correct secret
log_section "Test 4: Full Cron Scan (Authorized)"
log_info "Running full pipeline: discover → snapshot → diff → score → alert"
START_TIME=$(date +%s%N)

RESPONSE=$(curl -s -X GET "$CRON_URL?secret=$CRON_SECRET")
STATUS=$(echo "$RESPONSE" | jq -r '.message // "error"' 2>/dev/null)

END_TIME=$(date +%s%N)
ELAPSED=$(( (END_TIME - START_TIME) / 1000000 ))

if echo "$RESPONSE" | jq . > /dev/null 2>&1; then
  log_success "Response is valid JSON"

  SUMMARY=$(echo "$RESPONSE" | jq '.summary' 2>/dev/null)
  if [ -n "$SUMMARY" ]; then
    TOTAL=$(echo "$RESPONSE" | jq '.summary.total' 2>/dev/null)
    SUCCESSFUL=$(echo "$RESPONSE" | jq '.summary.successful' 2>/dev/null)
    FAILED=$(echo "$RESPONSE" | jq '.summary.failed' 2>/dev/null)
    DURATION=$(echo "$RESPONSE" | jq '.summary.totalDuration' 2>/dev/null)

    log_success "Scan completed in ${ELAPSED}ms (server reported: ${DURATION}ms)"
    log_success "Domains processed: $TOTAL (Success: $SUCCESSFUL, Failed: $FAILED)"

    if [ "$TOTAL" -gt 0 ]; then
      log_success "Full pipeline executed for at least 1 domain"
    fi
  fi
else
  log_error "Response is not valid JSON"
  echo "$RESPONSE"
fi

# Test 5: Database verification
log_section "Test 5: Database Verification"
export PGPASSWORD=postgres

# Count assets
ASSET_COUNT=$(psql -U postgres -h localhost -p 5434 -d sightline -t -c "SELECT COUNT(*) FROM assets;" 2>/dev/null | xargs)
log_info "Assets in database: $ASSET_COUNT"

# Count findings
FINDING_COUNT=$(psql -U postgres -h localhost -p 5434 -d sightline -t -c "SELECT COUNT(*) FROM findings;" 2>/dev/null | xargs)
log_info "Findings in database: $FINDING_COUNT"

# Count scans
SCAN_COUNT=$(psql -U postgres -h localhost -p 5434 -d sightline -t -c "SELECT COUNT(*) FROM scans;" 2>/dev/null | xargs)
log_info "Scans in database: $SCAN_COUNT"

# Count snapshots
SNAPSHOT_COUNT=$(psql -U postgres -h localhost -p 5434 -d sightline -t -c "SELECT COUNT(*) FROM snapshots;" 2>/dev/null | xargs)
log_info "Snapshots in database: $SNAPSHOT_COUNT"

if [ "$SCAN_COUNT" -gt 0 ]; then
  log_success "Scans were recorded in the database"
fi

# Test 6: Full response inspection
log_section "Test 6: Full Response Details"
log_info "Running another scan and displaying detailed results..."
FULL_RESPONSE=$(curl -s -X GET "$CRON_URL?secret=$CRON_SECRET")
echo "$FULL_RESPONSE" | jq . 2>/dev/null | head -100

# Test 7: Performance check
log_section "Test 7: Performance Check"
log_info "Running 3 sequential scans to measure consistency..."
for i in 1 2 3; do
  START=$(date +%s%N)
  curl -s -X GET "$CRON_URL?secret=$CRON_SECRET" > /dev/null
  END=$(date +%s%N)
  DURATION=$(( (END - START) / 1000000 ))
  log_info "Scan $i completed in ${DURATION}ms"
done

# Summary
log_section "Test Summary"
log_success "All tests completed!"
log_info "Server: http://localhost:3000"
log_info "Cron endpoint: $CRON_URL"
log_info "Database: postgresql://postgres:postgres@localhost:5434/sightline"
log_info "Test data available - check database for results"

echo ""
