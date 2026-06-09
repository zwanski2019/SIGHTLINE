import { Pool, PoolClient } from 'pg';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL env var is required');
    }
    
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }
  return pool;
}

export async function query<T = any>(
  text: string,
  values?: any[]
): Promise<T[]> {
  const pool = getPool();
  const result = await pool.query(text, values);
  return result.rows as T[];
}

export async function queryOne<T = any>(
  text: string,
  values?: any[]
): Promise<T | null> {
  const rows = await query<T>(text, values);
  return rows.length > 0 ? rows[0] : null;
}

export async function exec(
  text: string,
  values?: any[]
): Promise<number> {
  const pool = getPool();
  const result = await pool.query(text, values);
  return result.rowCount ?? 0;
}

export async function transaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
