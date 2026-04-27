/**
 * ingest-kaggle.js
 * Reads the Kaggle arXiv dataset JSON and seeds your Supabase DB
 *
 * Dataset: https://www.kaggle.com/datasets/Cornell-University/arxiv
 * File:    arxiv-metadata-oai-snapshot.json  (~4 GB, one JSON object per line)
 *
 * Usage:
 *   1. Download the dataset from Kaggle (instructions below)
 *   2. Place arxiv-metadata-oai-snapshot.json in this backend/ folder
 *   3. node ingest-kaggle.js
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * HOW TO DOWNLOAD THE KAGGLE DATASET (3 ways):
 *
 *   A) Kaggle CLI (fastest):
 *      pip install kaggle
 *      # Put your kaggle.json API key in ~/.kaggle/kaggle.json
 *      kaggle datasets download -d Cornell-University/arxiv --unzip
 *
 *   B) Kaggle website (manual):
 *      1. Go to https://www.kaggle.com/datasets/Cornell-University/arxiv
 *      2. Click Download → arxiv-metadata-oai-snapshot.json
 *      3. Move it into: semantic-lab/backend/
 *
 *   C) Direct API (if you have a Kaggle account):
 *      curl -L -o arxiv.zip \
 *        -u "YOUR_USERNAME:YOUR_API_KEY" \
 *        https://www.kaggle.com/api/v1/datasets/download/Cornell-University/arxiv
 *      unzip arxiv.zip
 * ─────────────────────────────────────────────────────────────────────────────
 */

require('dotenv').config();
const fs      = require('fs');
const path    = require('path');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// ── Config ────────────────────────────────────────────────────────────────────
const DATASET_FILE  = path.join(__dirname, 'arxiv-metadata-oai-snapshot.json');
const TARGET_CATS   = ['cs.LG','cs.CL','cs.CV','cs.RO','quant-ph','q-bio.GN','cs.AI','cs.IR','cs.NE'];
const MAX_PAPERS    = 500;    // how many to import (Supabase free tier: 500MB)
const BATCH_SIZE    = 25;     // insert N papers at a time

// ── Check file exists ─────────────────────────────────────────────────────────
if (!fs.existsSync(DATASET_FILE)) {
  console.error(`
╔══════════════════════════════════════════════════════════════════╗
║  Dataset file not found!                                         ║
║                                                                  ║
║  Please download the Kaggle arXiv dataset first:                 ║
║                                                                  ║
║  Option A – Kaggle CLI:                                          ║
║    pip install kaggle                                            ║
║    kaggle datasets download -d Cornell-University/arxiv --unzip  ║
║    move arxiv-metadata-oai-snapshot.json into backend/           ║
║                                                                  ║
║  Option B – Browser:                                             ║
║    https://www.kaggle.com/datasets/Cornell-University/arxiv      ║
║    Download → place file in: semantic-lab/backend/               ║
╚══════════════════════════════════════════════════════════════════╝
`);
  process.exit(1);
}

// ── Parse & filter papers ─────────────────────────────────────────────────────
async function loadPapers() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: fs.createReadStream(DATASET_FILE) });
    const selected = [];

    rl.on('line', (line) => {
      if (selected.length >= MAX_PAPERS) { rl.close(); return; }
      if (!line.trim()) return;

      try {
        const p = JSON.parse(line);
        const cats = (p.categories || '').split(' ');
        const match = cats.some(c => TARGET_CATS.includes(c));
        if (!match) return;

        // Only take papers with proper abstracts
        if (!p.abstract || p.abstract.length < 50) return;
        // Filter to recent papers (2015+)
        const year = parseInt((p.update_date || p.id || '').slice(0, 4));
        if (year && year < 2015) return;

        selected.push({
          arxiv_id:       p.id,
          title:          p.title?.replace(/\s+/g, ' ').trim() || 'Untitled',
          abstract:       p.abstract?.replace(/\s+/g, ' ').trim() || '',
          published_date: p.update_date || null,
          // Store authors/categories as strings for later parsing
          _authors:   p.authors || '',
          _cats:      cats,
        });
      } catch (_) {}
    });

    rl.on('close', () => resolve(selected));
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function parseAuthors(authorStr) {
  // "Doe, John and Smith, Alice" or "John Doe, Alice Smith"
  return authorStr
    .split(/\s+and\s+|,\s+(?=[A-Z])/i)
    .map(a => a.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 6); // max 6 authors
}

async function upsert(table, rows) {
  if (!rows.length) return;
  const { error } = await db.from(table).upsert(rows, { onConflict: 'arxiv_id' }).catch(() => ({ error: { message: 'upsert failed' } }));
  if (error && !error.message.includes('duplicate')) console.warn(`  ✗ ${table}:`, error.message);
}

