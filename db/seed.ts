import { query, exec, transaction } from '../lib/db/client';
import { Pool } from 'pg';

async function seed() {
  try {
    console.log('[seed] Starting seed process...');

    // Create demo org
    const orgResult = await query<{ id: string }>(
      `INSERT INTO orgs (name, plan) VALUES ($1, $2) RETURNING id`,
      ['Demo Org', 'free']
    );
    const orgId = orgResult[0].id;
    console.log('[seed] ✓ Created demo org:', orgId);

    // Create demo user
    const hashedPassword = '$2a$10$dummyhashfornow'; // Would be bcrypt hash in real scenario
    const userResult = await query<{ id: string }>(
      `INSERT INTO users (org_id, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id`,
      [orgId, 'demo@sightline.app', hashedPassword, 'admin']
    );
    const userId = userResult[0].id;
    console.log('[seed] ✓ Created demo user:', userId);

    // Create verified domain (zwanski.bio)
    const domainResult = await query<{ id: string }>(
      `INSERT INTO domains (org_id, root_domain, verification_token, verified, verified_at) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [orgId, 'zwanski.bio', 'demo_token_12345', true, new Date()]
    );
    const domainId = domainResult[0].id;
    console.log('[seed] ✓ Created verified domain: zwanski.bio');

    // Create sample assets
    const assets = [
      ['zwanski.bio', null, 'apex'],
      ['www.zwanski.bio', null, 'subdomain'],
      ['api.zwanski.bio', null, 'subdomain'],
      ['staging.zwanski.bio', null, 'subdomain'],
      ['admin.zwanski.bio', null, 'subdomain'],
    ];

    const assetIds: string[] = [];
    for (const [hostname, ip, type] of assets) {
      const result = await query<{ id: string }>(
        `INSERT INTO assets (org_id, domain_id, hostname, ip, asset_type, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [orgId, domainId, hostname, ip, type, true]
      );
      assetIds.push(result[0].id);
    }
    console.log('[seed] ✓ Created', assetIds.length, 'sample assets');

    // Create sample snapshots with realistic data
    for (let i = 0; i < assetIds.length; i++) {
      const assetId = assetIds[i];
      const status = i === 2 ? 200 : (i === 1 ? 301 : 200); // api returns 200, staging might have issues
      
      await query(
        `INSERT INTO snapshots (org_id, asset_id, http_status, server_header, tech, tls_issuer, tls_not_after, headers) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orgId,
          assetId,
          status,
          'nginx/1.21.0',
          { framework: 'next.js', language: 'javascript' },
          'Let\'s Encrypt',
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          {
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'DENY',
          },
        ]
      );
    }
    console.log('[seed] ✓ Created sample snapshots');

    // Create sample findings
    const findings = [
      ['cert_expiring', 'medium', 'Certificate expires in 30 days', assetIds[0]],
      ['missing_security_header', 'low', 'Missing Content-Security-Policy', assetIds[1]],
      ['exposed_service', 'medium', 'Staging environment exposed on public subdomain', assetIds[3]],
    ];

    for (const [kind, severity, title, assetId] of findings) {
      await query(
        `INSERT INTO findings (org_id, asset_id, kind, severity, title, status) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [orgId, assetId, kind, severity, title, 'open']
      );
    }
    console.log('[seed] ✓ Created sample findings');

    // Create sample change events
    await query(
      `INSERT INTO change_events (org_id, asset_id, event_type, before, after) 
       VALUES ($1, $2, $3, $4, $5)`,
      [
        orgId,
        assetIds[0],
        'tech_change',
        { framework: 'express' },
        { framework: 'next.js' },
      ]
    );
    console.log('[seed] ✓ Created sample change events');

    console.log('[seed] ✓ Seeding completed successfully');
  } catch (err) {
    console.error('[seed] ✗ Seed failed:', err);
    process.exit(1);
  }
}

seed();
