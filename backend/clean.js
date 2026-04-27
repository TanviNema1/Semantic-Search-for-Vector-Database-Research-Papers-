require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function clean() {
  console.log('Clearing old data...');
  // Delete in FK-safe order
  const ordered = [
    'search_feedback','query_performance','user_saved_papers','search_history',
    'embeddings_drift','embedding_models','citations','paper_categories',
    'paper_authors','paper_versions','papers','categories','venue','app_users'
  ];
  for (const t of ordered) {
    await db.from(t).delete().gt('created_at','1900-01-01').catch(()=>{});
    // fallback for tables without created_at
    await db.from(t).delete().gte('feedback_id',0).catch(()=>{});
    await db.from(t).delete().gte('paper_id',0).catch(()=>{});
    await db.from(t).delete().gte('category_id',0).catch(()=>{});
    await db.from(t).delete().gte('venue_id',0).catch(()=>{});
    await db.from(t).delete().gte('author_id',0).catch(()=>{});
    await db.from(t).delete().gte('model_id',0).catch(()=>{});
    await db.from(t).delete().gte('drift_id',0).catch(()=>{});
    await db.from(t).delete().gte('search_id',0).catch(()=>{});
    await db.from(t).delete().gte('query_id',0).catch(()=>{});
    await db.from(t).delete().gte('saved_id',0).catch(()=>{});
    await db.from(t).delete().gte('user_id',0).catch(()=>{});
    await db.from(t).delete().gte('citation_id',0).catch(()=>{});
    await db.from(t).delete().gte('version_id',0).catch(()=>{});
    await db.from(t).delete().gte('paper_author_id',0).catch(()=>{});
    await db.from(t).delete().gte('paper_category_id',0).catch(()=>{});
  }
  console.log('Done clearing.');
}

module.exports = clean;
if (require.main === module) clean().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