// ── Main ingestion ─────────────────────────────────────────────────────────────
async function ingest() {
  console.log('\n── arXiv Kaggle Ingestion ─────────────────────────────────────\n');
  console.log(`  Dataset : ${DATASET_FILE}`);
  console.log(`  Target  : ${MAX_PAPERS} papers from categories: ${TARGET_CATS.join(', ')}\n`);

  // 1. Ensure categories exist
  const { data: existingCats } = await db.from('categories').select('category_id, arxiv_code');
  const catMap = {};
  (existingCats || []).forEach(c => { catMap[c.arxiv_code] = c.category_id; });

  const catNames = {
    'cs.LG':'Machine Learning', 'cs.CL':'Natural Language Processing',
    'cs.CV':'Computer Vision',  'cs.RO':'Robotics',
    'quant-ph':'Quantum Computing', 'q-bio.GN':'Bioinformatics',
    'cs.AI':'Artificial Intelligence', 'cs.IR':'Information Retrieval',
    'cs.NE':'Neural & Evolutionary Computing'
  };

  for (const code of TARGET_CATS) {
    if (!catMap[code]) {
      const { data } = await db.from('categories').insert({ name: catNames[code] || code, arxiv_code: code }).select('category_id').single();
      if (data) catMap[code] = data.category_id;
    }
  }
  console.log('  ✓ Categories ready:', Object.keys(catMap).join(', '));

  // 2. Load papers from file
  console.log(`\n  Reading dataset… (this may take 30-60s for large files)`);
  const papers = await loadPapers();
  console.log(`  ✓ Found ${papers.length} matching papers\n`);

  // 3. Insert in batches
  let inserted = 0;
  let authorInserts = 0;
  let catInserts = 0;

  for (let i = 0; i < papers.length; i += BATCH_SIZE) {
    const batch = papers.slice(i, i + BATCH_SIZE);

    // Insert papers
    const paperRows = batch.map(p => ({
      arxiv_id:       p.arxiv_id,
      title:          p.title.slice(0, 500),
      abstract:       p.abstract.slice(0, 5000),
      published_date: p.published_date,
      created_at:     new Date().toISOString(),
    }));

    const { data: insertedPapers, error: paperErr } = await db
      .from('papers').upsert(paperRows, { onConflict: 'arxiv_id' })
      .select('paper_id, arxiv_id');

    if (paperErr) { console.warn('  ✗ papers:', paperErr.message); continue; }

    const pidMap = {};
    (insertedPapers || []).forEach(p => { pidMap[p.arxiv_id] = p.paper_id; });
    inserted += (insertedPapers || []).length;

    // Insert authors
    for (const p of batch) {
      const pid = pidMap[p.arxiv_id];
      if (!pid || !p._authors) continue;

      const names = parseAuthors(p._authors);
      for (let order = 0; order < names.length; order++) {
        const full_name = names[order].slice(0, 200);
        if (!full_name) continue;

        // Upsert author
        const { data: aRow } = await db.from('authors')
          .upsert({ full_name }, { onConflict: 'full_name' })
          .select('author_id').single().catch(() => ({ data: null }));

        if (aRow?.author_id) {
          await db.from('paper_authors')
            .upsert({ paper_id: pid, author_id: aRow.author_id, author_order: order + 1 }, { onConflict: 'paper_id,author_id' })
            .catch(() => {});
          authorInserts++;
        }
      }
    }

    // Insert paper_categories
    const pcRows = [];
    for (const p of batch) {
      const pid = pidMap[p.arxiv_id];
      if (!pid) continue;
      for (const code of p._cats) {
        const cid = catMap[code];
        if (cid) { pcRows.push({ paper_id: pid, category_id: cid }); catInserts++; }
      }
    }
    if (pcRows.length) {
      await db.from('paper_categories')
        .upsert(pcRows, { onConflict: 'paper_id,category_id' }).catch(() => {});
    }

    const pct = Math.round(((i + batch.length) / papers.length) * 100);
    process.stdout.write(`\r  Progress: ${i + batch.length}/${papers.length} papers (${pct}%)   `);
  }

  console.log(`\n\n── Ingestion complete ✅ ─────────────────────────────────────\n`);
  console.log(`  Papers inserted : ${inserted}`);
  console.log(`  Author links    : ${authorInserts}`);
  console.log(`  Category links  : ${catInserts}`);
  console.log(`\n  → Now refresh http://localhost:5500 to see all papers!\n`);
  process.exit(0);
}

ingest().catch(e => { console.error(e); process.exit(1); });
