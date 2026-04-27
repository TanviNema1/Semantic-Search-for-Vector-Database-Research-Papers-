// ── Supabase client ───────────────────────────────────────────────────────────
const SUPABASE_URL      = 'https://pppfhriebmbitjnhcefy.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_yGRSnaoNOKYrKqwrgzALgg_wncPKsss';
const CURRENT_USER_ID   = 1;

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Error helper ──────────────────────────────────────────────────────────────
function check(result, label) {
  if (result.error) { console.warn(`[DB:${label}]`, result.error.message); return []; }
  return result.data || [];
}

// ── Fetch all venues once and cache ──────────────────────────────────────────
let _venueCache = null;
async function getVenues() {
  if (_venueCache) return _venueCache;
  const { data } = await db.from('venue').select('*');
  _venueCache = data || [];
  return _venueCache;
}

// ── Core paper fetcher (no venue join – schema has no FK on papers) ───────────
async function _fetchPapers(queryFn) {
  const base = db.from('papers').select(`
    paper_id, title, abstract, arxiv_id, published_date, created_at,
    paper_authors ( author_order, authors ( author_id, full_name, affiliation, orcid_id, email ) ),
    paper_categories ( categories ( category_id, name, arxiv_code ) )
  `);
  const result = queryFn ? await queryFn(base) : await base.order('published_date', { ascending: false });
  const rows = check(result, 'fetchPapers');
  // Fetch citation counts separately
  const { data: citeCounts } = await db.from('citations').select('cited_paper_id');
  const countMap = {};
  (citeCounts || []).forEach(c => { countMap[c.cited_paper_id] = (countMap[c.cited_paper_id] || 0) + 1; });
  return rows.map(r => ({ ...r, _cite_count: countMap[r.paper_id] || 0 }));
}

async function _normalisePapers(rows) {
  const venues = await getVenues();
  return rows.map(p => {
    const authors = (p.paper_authors || [])
      .sort((a, b) => a.author_order - b.author_order)
      .map(pa => pa.authors).filter(Boolean);
    const categories = (p.paper_categories || []).map(pc => pc.categories).filter(Boolean);
    const citation_count = p._cite_count || (p.citations || []).length;
    const venue = venues.find(v => v.venue_id === p.venue_id) || {};
    return { ...p, authors, categories, citation_count, venue,
             paper_authors: undefined, paper_categories: undefined,
             citations: undefined, _cite_count: undefined };
  });
}

// ── getAllPapers ───────────────────────────────────────────────────────────────
async function getAllPapers() {
  const rows = await _fetchPapers(base => base.order('published_date', { ascending: false }));
  return _normalisePapers(rows);
}

// ── getPaperById ──────────────────────────────────────────────────────────────
async function getPaperById(paper_id) {
  const res = await db.from('papers').select(`
    paper_id, title, abstract, arxiv_id, published_date, created_at,
    paper_authors ( author_order, authors ( author_id, full_name, affiliation, orcid_id, email ) ),
    paper_categories ( categories ( category_id, name, arxiv_code ) )
  `).eq('paper_id', paper_id).single();

  if (res.error) { console.warn('[DB:getPaperById]', res.error.message); return null; }

  const [normalised] = await _normalisePapers([{ ...res.data, _cite_count: 0 }]);

  const [versionsRes, citedByRes, citeCountRes] = await Promise.all([
    db.from('paper_versions').select('version_id, version_number, abstract, updated_at')
      .eq('paper_id', paper_id).order('version_number', { ascending: false }),
    db.from('citations')
      .select('citation_context, citing_paper_id')
      .eq('cited_paper_id', paper_id),
    db.from('citations').select('citation_id').eq('cited_paper_id', paper_id),
  ]);

  normalised.citation_count = (citeCountRes.data || []).length;
  normalised.versions = versionsRes.data || [];

  // Fetch citing papers individually
  const citingIds = (citedByRes.data || []).map(c => c.citing_paper_id);
  if (citingIds.length) {
    const { data: citingPapers } = await db.from('papers')
      .select('paper_id, title, arxiv_id, published_date')
      .in('paper_id', citingIds);
    normalised.cited_by = (citingPapers || []).map(cp => ({
      ...cp,
      citation_context: (citedByRes.data || []).find(c => c.citing_paper_id === cp.paper_id)?.citation_context || ''
    }));
  } else {
    normalised.cited_by = [];
  }

  return normalised;
}

