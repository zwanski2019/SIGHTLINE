-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Organizations
CREATE TABLE orgs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  plan        TEXT NOT NULL DEFAULT 'free',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users (org-scoped)
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id        UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'admin', -- admin, editor, viewer
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, email)
);
CREATE INDEX idx_users_org ON users(org_id);

-- Domains (verified root domains)
CREATE TABLE domains (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id             UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  root_domain        TEXT NOT NULL,
  verification_token TEXT NOT NULL,
  verified           BOOLEAN NOT NULL DEFAULT false,
  verified_at        TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, root_domain)
);
CREATE INDEX idx_domains_org ON domains(org_id);

-- Assets (discovered hosts)
CREATE TABLE assets (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id      UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  domain_id   UUID NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  hostname    TEXT NOT NULL,
  ip          TEXT,
  asset_type  TEXT NOT NULL DEFAULT 'subdomain', -- subdomain | apex | service
  is_active   BOOLEAN NOT NULL DEFAULT true,
  first_seen  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(domain_id, hostname)
);
CREATE INDEX idx_assets_org ON assets(org_id);
CREATE INDEX idx_assets_domain ON assets(domain_id);

-- Snapshots (point-in-time HTTP/TLS state)
CREATE TABLE snapshots (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id        UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  asset_id      UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  captured_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  http_status   INT,
  server_header TEXT,
  tech          JSONB, -- inferred tech stack
  tls_issuer    TEXT,
  tls_not_after TIMESTAMPTZ,
  headers       JSONB, -- security headers
  raw           JSONB  -- full recon payload
);
CREATE INDEX idx_snapshots_asset ON snapshots(asset_id, captured_at DESC);

-- Findings (security issues)
CREATE TABLE findings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id      UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  asset_id    UUID REFERENCES assets(id) ON DELETE SET NULL,
  kind        TEXT NOT NULL, -- cert_expiring | new_asset | missing_security_header | exposed_service | tech_change
  severity    TEXT NOT NULL, -- info | low | medium | high
  title       TEXT NOT NULL,
  detail      TEXT,
  status      TEXT NOT NULL DEFAULT 'open', -- open | acknowledged | resolved
  first_seen  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_findings_org ON findings(org_id, status, severity);

-- Change Events (snapshots → changes)
CREATE TABLE change_events (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id      UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  asset_id    UUID REFERENCES assets(id) ON DELETE SET NULL,
  event_type  TEXT NOT NULL, -- asset_added | asset_removed | status_change | tech_change | cert_change
  before      JSONB,
  after       JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_changes_org ON change_events(org_id, created_at DESC);

-- Alerts (email/webhook delivery)
CREATE TABLE alerts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id      UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  channel     TEXT NOT NULL, -- email | webhook
  target      TEXT NOT NULL,
  finding_id  UUID REFERENCES findings(id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'pending', -- pending | sent | failed
  sent_at     TIMESTAMPTZ
);
CREATE INDEX idx_alerts_org ON alerts(org_id);

-- Scan Runs
CREATE TABLE scan_runs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id      UUID NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  domain_id   UUID NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'running', -- running | done | failed
  stats       JSONB,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX idx_scan_runs_org ON scan_runs(org_id);

-- Sessions (NextAuth)
CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  expires       TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
