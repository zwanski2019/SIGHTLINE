import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db/client';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;
  const { searchParams } = new URL(req.url);
  const severity = searchParams.get('severity');
  const status = searchParams.get('status');

  try {
    let sql = `
      SELECT
        f.id, f.kind, f.severity, f.title, f.status, f.created_at, f.updated_at,
        a.hostname, a.asset_type,
        d.root_domain
       FROM findings f
       JOIN assets a ON f.asset_id = a.id
       JOIN domains d ON a.domain_id = d.id
       WHERE f.org_id = $1
    `;

    const params: any[] = [orgId];

    if (severity) {
      sql += ` AND f.severity = $${params.length + 1}`;
      params.push(severity);
    }

    if (status) {
      sql += ` AND f.status = $${params.length + 1}`;
      params.push(status);
    }

    sql += ` ORDER BY f.created_at DESC`;

    const findings = await query<any>(sql, params);

    return Response.json({ findings, total: findings.length });
  } catch (err: any) {
    console.error('[api/findings] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;

  try {
    const { findingId, status } = await req.json();

    if (!findingId || !status) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await query(
      `UPDATE findings SET status = $1, updated_at = NOW() WHERE id = $2 AND org_id = $3`,
      [status, findingId, orgId]
    );

    return Response.json({ message: 'Finding updated' });
  } catch (err: any) {
    console.error('[api/findings] Update error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
