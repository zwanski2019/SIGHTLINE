import { query, exec } from '../db/client';

interface CtEntry {
  name_value: string;
  issuer_ca_id: number;
  min_cert_id: number;
  max_cert_id: number;
  min_certs_seen: number;
  max_certs_seen: number;
}

async function queryCTLogs(domain: string): Promise<Set<string>> {
  const hostnames = new Set<string>();
  try {
    const url = `https://crt.sh/?q=%25.${domain}&output=json`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      console.log('[discover] CT logs unavailable, retrying...');
      return hostnames;
    }

    const entries: CtEntry[] = await res.json();
    for (const entry of entries) {
      const names = entry.name_value.split('\n');
      for (const name of names) {
        const clean = name.trim().toLowerCase();
        if (clean && clean.includes(domain)) {
          hostnames.add(clean);
        }
      }
    }
  } catch (err) {
    console.error('[discover] CT logs error:', err);
  }

  hostnames.add(domain);
  return hostnames;
}

async function resolveHostname(hostname: string): Promise<string | null> {
  try {
    const url = `https://cloudflare-dns.com/dns-query?name=${hostname}&type=A`;
    const res = await fetch(url, {
      headers: { 'Accept': 'application/dns-json' },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;

    const data: any = await res.json();
    if (data.Answer && data.Answer.length > 0) {
      return data.Answer[0].data;
    }
  } catch (err) {
    console.error('[discover] DNS lookup error:', err);
  }

  return null;
}

export async function discoverAssets(
  orgId: string,
  domainId: string,
  rootDomain: string
) {
  console.log(`[discover] Starting discovery for ${rootDomain}`);

  const hostnames = await queryCTLogs(rootDomain);
  const assetCount = hostnames.size;

  for (const hostname of hostnames) {
    const ip = await resolveHostname(hostname);
    const assetType = hostname === rootDomain ? 'apex' : 'subdomain';

    try {
      await query(
        `INSERT INTO assets (org_id, domain_id, hostname, ip, asset_type, is_active, last_seen)
         VALUES ($1, $2, $3, $4, $5, $6, now())
         ON CONFLICT (domain_id, hostname) DO UPDATE SET last_seen = now()`,
        [orgId, domainId, hostname, ip, assetType, true]
      );
    } catch (err) {
      console.error('[discover] Asset insert error:', err);
    }
  }

  console.log(`[discover] ✓ Discovered ${assetCount} assets`);
  return assetCount;
}
