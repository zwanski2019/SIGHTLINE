import { query } from '../db/client';

export async function scoreFindings(orgId: string, domainId: string) {
  const assets = await query<any>(
    'SELECT id, hostname FROM assets WHERE org_id = $1 AND domain_id = $2',
    [orgId, domainId]
  );

  for (const asset of assets) {
    await scoreAsset(orgId, asset.id, asset.hostname);
  }
}

async function scoreAsset(orgId: string, assetId: string, hostname: string) {
  const snapshots = await query<any>(
    'SELECT * FROM snapshots WHERE asset_id = $1 ORDER BY captured_at DESC LIMIT 1',
    [assetId]
  );

  if (snapshots.length === 0) return;

  const snapshot = snapshots[0];

  // Rule 1: TLS certificate expiration
  if (snapshot.tls_not_after) {
    const now = new Date();
    const notAfter = new Date(snapshot.tls_not_after);
    const daysUntilExpiry = (notAfter.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

    if (daysUntilExpiry < 0) {
      await createOrUpdateFinding(orgId, assetId, 'cert_expiring', 'high', 'Certificate is expired', `Certificate expired ${Math.abs(Math.floor(daysUntilExpiry))} days ago`);
    } else if (daysUntilExpiry < 14) {
      await createOrUpdateFinding(orgId, assetId, 'cert_expiring', 'high', 'Certificate expires soon', `Certificate expires in ${Math.floor(daysUntilExpiry)} days`);
    } else if (daysUntilExpiry < 30) {
      await createOrUpdateFinding(orgId, assetId, 'cert_expiring', 'medium', 'Certificate expires soon', `Certificate expires in ${Math.floor(daysUntilExpiry)} days`);
    }
  }

  // Rule 2: Missing security headers
  const headers = snapshot.headers || {};
  if (!headers['strict-transport-security'] && snapshot.http_status === 200) {
    await createOrUpdateFinding(orgId, assetId, 'missing_security_header', 'low', 'Missing HSTS header', 'Add Strict-Transport-Security header');
  }

  if (!headers['content-security-policy'] && snapshot.http_status === 200) {
    await createOrUpdateFinding(orgId, assetId, 'missing_security_header', 'low', 'Missing CSP header', 'Add Content-Security-Policy header');
  }

  // Rule 3: Exposed service (staging, admin, etc)
  const dangerousPatterns = ['staging', 'dev', 'test', 'admin', 'internal', 'old'];
  const isExposed = dangerousPatterns.some(pattern => hostname.toLowerCase().includes(pattern));

  if (isExposed && snapshot.http_status === 200) {
    await createOrUpdateFinding(orgId, assetId, 'exposed_service', 'medium', 'Potentially exposed service', `Hostname contains '${dangerousPatterns.find(p => hostname.includes(p))}' pattern and responds to requests`);
  }
}

async function createOrUpdateFinding(
  orgId: string,
  assetId: string,
  kind: string,
  severity: string,
  title: string,
  detail: string
) {
  try {
    const existing = await query<any>(
      'SELECT id FROM findings WHERE org_id = $1 AND asset_id = $2 AND kind = $3 AND status = $4',
      [orgId, assetId, kind, 'open']
    );

    if (existing.length > 0) {
      await query(
        'UPDATE findings SET last_seen = now() WHERE id = $1',
        [existing[0].id]
      );
    } else {
      await query(
        `INSERT INTO findings (org_id, asset_id, kind, severity, title, detail, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [orgId, assetId, kind, severity, title, detail, 'open']
      );
    }
  } catch (err) {
    console.error('[score] Finding insert error:', err);
  }
}
