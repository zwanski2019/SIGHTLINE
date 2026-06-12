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
    const schedules = await query<any>(
      `SELECT id, frequency, enabled, created_at FROM scan_schedules WHERE org_id = $1`,
      [orgId]
    );

    return Response.json({
      schedules: schedules.length > 0 ? schedules : [{ frequency: 'daily', enabled: true }],
    });
  } catch (err: any) {
    console.error('[api/scan-schedule] Error:', err);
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
    const { frequency, enabled } = await req.json();

    if (!['hourly', 'daily', 'weekly', 'monthly'].includes(frequency)) {
      return Response.json({ error: 'Invalid frequency' }, { status: 400 });
    }

    const existing = await query(
      `SELECT id FROM scan_schedules WHERE org_id = $1 LIMIT 1`,
      [orgId]
    );

    if (existing.length > 0) {
      await query(
        `UPDATE scan_schedules SET frequency = $1, enabled = $2 WHERE org_id = $3`,
        [frequency, enabled, orgId]
      );
    } else {
      await query(
        `INSERT INTO scan_schedules (org_id, frequency, enabled) VALUES ($1, $2, $3)`,
        [orgId, frequency, enabled]
      );
    }

    return Response.json({ message: 'Schedule updated', frequency, enabled });
  } catch (err: any) {
    console.error('[api/scan-schedule] Post error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
