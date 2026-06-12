import { query } from '@/lib/db/client';
import { discoverAssets } from '@/lib/recon/discover';
import { snapshotAllAssets } from '@/lib/recon/snapshot';
import { diffAllAssets } from '@/lib/recon/diff';
import { scoreFindings } from '@/lib/recon/score';
import { alertNewFindings } from '@/lib/recon/alert';

interface ScanResult {
  domain: string;
  status: 'success' | 'error';
  duration: number;
  error?: string;
  steps?: {
    discover?: number;
    snapshot?: number;
    diff?: number;
    score?: number;
    alert?: number;
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get('secret');

  if (secret !== process.env.CRON_SECRET) {
    console.warn('[cron] Unauthorized access attempt');
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const startTime = Date.now();
  console.log('[cron] ✓ Starting daily re-scan');

  const results: ScanResult[] = [];

  try {
    const domains = await query<any>(
      'SELECT id, org_id, root_domain FROM domains WHERE verified = true'
    );

    console.log(`[cron] Found ${domains.length} verified domains`);

    for (const domain of domains) {
      const domainStartTime = Date.now();
      const domainResult: ScanResult = {
        domain: domain.root_domain,
        status: 'success',
        duration: 0,
        steps: {},
      };

      try {
        console.log(`[cron] Processing: ${domain.root_domain} (org: ${domain.org_id})`);

        let stepStart = Date.now();
        await discoverAssets(domain.org_id, domain.id, domain.root_domain);
        domainResult.steps!.discover = Date.now() - stepStart;
        console.log(`  ✓ discover (${domainResult.steps!.discover}ms)`);

        stepStart = Date.now();
        await snapshotAllAssets(domain.org_id, domain.id);
        domainResult.steps!.snapshot = Date.now() - stepStart;
        console.log(`  ✓ snapshot (${domainResult.steps!.snapshot}ms)`);

        stepStart = Date.now();
        await diffAllAssets(domain.org_id, domain.id);
        domainResult.steps!.diff = Date.now() - stepStart;
        console.log(`  ✓ diff (${domainResult.steps!.diff}ms)`);

        stepStart = Date.now();
        await scoreFindings(domain.org_id, domain.id);
        domainResult.steps!.score = Date.now() - stepStart;
        console.log(`  ✓ score (${domainResult.steps!.score}ms)`);

        stepStart = Date.now();
        await alertNewFindings(domain.org_id, domain.id);
        domainResult.steps!.alert = Date.now() - stepStart;
        console.log(`  ✓ alert (${domainResult.steps!.alert}ms)`);

        domainResult.duration = Date.now() - domainStartTime;
        console.log(`[cron] ✓ Completed ${domain.root_domain} (${domainResult.duration}ms total)`);
      } catch (err: any) {
        domainResult.status = 'error';
        domainResult.error = err?.message || String(err);
        domainResult.duration = Date.now() - domainStartTime;
        console.error(`[cron] ✗ Error scanning ${domain.root_domain}:`, err);
      }

      results.push(domainResult);
    }

    const totalDuration = Date.now() - startTime;
    const successful = results.filter((r) => r.status === 'success').length;
    const failed = results.filter((r) => r.status === 'error').length;

    console.log(
      `[cron] ✓ Scan completed: ${successful}/${results.length} successful in ${totalDuration}ms`
    );

    return Response.json(
      {
        message: 'Cron scan completed',
        timestamp: new Date().toISOString(),
        summary: {
          total: results.length,
          successful,
          failed,
          totalDuration,
        },
        results,
      },
      { status: 200 }
    );
  } catch (err: any) {
    const totalDuration = Date.now() - startTime;
    console.error('[cron] Fatal error:', err);
    return Response.json(
      {
        error: err?.message || 'Unknown error',
        timestamp: new Date().toISOString(),
        duration: totalDuration,
        scannedDomains: results,
      },
      { status: 500 }
    );
  }
}
