/**
 * db.js – Database clients for Semantic Lab backend
 *
 * Exports two clients:
 *  - pool     → node-postgres Pool (raw SQL via Supabase Postgres connection string)
 *  - supabase → @supabase/supabase-js admin client (service_role key, bypasses RLS)
 *
 * Use `pool.query(sql, values)` for complex JOINs.
 * Use `supabase.from('table')` for simple CRUD operations.
 */

require('dotenv').config();
const { Pool }         = require('pg');
const { createClient } = require('@supabase/supabase-js');

// ── pg Pool (raw SQL via Supabase connection string) ──────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // required for Supabase hosted Postgres
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[DB Pool] Idle client error:', err.message);
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('[DB Pool] ❌ Connection failed:', err.message);
    console.error('  → Check DATABASE_URL in your .env file');
  } else {
    console.log('[DB Pool] ✅ Connected to Supabase Postgres');
    release();
  }
});

// ── Supabase admin client (service_role – backend use only) ───────────────────
const supabaseUrl  = process.env.SUPABASE_URL;
const serviceKey   = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.warn('[Supabase] ⚠️  SUPABASE_URL or SUPABASE_SERVICE_KEY missing in .env');
}

const supabase = createClient(supabaseUrl || '', serviceKey || '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

module.exports = { pool, supabase };
