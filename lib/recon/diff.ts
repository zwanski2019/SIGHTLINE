import { query, exec } from '../db/client';

export async function diffSnapshots(
  orgId: string,
  assetId: string,
  rootDomain: string
) {
  const snapshots = await query<any>(
    `SELECT * FROM snapshots WHERE asset_id = $1 ORDER BY captured_at DESC LIMIT 2`,
    [assetId]
  );

  if (snapshots.length < 2) {
    return;
  }

  const [latest, previous] = snapshots;

  const changes = [];

  if (latest.http_status !== previous.http_status) {
    changes.push({
      type: 'status_change',
      before: previous.http_status,
      after: latest.http_status,
    });
  }

  if (JSON.stringify(latest.tech) !== JSON.stringify(previous.tech)) {
    changes.push({
      type: 'tech_change',
      before: previous.tech,
      after: latest.tech,
    });
  }

  if (latest.tls_not_after !== previous.tls_not_after) {
    changes.push({
      type: 'cert_change',
      before: previous.tls_not_after,
      after: latest.tls_not_after,
    });
  }

  for (const change of changes) {
    try {
      await query(
        `INSERT INTO change_events (org_id, asset_id, event_type, before, after)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orgId,
          assetId,
          change.type,
          JSON.stringify(change.before),
          JSON.stringify(change.after),
        ]
      );
    } catch (err) {
      console.error('[diff] Insert error:', err);
    }
  }
}

export async function diffAllAssets(orgId: string, domainId: string) {
  const assets = await query<any>(
    'SELECT id FROM assets WHERE org_id = $1 AND domain_id = $2 AND is_active = true',
    [orgId, domainId]
  );

  const domain = await query<any>(
    'SELECT root_domain FROM domains WHERE id = $1',
    [domainId]
  );

  const rootDomain = domain[0]?.root_domain || '';

  for (const asset of assets) {
    await diffSnapshots(orgId, asset.id, rootDomain);
  }
}