// ── searchPapers ──────────────────────────────────────────────────────────────
async function searchPapers(query) {
  if (!query?.trim()) return getAllPapers();
  const q = query.trim();

  // Expand query with synonyms, take top 6 terms for OR filter
  const expanded = expandQuery(q).slice(0, 8);

  // Build OR filter: title OR abstract matches any expanded term
  const orParts = expanded.flatMap(term => [
    `title.ilike.%${term}%`,
    `abstract.ilike.%${term}%`,
  ]).join(',');

  const rows = await _fetchPapers(base =>
    base.or(orParts).order('published_date', { ascending: false })
  );
  return _normalisePapers(rows);
}

// ── Semantic similarity with synonym expansion ────────────────────────────────
const SYNONYMS = {
  'ml':        ['machine learning','deep learning','neural network','ai','artificial intelligence','model training'],
  'ai':        ['artificial intelligence','machine learning','deep learning','neural','intelligent','automated'],
  'nlp':       ['natural language','text','language model','bert','gpt','transformer','linguistic','sentiment'],
  'dl':        ['deep learning','neural network','cnn','rnn','lstm','training','backpropagation'],
  'cv':        ['computer vision','image','object detection','segmentation','visual','pixel','convolutional'],
  'llm':       ['large language model','gpt','bert','language model','transformer','generative','chatgpt'],
  'gpt':       ['large language model','generative','chatgpt','openai','language model','transformer'],
  'bert':      ['pre-training','bidirectional','masked language','fine-tuning','huggingface','transformer'],
  'transformer':['attention mechanism','self-attention','encoder decoder','multi-head','positional encoding'],
  'search':    ['retrieval','information retrieval','semantic search','vector search','dense retrieval','query'],
  'embedding': ['vector representation','word vector','dense vector','semantic embedding','latent space'],
  'vector':    ['embedding','dense retrieval','similarity','cosine','nearest neighbour','faiss','pgvector'],
  'rag':       ['retrieval augmented','dense passage','knowledge retrieval','document retrieval','question answering'],
  'diffusion': ['denoising diffusion','stable diffusion','ddpm','generative','image synthesis','latent diffusion'],
  'gan':       ['generative adversarial','discriminator','generator','image synthesis','generative model'],
  'quantum':   ['qubit','quantum circuit','quantum error','topological','superposition','entanglement'],
  'robotics':  ['robot','autonomous','manipulation','haptic','actuator','control system','navigation'],
  'biology':   ['protein','gene','crispr','genomic','molecular','bioinformatics','sequence','amino acid'],
  'bio':       ['protein','gene','crispr','genomic','molecular','bioinformatics'],
  'drug':      ['molecule','molecular','bioactivity','toxicity','drug discovery','pharmacology'],
  'rl':        ['reinforcement learning','reward','policy','agent','q-learning','environment','exploration'],
  'federated': ['privacy','decentralised','distributed learning','edge','gradient aggregation'],
  'attention': ['self-attention','multi-head','transformer','query key value','scaled dot product'],
  'lora':      ['low-rank','parameter efficient','fine-tuning','adaptation','peft'],
  'prompt':    ['few-shot','zero-shot','chain of thought','prompting','in-context learning'],
  'classification':['label','prediction','accuracy','f1','precision recall','softmax','logit'],
  'generation':['generative','synthesis','text generation','image generation','sampling','decoding'],
  'optimization':['gradient descent','adam','sgd','learning rate','convergence','loss function'],
  'clustering':['k-means','unsupervised','latent','manifold','dimensionality reduction','embedding space'],
  'graph':     ['node','edge','network','gnn','graph neural','knowledge graph','relation'],
};

function expandQuery(query) {
  const terms = new Set(query.toLowerCase().split(/\s+/).filter(w => w.length > 1));
  for (const [key, synonyms] of Object.entries(SYNONYMS)) {
    if (terms.has(key)) synonyms.forEach(s => s.split(' ').forEach(w => terms.add(w)));
    // reverse: if query contains a synonym, add the key
    for (const syn of synonyms) {
      if ([...terms].some(t => syn.includes(t) || t.includes(syn.split(' ')[0]))) {
        terms.add(key);
        synonyms.forEach(s => s.split(' ').forEach(w => terms.add(w)));
      }
    }
  }
  return [...terms];
}

function relevanceScore(p, query) {
  const terms  = expandQuery(query);
  const title  = p.title.toLowerCase();
  const abstr  = (p.abstract || '').toLowerCase();
  const catStr = (p.categories || []).map(c => c.name + ' ' + c.arxiv_code).join(' ').toLowerCase();
  const full   = title + ' ' + abstr + ' ' + catStr;

  let hits = 0;
  for (const term of terms) {
    if (title.includes(term)) hits += 3;
    else if (abstr.includes(term)) hits += 1.5;
    else if (catStr.includes(term)) hits += 0.8;
  }
  // Exact phrase boost
  if (full.includes(query.toLowerCase())) hits += 4;

  // Normalise against original query terms only (not expanded) for fairer display
  const origTerms = query.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  const origHits  = origTerms.filter(t => full.includes(t)).length;
  const baseScore = origTerms.length > 0 ? origHits / origTerms.length : 0;

  // Blend: base guarantees a high score for direct hits, expansion adds spread
  const expandBoost = Math.min(0.4, hits / (terms.length * 3 + 4) * 0.6);
  return Math.min(0.99, Math.max(0.08, baseScore * 0.6 + expandBoost + (baseScore > 0 ? 0.35 : 0)));
}

