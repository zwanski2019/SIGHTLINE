import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db/client';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;
  const domainId = params.id;

  try {
    const { token } = await req.json();

    if (!token) {
      return Response.json({ error: 'Token required' }, { status: 400 });
    }

    const domains = await query<any>(
      `SELECT verification_token FROM domains WHERE id = $1 AND org_id = $2`,
      [domainId, orgId]
    );

    if (domains.length === 0) {
      return Response.json({ error: 'Domain not found' }, { status: 404 });
    }

    if (domains[0].verification_token !== token) {
      return Response.json({ error: 'Invalid token' }, { status: 400 });
    }

    await query(
      `UPDATE domains SET verified = true, verified_at = NOW() WHERE id = $1`,
      [domainId]
    );

    return Response.json({ message: 'Domain verified successfully' });
  } catch (err: any) {
    console.error('[api/domains/verify] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
