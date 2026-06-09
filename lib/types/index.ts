// Domain models derived from schema
export interface Org {
  id: string;
  name: string;
  plan: 'free' | 'pro' | 'enterprise';
  created_at: Date;
}

export interface User {
  id: string;
  org_id: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'editor' | 'viewer';
  created_at: Date;
}

export interface Domain {
  id: string;
  org_id: string;
  root_domain: string;
  verification_token: string;
  verified: boolean;
  verified_at: Date | null;
  created_at: Date;
}

export interface Asset {
  id: string;
  org_id: string;
  domain_id: string;
  hostname: string;
  ip: string | null;
  asset_type: 'subdomain' | 'apex' | 'service';
  is_active: boolean;
  first_seen: Date;
  last_seen: Date;
}

export interface Snapshot {
  id: string;
  org_id: string;
  asset_id: string;
  captured_at: Date;
  http_status: number | null;
  server_header: string | null;
  tech: Record<string, any> | null;
  tls_issuer: string | null;
  tls_not_after: Date | null;
  headers: Record<string, any> | null;
  raw: Record<string, any> | null;
}

export interface Finding {
  id: string;
  org_id: string;
  asset_id: string | null;
  kind: 'cert_expiring' | 'new_asset' | 'missing_security_header' | 'exposed_service' | 'tech_change';
  severity: 'info' | 'low' | 'medium' | 'high';
  title: string;
  detail: string | null;
  status: 'open' | 'acknowledged' | 'resolved';
  first_seen: Date;
  last_seen: Date;
}

export interface ChangeEvent {
  id: string;
  org_id: string;
  asset_id: string | null;
  event_type: 'asset_added' | 'asset_removed' | 'status_change' | 'tech_change' | 'cert_change';
  before: Record<string, any> | null;
  after: Record<string, any> | null;
  created_at: Date;
}

export interface Alert {
  id: string;
  org_id: string;
  channel: 'email' | 'webhook';
  target: string;
  finding_id: string | null;
  status: 'pending' | 'sent' | 'failed';
  sent_at: Date | null;
}

export interface ScanRun {
  id: string;
  org_id: string;
  domain_id: string;
  status: 'running' | 'done' | 'failed';
  stats: Record<string, any> | null;
  started_at: Date;
  finished_at: Date | null;
}

export interface Session {
  id: string;
  user_id: string;
  session_token: string;
  expires: Date;
  created_at: Date;
}
