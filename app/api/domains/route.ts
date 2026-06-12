import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db/client';
import crypto from 'crypto';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;

  try {
    const domains = await query<any>(
      `SELECT
        id, root_domain, verified, verification_token, verified_at, created_at,
        (SELECT COUNT(*) FROM assets WHERE domain_id = domains.id) as asset_count,
        (SELECT COUNT(*) FROM findings WHERE org_id = domains.org_id AND asset_id IN (
          SELECT id FROM assets WHERE domain_id = domains.id
        )) as finding_count
       FROM domains
       WHERE org_id = $1
       ORDER BY verified DESC, created_at DESC`,
      [orgId]
    );

    return Response.json({ domains, total: domains.length });
  } catch (err: any) {
    console.error('[api/domains] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;

  try {
    const { rootDomain } = await req.json();

    if (!rootDomain || typeof rootDomain !== 'string') {
      return Response.json({ error: 'Invalid domain' }, { status: 400 });
    }

    const token = crypto.randomBytes(32).toString('hex');

    const result = await query<{ id: string }>(
      `INSERT INTO domains (org_id, root_domain, verification_token, verified)
       VALUES ($1, $2, $3, false) RETURNING id`,
      [orgId, rootDomain.toLowerCase(), token]
    );

    return Response.json(
      {
        message: 'Domain added. Verify with TXT record.',
        domain: {
          id: result[0].id,
          root_domain: rootDomain,
          verification_token: token,
          txt_record: `sightline-verify=${token}`,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('[api/domains] Post error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
