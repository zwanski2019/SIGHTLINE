import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('[migrate] Reading schema.sql...');
    const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf-8');
    
    console.log('[migrate] Executing schema...');
    await client.query(schema);
    
    console.log('[migrate] ✓ Migrations completed successfully');
  } catch (err) {
    console.error('[migrate] ✗ Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
