import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db/client';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;

  try {
    const assets = await query<any>(
      `SELECT
        a.id, a.hostname, a.ip, a.asset_type, a.is_active,
        d.root_domain,
        COUNT(DISTINCT s.id) as snapshot_count,
        COUNT(DISTINCT f.id) as finding_count,
        MAX(s.created_at) as last_snapshot
       FROM assets a
       JOIN domains d ON a.domain_id = d.id
       LEFT JOIN snapshots s ON a.id = s.asset_id
       LEFT JOIN findings f ON a.id = f.asset_id
       WHERE a.org_id = $1
       GROUP BY a.id, a.hostname, a.ip, a.asset_type, a.is_active, d.root_domain
       ORDER BY a.created_at DESC`,
      [orgId]
    );

    return Response.json({ assets, total: assets.length });
  } catch (err: any) {
    console.error('[api/assets] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