async function addToHistory(query, count) {
  await db.from('search_history').insert({
    query_text: query, user_id: CURRENT_USER_ID,
    results_count: count, created_at: new Date().toISOString(),
  }).then(r => { if (r.error) console.warn('[DB:addToHistory]', r.error.message); });
}

// ── Saved papers ──────────────────────────────────────────────────────────────
async function getSavedPapers() {
  const res = await db.from('user_saved_papers').select(`
    saved_id, saved_at, notes,
    papers ( paper_id, title, abstract, arxiv_id, published_date,
      paper_authors ( author_order, authors ( author_id, full_name, affiliation, orcid_id ) ),
      paper_categories ( categories ( category_id, name, arxiv_code ) )
    )
  `).eq('user_id', CURRENT_USER_ID).order('saved_at', { ascending: false });

  const rows = check(res, 'getSavedPapers');
  const paperRows = rows.map(r => ({ ...(r.papers || {}), _cite_count: 0 })).filter(p => p.paper_id);
  const papers = await _normalisePapers(paperRows);
  return rows.map((r, i) => ({ ...papers[i], saved_id: r.saved_id, saved_at: r.saved_at, notes: r.notes, saved: true }));
}

async function isSaved(paper_id) {
  const { data } = await db.from('user_saved_papers')
    .select('saved_id').eq('user_id', CURRENT_USER_ID).eq('paper_id', paper_id).maybeSingle();
  return data?.saved_id || null;
}

async function toggleSavePaper(paper_id) {
  const savedId = await isSaved(paper_id);
  if (savedId) {
    await db.from('user_saved_papers').delete().eq('saved_id', savedId);
    return false;
  } else {
    await db.from('user_saved_papers').insert({ user_id: CURRENT_USER_ID, paper_id, saved_at: new Date().toISOString() });
    return true;
  }
}

// ── Search history ────────────────────────────────────────────────────────────
async function getSearchHistory() {
  const res = await db.from('search_history')
    .select('search_id, query_text, results_count, created_at, user_id, query_performance ( response_time_ms, cache_hit )')
    .eq('user_id', CURRENT_USER_ID)
    .order('created_at', { ascending: false }).limit(10);
  return check(res, 'getSearchHistory').map(s => ({
    ...s, perf: (s.query_performance || [])[0] || {},
  }));
}

// ── Feedback ──────────────────────────────────────────────────────────────────
async function getFeedbackLog() {
  const res = await db.from('search_feedback').select(`
    feedback_id, relevance_score, feedback,
    search_history ( search_id, query_text, created_at, user_id ),
    papers ( paper_id, title, arxiv_id )
  `).order('feedback_id', { ascending: false });
  return check(res, 'getFeedbackLog')
    .filter(f => f.search_history?.user_id === CURRENT_USER_ID)
    .map(f => ({ ...f, search: f.search_history, paper: f.papers, created_at: f.search_history?.created_at?.substring(0,10) }));
}

// ── Embedding drift ───────────────────────────────────────────────────────────
async function getActiveDriftScores() {
  // Get the active model first
  const { data: modelData } = await db.from('embedding_models').select('model_id').eq('is_active', true).single();
  if (!modelData) return [];
  const res = await db.from('embeddings_drift')
    .select('drift_score, measured_at')
    .eq('model_id', modelData.model_id)
    .order('measured_at', { ascending: true });
  return check(res, 'getActiveDriftScores').map(r => r.drift_score);
}

// ── Embedding models ──────────────────────────────────────────────────────────
async function getEmbeddingModels() {
  const res = await db.from('embedding_models').select('*').order('model_id');
  return check(res, 'getEmbeddingModels');
}

// ── Category distribution ─────────────────────────────────────────────────────
async function getCategoryDistribution() {
  const res = await db.from('categories').select('category_id, name, arxiv_code, paper_categories ( paper_id )');
  return check(res, 'getCategoryDistribution')
    .map(c => ({ ...c, count: (c.paper_categories || []).length }))
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

// Precision per model (static reference values)
const modelPrecision = { 1: 96.4, 2: 81.2, 3: 98.1 };
