import { query } from '@/lib/db/client';
import { discoverAssets } from '@/lib/recon/discover';
import { snapshotAllAssets } from '@/lib/recon/snapshot';
import { diffAllAssets } from '@/lib/recon/diff';
import { scoreFindings } from '@/lib/recon/score';
import { alertNewFindings } from '@/lib/recon/alert';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get('secret');

  if (secret !== process.env.CRON_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  console.log('[cron] Starting daily re-scan');

  try {
    const domains = await query<any>(
      'SELECT id, org_id, root_domain FROM domains WHERE verified = true'
    );

    let totalScanned = 0;
    for (const domain of domains) {
      try {
        await discoverAssets(domain.org_id, domain.id, domain.root_domain);
        await snapshotAllAssets(domain.org_id, domain.id);
        await diffAllAssets(domain.org_id, domain.id);
        await scoreFindings(domain.org_id, domain.id);
        await alertNewFindings(domain.org_id, domain.id);
        totalScanned++;
      } catch (err) {
        console.error(`[cron] Error scanning ${domain.root_domain}:`, err);
      }
    }

    console.log(`[cron] ✓ Completed: ${totalScanned} domains`);
    return Response.json({
      message: 'Cron scan completed',
      domainsScanned: totalScanned,
    });
  } catch (err: any) {
    console.error('[cron] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
