/**
 * enable-rls.js – Enables SELECT RLS policies for all public tables
 * so the anon key can read data. Run once: node enable-rls.js
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const tables = [
  'papers', 'authors', 'categories', 'venue',
  'paper_authors', 'paper_categories', 'citations',
  'paper_versions', 'embedding_models', 'embeddings_drift',
  'search_history', 'query_performance', 'user_saved_papers',
  'search_feedback', 'app_users',
];

async function enableRLS() {
  console.log('\n── Enabling RLS SELECT policies ─────────────────────────────\n');
  for (const table of tables) {
    // Enable RLS on table
    const { error: e1 } = await supabase.rpc('exec_sql', {
      query: `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
    });

    // Create anon SELECT policy
    const { error: e2 } = await supabase.rpc('exec_sql', {
      query: `
        DROP POLICY IF EXISTS "anon_select_${table}" ON public.${table};
        CREATE POLICY "anon_select_${table}" ON public.${table}
          FOR SELECT TO anon USING (true);
      `
    });

    if (e1 || e2) {
      console.warn(` ✗ ${table} – ${e1?.message || e2?.message}`);
    } else {
      console.log(` ✓ ${table}`);
    }
  }
  console.log('\n── Done ────────────────────────────────────────────────────\n');
  process.exit(0);
}

enableRLS().catch(e => { console.error(e); process.exit(1); });
