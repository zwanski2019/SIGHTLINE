import { getServerSession } from 'next-auth/next';
import { handler } from '@/lib/auth';
import { query, exec } from '@/lib/db/client';
import { discoverAssets } from '@/lib/recon/discover';
import { snapshotAllAssets } from '@/lib/recon/snapshot';
import { diffAllAssets } from '@/lib/recon/diff';
import { scoreFindings } from '@/lib/recon/score';
import { alertNewFindings } from '@/lib/recon/alert';

export async function POST(req: Request) {
  const session = await getServerSession(handler);
  if (!session?.user?.org_id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { domain_id } = await req.json();

  try {
    const domain = await query<any>(
      'SELECT * FROM domains WHERE id = $1 AND org_id = $2',
      [domain_id, session.user.org_id]
    );

    if (domain.length === 0 || !domain[0].verified) {
      return Response.json({ error: 'Domain not found or not verified' }, { status: 400 });
    }

    const d = domain[0];

    const scanRun = await query<any>(
      `UPDATE scan_runs SET status = 'running', started_at = now()
       WHERE domain_id = $1 AND status = 'running' RETURNING id`,
      [domain_id]
    );

    if (scanRun.length === 0) {
      await query(
        `INSERT INTO scan_runs (org_id, domain_id, status) VALUES ($1, $2, $3)`,
        [session.user.org_id, domain_id, 'running']
      );
    }

    const stats = {
      assets_discovered: 0,
      assets_snapshotted: 0,
      findings_created: 0,
    };

    // Orchestrate scan
    try {
      stats.assets_discovered = await discoverAssets(session.user.org_id, domain_id, d.root_domain);
      stats.assets_snapshotted = await snapshotAllAssets(session.user.org_id, domain_id);
      await diffAllAssets(session.user.org_id, domain_id);
      await scoreFindings(session.user.org_id, domain_id);
      await alertNewFindings(session.user.org_id, domain_id);

      const findingsResult = await query<any>(
        `SELECT COUNT(*) as count FROM findings WHERE org_id = $1 AND domain_id = (SELECT id FROM domains WHERE id = $2)`,
        [session.user.org_id, domain_id]
      );
      stats.findings_created = parseInt(findingsResult[0]?.count || '0');
    } catch (err) {
      console.error('[scan] Recon error:', err);
      await exec(
        `UPDATE scan_runs SET status = 'failed', finished_at = now() WHERE domain_id = $1 AND status = 'running'`,
        [domain_id]
      );
      throw err;
    }

    await exec(
      `UPDATE scan_runs SET status = 'done', finished_at = now(), stats = $1 WHERE domain_id = $2 AND status = 'running'`,
      [JSON.stringify(stats), domain_id]
    );

    return Response.json({
      message: 'Scan completed',
      stats,
    });
  } catch (err: any) {
    console.error('[scan] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
