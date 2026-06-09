import { getServerSession } from 'next-auth/next';
import { handler } from '@/lib/auth';
import { query, exec } from '@/lib/db/client';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: Request) {
  const session = await getServerSession(handler);
  if (!session?.user?.org_id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const domains = await query(
      'SELECT * FROM domains WHERE org_id = $1 ORDER BY created_at DESC',
      [session.user.org_id]
    );
    return Response.json({ domains });
  } catch (err: any) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(handler);
  if (!session?.user?.org_id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { root_domain } = await req.json();

    if (!root_domain || typeof root_domain !== 'string') {
      return Response.json({ error: 'root_domain is required' }, { status: 400 });
    }

    const token = uuidv4();

    const result = await query(
      `INSERT INTO domains (org_id, root_domain, verification_token, verified)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [session.user.org_id, root_domain, token, false]
    );

    return Response.json(result[0], { status: 201 });
  } catch (err: any) {
    if (err.message.includes('duplicate')) {
      return Response.json({ error: 'Domain already added' }, { status: 400 });
    }
    return Response.json({ error: err.message }, { status: 500 });
  }
}
