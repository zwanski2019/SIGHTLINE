import { query } from '../db/client';
import tls from 'node:tls';

interface SnapshotData {
  http_status: number | null;
  server_header: string | null;
  tech: Record<string, any>;
  tls_issuer: string | null;
  tls_not_after: Date | null;
  headers: Record<string, any>;
  raw: Record<string, any>;
}

async function getTlsCert(hostname: string): Promise<{ issuer: string | null; notAfter: Date | null }> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      443,
      hostname,
      { servername: hostname },
      function () {
        try {
          const cert = socket.getPeerCertificate(false);
          socket.destroy();

          if (cert) {
            const issuer = cert.issuer?.O || null;
            const notAfter = cert.valid_to ? new Date(cert.valid_to) : null;
            resolve({ issuer, notAfter });
          } else {
            resolve({ issuer: null, notAfter: null });
          }
        } catch (err) {
          resolve({ issuer: null, notAfter: null });
        }
      }
    );

    socket.on('error', () => {
      resolve({ issuer: null, notAfter: null });
    });

    setTimeout(() => {
      socket.destroy();
      resolve({ issuer: null, notAfter: null });
    }, 3000);
  });
}

async function fetchHttpMetadata(
  hostname: string
): Promise<{ status: number | null; headers: Record<string, any>; serverHeader: string | null }> {
  try {
    const res = await fetch(`https://${hostname}`, {
      method: 'HEAD',
      signal: AbortSignal.timeout(5000),
      redirect: 'follow',
    });

    const headers: Record<string, any> = {};
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });

    return {
      status: res.status,
      headers,
      serverHeader: res.headers.get('server'),
    };
  } catch (err) {
    console.error('[snapshot] HTTP fetch error:', err);
    return { status: null, headers: {}, serverHeader: null };
  }
}

function inferTech(headers: Record<string, any>): Record<string, any> {
  const tech: Record<string, any> = {};

  const server = headers['server'] || '';
  if (server.includes('nginx')) tech.server = 'nginx';
  else if (server.includes('Apache')) tech.server = 'Apache';
  else if (server.includes('Express')) tech.server = 'Express';

  if (headers['x-powered-by']) tech.framework = headers['x-powered-by'];
  if (server.includes('Next.js')) tech.framework = 'Next.js';

  return tech;
}

export async function takeSnapshot(
  orgId: string,
  assetId: string,
  hostname: string
): Promise<SnapshotData | null> {
  console.log(`[snapshot] Scanning ${hostname}`);

  const [http, tls_cert] = await Promise.all([
    fetchHttpMetadata(hostname),
    getTlsCert(hostname),
  ]);

  const tech = inferTech(http.headers);
  const securityHeaders = {
    'strict-transport-security': http.headers['strict-transport-security'],
    'content-security-policy': http.headers['content-security-policy'],
    'x-frame-options': http.headers['x-frame-options'],
    'x-content-type-options': http.headers['x-content-type-options'],
  };

  const snapshot: SnapshotData = {
    http_status: http.status,
    server_header: http.serverHeader,
    tech,
    tls_issuer: tls_cert.issuer,
    tls_not_after: tls_cert.notAfter,
    headers: securityHeaders,
    raw: { ...http.headers },
  };

  try {
    await query(
      `INSERT INTO snapshots (org_id, asset_id, http_status, server_header, tech, tls_issuer, tls_not_after, headers, raw)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        orgId,
        assetId,
        snapshot.http_status,
        snapshot.server_header,
        JSON.stringify(snapshot.tech),
        snapshot.tls_issuer,
        snapshot.tls_not_after,
        JSON.stringify(snapshot.headers),
        JSON.stringify(snapshot.raw),
      ]
    );
  } catch (err) {
    console.error('[snapshot] Insert error:', err);
  }

  return snapshot;
}

export async function snapshotAllAssets(
  orgId: string,
  domainId: string
): Promise<number> {
  const assets = await query<any>(
    'SELECT id, hostname FROM assets WHERE org_id = $1 AND domain_id = $2 AND is_active = true',
    [orgId, domainId]
  );

  let count = 0;
  for (const asset of assets) {
    const result = await takeSnapshot(orgId, asset.id, asset.hostname);
    if (result) count++;
  }

  return count;
}
