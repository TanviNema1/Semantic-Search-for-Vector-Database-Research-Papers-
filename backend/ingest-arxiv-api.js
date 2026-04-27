/**
 * ingest-arxiv-api.js
 * Fetches real arXiv papers via the FREE arXiv API (no Kaggle account needed)
 * and seeds them into Supabase.
 *
 * Run: node ingest-arxiv-api.js
 */
require('dotenv').config();
const https = require('https');
const { createClient } = require('@supabase/supabase-js');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// ── Config ─────────────────────────────────────────────────────────────────
const QUERIES = [
  { cat:'cs.LG',   label:'Machine Learning',            n:60 },
  { cat:'cs.CL',   label:'NLP',                         n:50 },
  { cat:'cs.CV',   label:'Computer Vision',             n:50 },
  { cat:'cs.AI',   label:'Artificial Intelligence',     n:40 },
  { cat:'cs.IR',   label:'Information Retrieval',       n:30 },
  { cat:'cs.RO',   label:'Robotics',                    n:20 },
  { cat:'quant-ph',label:'Quantum Computing',           n:20 },
  { cat:'q-bio.GN',label:'Bioinformatics',              n:15 },
];

// ── Fetch XML from arXiv API ───────────────────────────────────────────────
function fetchArxiv(category, maxResults) {
  return new Promise((resolve, reject) => {
    const url = `https://export.arxiv.org/api/query?search_query=cat:${category}&start=0&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

// ── Parse arXiv Atom XML ───────────────────────────────────────────────────
function parseAtom(xml) {
  const papers = [];
  const entries = xml.split('<entry>').slice(1);
  for (const entry of entries) {
    const get = (tag) => {
      const m = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\/${tag}>`));
      return m ? m[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim() : '';
    };
    const idRaw   = get('id');
    const arxivId = idRaw.replace('http://arxiv.org/abs/','').replace('https://arxiv.org/abs/','').split('v')[0];
    const title   = get('title');
    const abstract= get('summary');
    const published = get('published')?.slice(0,10) || null;

    // Get authors
    const authorMatches = [...entry.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/g)];
    const authors = authorMatches.map(m => m[1].trim()).filter(Boolean).slice(0,6);

    // Get categories
    const catMatches = [...entry.matchAll(/term="([^"]+)"/g)];
    const cats = catMatches.map(m => m[1]).filter(c => !c.includes('://'));

    if (!arxivId || !title || !abstract || abstract.length < 30) continue;
    papers.push({ arxivId, title, abstract, published, authors, cats });
  }
  return papers;
}

// ── Upsert helper ──────────────────────────────────────────────────────────
async function upsertSafe(table, rows, conflict) {
  if (!rows.length) return [];
  const { data, error } = await db.from(table)
    .upsert(rows, { onConflict: conflict, ignoreDuplicates: true })
    .select();
  if (error && !error.message.includes('duplicate')) console.warn(`  ✗ ${table}:`, error.message);
  return data || [];
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n── arXiv API Ingestion ───────────────────────────────────────\n');

  // 1. Ensure categories exist
  const catDefs = {
    'cs.LG':'Machine Learning','cs.CL':'Natural Language Processing',
    'cs.CV':'Computer Vision','cs.AI':'Artificial Intelligence',
    'cs.IR':'Information Retrieval','cs.RO':'Robotics',
    'quant-ph':'Quantum Computing','q-bio.GN':'Bioinformatics',
    'cs.NE':'Neural & Evolutionary Computing',
  };
  const { data: existingCats } = await db.from('categories').select('category_id,arxiv_code');
  const catMap = {};
  (existingCats||[]).forEach(c => { catMap[c.arxiv_code] = c.category_id; });

  for (const [code, name] of Object.entries(catDefs)) {
    if (!catMap[code]) {
      const { data } = await db.from('categories')
        .insert({ name, arxiv_code: code }).select('category_id').single();
      if (data) catMap[code] = data.category_id;
    }
  }
  console.log('  ✓ Categories ready\n');

  let totalPapers = 0, totalAuthors = 0, totalCats = 0;

  // 2. Fetch each category
  for (const q of QUERIES) {
    process.stdout.write(`  Fetching ${q.n} ${q.label} papers…`);
    let xml;
    try { xml = await fetchArxiv(q.cat, q.n); }
    catch(e) { console.log(' ✗ network error'); continue; }

    const papers = parseAtom(xml);
    process.stdout.write(` got ${papers.length}\n`);
    if (!papers.length) continue;

    // Insert papers
    const paperRows = papers.map(p => ({
      arxiv_id: p.arxivId, title: p.title.slice(0,500),
      abstract: p.abstract.slice(0,4000), published_date: p.published,
      created_at: new Date().toISOString(),
    }));

    const inserted = await upsertSafe('papers', paperRows, 'arxiv_id');
    const pidMap = {};
    inserted.forEach(r => { pidMap[r.arxiv_id] = r.paper_id; });

    // Also fetch IDs for papers that already existed
    const arxivIds = papers.map(p => p.arxivId);
    const { data: existRows } = await db.from('papers')
      .select('paper_id,arxiv_id').in('arxiv_id', arxivIds);
    (existRows||[]).forEach(r => { pidMap[r.arxiv_id] = r.paper_id; });

    totalPapers += Object.keys(pidMap).length;

    // Insert authors + paper_authors
    for (const p of papers) {
      const pid = pidMap[p.arxivId];
      if (!pid) continue;
      for (let i = 0; i < p.authors.length; i++) {
        const full_name = p.authors[i].slice(0,200);
        if (!full_name) continue;
        const { data: aRow } = await db.from('authors')
          .upsert({ full_name }, { onConflict: 'full_name', ignoreDuplicates: false })
          .select('author_id').single();
        if (aRow?.author_id) {
          await db.from('paper_authors')
            .upsert({ paper_id: pid, author_id: aRow.author_id, author_order: i+1 },
                    { onConflict: 'paper_id,author_id', ignoreDuplicates: true });
          totalAuthors++;
        }
      }
    }

    // Insert paper_categories - use insert and ignore duplicates
    const pcRows = [];
    for (const p of papers) {
      const pid = pidMap[p.arxivId];
      if (!pid) continue;
      for (const code of p.cats) {
        if (catMap[code]) pcRows.push({ paper_id: pid, category_id: catMap[code] });
      }
    }
    for (const row of pcRows) {
      try { await db.from('paper_categories').insert(row); } catch(_) {}
      totalCats++;
    }

    // Be polite to arXiv API (rate limit: 3 req/sec)
    await new Promise(r => setTimeout(r, 1200));
  }

  console.log('\n── ✅ Done! ──────────────────────────────────────────────────\n');
  console.log(`  Papers ingested : ${totalPapers}`);
  console.log(`  Author links    : ${totalAuthors}`);
  console.log(`  Category links  : ${totalCats}`);
  console.log('\n  → Refresh http://localhost:5500 to see all papers!\n');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
