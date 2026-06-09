import { query, exec } from '../db/client';

export async function alertNewFindings(orgId: string, domainId: string) {
  const findings = await query<any>(
    `SELECT f.id, f.title, f.severity, a.hostname FROM findings f
     JOIN assets a ON f.asset_id = a.id
     WHERE f.org_id = $1 AND a.domain_id = $2 AND f.status = 'open' AND f.first_seen > now() - interval '1 hour'`,
    [orgId, domainId]
  );

  for (const finding of findings) {
    const users = await query<any>(
      'SELECT email FROM users WHERE org_id = $1',
      [orgId]
    );

    for (const user of users) {
      try {
        await query(
          `INSERT INTO alerts (org_id, channel, target, finding_id, status)
           VALUES ($1, $2, $3, $4, $5)`,
          [orgId, 'email', user.email, finding.id, 'pending']
        );

        console.log(`[alert] Queued email to ${user.email} for ${finding.title}`);
      } catch (err) {
        console.error('[alert] Insert error:', err);
      }
    }
  }
}

export async function processAlerts() {
  const pendingAlerts = await query<any>(
    `SELECT id, target, finding_id FROM alerts WHERE status = 'pending' LIMIT 100`,
    []
  );

  for (const alert of pendingAlerts) {
    try {
      await sendEmailAlert(alert.target);
      await exec('UPDATE alerts SET status = $1, sent_at = now() WHERE id = $2', ['sent', alert.id]);
      console.log(`[alert] ✓ Sent to ${alert.target}`);
    } catch (err) {
      await exec('UPDATE alerts SET status = $1 WHERE id = $2', ['failed', alert.id]);
      console.error('[alert] Send failed:', err);
    }
  }
}

async function sendEmailAlert(email: string) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[alert] Mock send to ${email} (no RESEND_API_KEY)`);
    return;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'alerts@sightline.app',
      to: email,
      subject: '[SIGHTLINE] New Finding Detected',
      html: '<p>A new security finding has been detected on your monitored assets. Log in to SIGHTLINE to review.</p>',
    }),
  });

  if (!res.ok) {
    throw new Error('Email send failed');
  }
}
