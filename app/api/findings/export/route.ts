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
  const format = searchParams.get('format') || 'json';

  try {
    const findings = await query<any>(
      `SELECT f.id, f.kind, f.severity, f.title, f.status, f.created_at, f.updated_at,
              a.hostname, d.root_domain
       FROM findings f
       JOIN assets a ON f.asset_id = a.id
       JOIN domains d ON a.domain_id = d.id
       WHERE f.org_id = $1
       ORDER BY f.created_at DESC`,
      [orgId]
    );

    if (format === 'csv') {
      const headers = ['ID', 'Domain', 'Hostname', 'Finding', 'Severity', 'Status', 'Date'];
      const rows = findings.map((f) => [
        f.id,
        f.root_domain,
        f.hostname,
        f.title,
        f.severity,
        f.status,
        new Date(f.created_at).toISOString().split('T')[0],
      ]);

      const csv = [
        headers.join(','),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
      ].join('\n');

      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="findings.csv"',
        },
      });
    } else {
      return Response.json(findings);
    }
  } catch (err: any) {
    console.error('[api/findings/export] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
