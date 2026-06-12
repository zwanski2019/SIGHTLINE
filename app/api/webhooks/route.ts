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
    const webhooks = await query<any>(
      `SELECT id, name, url, type, events, enabled, created_at 
       FROM webhooks WHERE org_id = $1 ORDER BY created_at DESC`,
      [orgId]
    );

    return Response.json({ webhooks, total: webhooks.length });
  } catch (err: any) {
    console.error('[api/webhooks] Error:', err);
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
    const { name, url, type, events } = await req.json();

    if (!name || !url || !type) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const result = await query<{ id: string }>(
      `INSERT INTO webhooks (org_id, name, url, type, events, enabled)
       VALUES ($1, $2, $3, $4, $5, true) RETURNING id`,
      [orgId, name, url, type, JSON.stringify(events || ['finding.new', 'finding.updated'])]
    );

    return Response.json(
      { message: 'Webhook created', webhook: { id: result[0].id } },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('[api/webhooks] Post error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const orgId = (session.user as any).org_id;

  try {
    const { searchParams } = new URL(req.url);
    const webhookId = searchParams.get('id');

    if (!webhookId) {
      return Response.json({ error: 'Webhook ID required' }, { status: 400 });
    }

    await query(`DELETE FROM webhooks WHERE id = $1 AND org_id = $2`, [webhookId, orgId]);

    return Response.json({ message: 'Webhook deleted' });
  } catch (err: any) {
    console.error('[api/webhooks] Delete error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
