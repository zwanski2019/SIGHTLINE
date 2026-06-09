import { getServerSession } from 'next-auth/next';
import { handler } from '@/lib/auth';
import { query, exec } from '@/lib/db/client';

async function verifyDnsTxt(domain: string, token: string): Promise<boolean> {
  try {
    const url = `https://cloudflare-dns.com/dns-query?name=_sightline.${domain}&type=TXT`;
    const res = await fetch(url, {
      headers: { 'Accept': 'application/dns-json' },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return false;

    const data: any = await res.json();
    if (!data.Answer) return false;

    for (const answer of data.Answer) {
      if (answer.type === 16 && answer.data) {
        const txtValue = answer.data.replace(/"/g, '');
        if (txtValue === token) {
          return true;
        }
      }
    }

    return false;
  } catch (err) {
    console.error('[verify] DNS lookup failed:', err);
    return false;
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(handler);
  if (!session?.user?.org_id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { token } = await req.json();

    const domains = await query(
      'SELECT * FROM domains WHERE id = $1 AND org_id = $2',
      [params.id, session.user.org_id]
    );

    if (domains.length === 0) {
      return Response.json({ error: 'Domain not found' }, { status: 404 });
    }

    const domain = domains[0];

    if (domain.verified) {
      return Response.json({ error: 'Domain already verified' }, { status: 400 });
    }

    const isValid = await verifyDnsTxt(domain.root_domain, token);

    if (!isValid) {
      return Response.json(
        { error: 'TXT record not found or invalid' },
        { status: 400 }
      );
    }

    // Mark as verified and trigger a scan
    await exec(
      'UPDATE domains SET verified = true, verified_at = now() WHERE id = $1',
      [params.id]
    );

    // Create a scan run
    const scanRun = await query(
      `INSERT INTO scan_runs (org_id, domain_id, status) VALUES ($1, $2, $3) RETURNING id`,
      [session.user.org_id, params.id, 'running']
    );

    return Response.json({
      message: 'Domain verified successfully',
      scan_run_id: scanRun[0].id,
    });
  } catch (err: any) {
    console.error('[verify] Error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
