import { query, transaction } from '@/lib/db/client';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { orgName, email, password } = await req.json();

    if (!orgName || !email || !password) {
      return Response.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existing = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existing.length > 0) {
      return Response.json(
        { error: 'Email already registered' },
        { status: 400 }
      );
    }

    // Atomic transaction: create org + user
    await transaction(async (client) => {
      // Create org
      const orgResult = await client.query(
        'INSERT INTO orgs (name, plan) VALUES ($1, $2) RETURNING id',
        [orgName, 'free']
      );
      const orgId = orgResult.rows[0].id;

      // Hash password
      const hash = await bcrypt.hash(password, 10);

      // Create user
      await client.query(
        'INSERT INTO users (org_id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
        [orgId, email, hash, 'admin']
      );
    });

    return Response.json(
      { message: 'Registration successful' },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('[register] Error:', err);
    return Response.json(
      { error: 'Registration failed: ' + err.message },
      { status: 500 }
    );
  }
}
