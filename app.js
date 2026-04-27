// ── State ─────────────────────────────────────────────────────────────────────
let currentPage = 'dashboard';
let prevPage = 'dashboard';
let chartsBuilt = false;
let datasetsLoaded = false;
let pipelinesLoaded = false;
let loggedIn = false;

// ── Login / Logout ────────────────────────────────────────────────────────────
function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value.trim();
  const err   = document.getElementById('login-err');
  if (email === 'athorne@semai.org' && pass === 'demo1234') {
    loggedIn = true;
    const overlay = document.getElementById('login-overlay');
    overlay.style.transition = 'opacity .5s';
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display = 'none'; buildDashboardCharts(); }, 500);
    err.style.display = 'none';
  } else {
    err.style.display = 'block';
    document.getElementById('login-pass').style.borderColor = '#f48fb1';
    setTimeout(() => document.getElementById('login-pass').style.borderColor = 'rgba(255,255,255,0.15)', 1500);
  }
}

// Allow Enter key on login
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-pass')?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('login-email')?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
});

function doLogout() {
  loggedIn = false;
  closeProfile();
  const overlay = document.getElementById('login-overlay');
  overlay.style.display = 'flex';
  overlay.style.opacity = '0';
  setTimeout(() => { overlay.style.opacity = '1'; overlay.style.transition = 'opacity .4s'; }, 10);
  // Close any open panels
  document.querySelectorAll('.side-panel').forEach(p => p.style.display = 'none');
}

// ── Side panels (notifications / settings) ────────────────────────────────────
function togglePanel(id) {
  const panel = document.getElementById(id);
  const isOpen = panel.style.display !== 'none';
  // Close all panels first
  document.querySelectorAll('.side-panel').forEach(p => { p.style.display = 'none'; });
  if (!isOpen) panel.style.display = 'flex';
}

function clearNotifs() {
  document.querySelectorAll('.notif-item.unread').forEach(n => n.classList.remove('unread'));
  const badge = document.getElementById('notif-badge');
  if (badge) badge.style.display = 'none';
  togglePanel('notif-panel');
}

// ── Profile modal ─────────────────────────────────────────────────────────────
async function openProfile() {
  document.getElementById('profile-modal').style.display = 'flex';
  const [saved, hist] = await Promise.all([getSavedPapers(), getSearchHistory()]);
  const sc = document.getElementById('profile-saved-count');
  const qc = document.getElementById('profile-search-count');
  if (sc) sc.textContent = `${saved.length} paper${saved.length !== 1 ? 's' : ''}`;
  if (qc) qc.textContent = `${hist.length} quer${hist.length !== 1 ? 'ies' : 'y'}`;
}
function closeProfile() { document.getElementById('profile-modal').style.display = 'none'; }

// ── Dark mode ─────────────────────────────────────────────────────────────────
function toggleDarkMode(on) {
  if (on) {
    document.documentElement.style.setProperty('--surface',       '#12141a');
    document.documentElement.style.setProperty('--surface-low',   '#1a1c24');
    document.documentElement.style.setProperty('--surface-high',  '#2a2c38');
    document.documentElement.style.setProperty('--on-surface',    '#e8e8f0');
    document.documentElement.style.setProperty('--on-surface-var','#9a9ab0');
    document.documentElement.style.setProperty('--outline-var',   '#3a3c50');
  } else {
    document.documentElement.style.setProperty('--surface',       '#f9f9fc');
    document.documentElement.style.setProperty('--surface-low',   '#f3f3f6');
    document.documentElement.style.setProperty('--surface-high',  '#e8e8ea');
    document.documentElement.style.setProperty('--on-surface',    '#1a1c1e');
    document.documentElement.style.setProperty('--on-surface-var','#454652');
    document.documentElement.style.setProperty('--outline-var',   '#c5c5d4');
  }
}


// ── Navigation ────────────────────────────────────────────────────────────────
function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector('[data-page="' + page + '"]')?.classList.add('active');
  const titles = { dashboard:'Executive Dashboard', search:'Semantic Search', analytics:'Analytics Intelligence Hub', library:'Personal Library', paper:'Paper Details' };
  document.getElementById('topbar-title').textContent = titles[page] || page;
  prevPage = currentPage;
  currentPage = page;
  if (page === 'analytics' && !chartsBuilt) { chartsBuilt = true; buildAnalyticsCharts(); }
  if (page === 'dashboard') buildDashboardCharts();
  if (page === 'library')   renderLibrary();
  window.scrollTo(0, 0);
}

function goBack() { navigate(prevPage || 'dashboard'); }

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('hidden');
  document.querySelector('.main').classList.toggle('full');
}

// ── Dashboard tabs ────────────────────────────────────────────────────────────
function switchDashTab(tab, btn) {
  ['overview','datasets','pipelines'].forEach(t => {
    const el = document.getElementById('tab-' + t);
    if (el) el.style.display = t === tab ? '' : 'none';
  });
  document.querySelectorAll('.tab-row .tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (tab === 'datasets'  && !datasetsLoaded)  { datasetsLoaded  = true; renderDatasets(); }
  if (tab === 'pipelines' && !pipelinesLoaded) { pipelinesLoaded = true; renderPipelines(); }
}

async function renderDatasets() {
  const el = document.getElementById('datasets-grid');
  if (!el) return;
  // Pull categories + paper counts from Supabase
  const cats = await getCategoryDistribution();
  const colors = ['#3F51B5','#009688','#673AB7','#FFB300','#E91E63','#00BCD4'];
  const datasets = [
    { name:'arXiv ML Papers',    source:'arXiv.org',  size:'1.2M papers', updated:'Apr 2024',  icon:'auto_stories',   catIdx:0 },
    { name:'NLP Corpus',         source:'Semantic Scholar', size:'340K papers', updated:'Mar 2024', icon:'translate',  catIdx:1 },
    { name:'CV Benchmark Set',   source:'Papers With Code', size:'210K papers', updated:'Feb 2024', icon:'image_search',catIdx:2 },
    { name:'Robotics Preprints', source:'IEEE Xplore',  size:'88K papers',  updated:'Apr 2024',  icon:'smart_toy',      catIdx:3 },
    { name:'Quantum Computing',  source:'arXiv quant-ph', size:'55K papers', updated:'Mar 2024', icon:'blur_on',        catIdx:4 },
    { name:'BioNLP Corpus',      source:'PubMed',      size:'430K papers', updated:'Jan 2024',  icon:'biotech',        catIdx:5 },
  ];
  el.innerHTML = datasets.map((d, i) => `
    <div class="dataset-card glass" onclick="navigate('search');document.getElementById('searchInput').value='${d.name}';runSearch()" style="cursor:pointer">
      <div class="dataset-icon" style="background:${colors[i]}22;color:${colors[i]}">
        <span class="material-icons">${d.icon}</span>
      </div>
      <div class="dataset-info">
        <div class="dataset-name">${d.name}</div>
        <div class="dataset-meta">${d.source} · ${d.size}</div>
        <div class="dataset-badges">
          <span class="paper-badge" style="background:${colors[i]}18;color:${colors[i]}">${cats[i]?.paper_count || d.catIdx+1} papers in DB</span>
          <span class="dataset-updated">Updated ${d.updated}</span>
        </div>
      </div>
      <span class="material-icons" style="color:var(--on-surface-var);margin-left:auto">arrow_forward_ios</span>
    </div>`).join('');
}

// ── Pipeline state engine ─────────────────────────────────────────────────────
const pipelineState = {};  // { id: { status, timer, stepIdx } }

const PIPELINES = [
  { id:'ingest',    name:'arXiv Ingestion Pipeline',   icon:'download_for_offline', color:'#009688',
    steps:['Fetching arXiv RSS feed…','Parsing XML metadata…','Generating embeddings…','Upserting to Supabase…'],
    defaultStatus:'running' },
  { id:'drift',     name:'Embedding Drift Monitor',    icon:'moving',               color:'#3F51B5',
    steps:['Loading active model…','Computing cosine similarity…','Comparing to baseline…','Logging drift score…'],
    defaultStatus:'running' },
  { id:'perf',      name:'Query Performance Analyser', icon:'speed',                color:'#673AB7',
    steps:['Aggregating query_performance table…','Computing P95 latency…','Detecting slow queries…','Updating analytics cache…'],
    defaultStatus:'idle' },
  { id:'rerank',    name:'Semantic Re-ranking Job',    icon:'sort',                 color:'#FFB300',
    steps:['Pulling search_history…','Re-ranking by user feedback…','Computing similarity deltas…','Persisting updated scores…'],
    defaultStatus:'idle' },
  { id:'recommend', name:'Recommendation Engine',      icon:'auto_awesome',         color:'#E91E63',
    steps:['Loading saved papers…','Computing vector matches…','Scoring candidate papers…','Pushing recommendations…'],
    defaultStatus:'paused' },
];

// Initialise state
PIPELINES.forEach(p => {
  pipelineState[p.id] = { status: p.defaultStatus, stepIdx: -1, timer: null };
});

async function renderPipelines() {
  const el = document.getElementById('pipelines-list');
  if (!el) return;
  const hist = await getSearchHistory();
  const recentQueries = hist.slice(0, 3).map(h => h.query_text);

  el.innerHTML = PIPELINES.map(p => buildPipelineCard(p, recentQueries)).join('');

  // Start auto-tick for already-running pipelines
  PIPELINES.filter(p => pipelineState[p.id].status === 'running').forEach(p => tickPipeline(p.id));
}

function buildPipelineCard(p, recentQueries = []) {
  const state = pipelineState[p.id];
  const statusColor = { running:'#009688', idle:'#aaa', paused:'#FFB300' };
  const statusDot   = { running:'●', idle:'○', paused:'⏸' };
  const btnLabel    = state.status === 'running' ? '⏸ Pause' : '▶ Run';
  const lastRun     = { ingest:'2 min ago', drift:'8 min ago', perf:'1 hour ago', rerank:'3 hours ago', recommend:'1 day ago' };

  const stepHTML = p.steps.map((s, i) => {
    const done    = state.status === 'running' && i < state.stepIdx;
    const active  = state.status === 'running' && i === state.stepIdx;
    const icon    = done ? '✓' : active ? '⟳' : (i + 1);
    const cls     = done ? 'step-done' : active ? 'step-active' : '';
    return `<div class="pipeline-step ${cls}" id="step-${p.id}-${i}">
      <span class="step-num" style="${done ? 'background:#009688' : active ? 'background:var(--primary)' : ''}">${icon}</span>${s}
    </div>`;
  }).join('');

  const progressPct = state.stepIdx < 0 ? 0 : Math.round(((state.stepIdx) / p.steps.length) * 100);
  const progressBar = state.status === 'running'
    ? `<div class="pipeline-progress-wrap"><div class="pipeline-progress-bar" id="prog-${p.id}" style="width:${progressPct}%"></div></div>`
    : '';

  const recentHTML = recentQueries.length
    ? `<div class="pipeline-queries">Recent triggers: ${recentQueries.map(q => `<span class="paper-badge ml">${q}</span>`).join(' ')}</div>`
    : '';

  return `<div class="pipeline-card glass" id="pcard-${p.id}">
    <div class="pipeline-header">
      <div class="pipeline-icon" style="background:${p.color}22;color:${p.color}">
        <span class="material-icons">${p.icon}</span>
      </div>
      <div class="pipeline-info">
        <div class="pipeline-name">${p.name}</div>
        <div class="pipeline-meta" id="pmeta-${p.id}">Last run: ${lastRun[p.id]} &nbsp;·&nbsp;
          <span id="pstatus-${p.id}" style="color:${statusColor[state.status]};font-weight:700">
            ${statusDot[state.status]} ${state.status.toUpperCase()}
          </span>
        </div>
      </div>
      <button id="pbtn-${p.id}" class="btn-ghost"
        style="margin-left:auto;padding:6px 16px;font-size:12px;border:1px solid ${p.color}33;color:${p.color}"
        onclick="togglePipeline('${p.id}')">
        ${btnLabel}
      </button>
    </div>
    ${progressBar}
    <div class="pipeline-steps" id="psteps-${p.id}">${stepHTML}</div>
    ${recentHTML}
  </div>`;
}

function togglePipeline(id) {
  const state = pipelineState[id];
  if (state.status === 'running') {
    // Pause
    clearTimeout(state.timer);
    state.status = 'paused';
    state.stepIdx = -1;
  } else {
    // Run
    state.status = 'running';
    state.stepIdx = 0;
    tickPipeline(id);
  }
  refreshPipelineCard(id);
}

function tickPipeline(id) {
  const p     = PIPELINES.find(x => x.id === id);
  const state = pipelineState[id];
  if (!state || state.status !== 'running') return;

  const total = p.steps.length;

  // Update progress bar
  const progEl = document.getElementById(`prog-${id}`);
  if (progEl) progEl.style.width = `${Math.round((state.stepIdx / total) * 100)}%`;

  // Update step indicators
  p.steps.forEach((_, i) => {
    const el = document.getElementById(`step-${id}-${i}`);
    const numEl = el?.querySelector('.step-num');
    if (!el || !numEl) return;
    if (i < state.stepIdx) {
      el.className = 'pipeline-step step-done';
      numEl.textContent = '✓';
      numEl.style.background = '#009688';
    } else if (i === state.stepIdx) {
      el.className = 'pipeline-step step-active';
      numEl.textContent = '⟳';
      numEl.style.background = 'var(--primary)';
    } else {
      el.className = 'pipeline-step';
      numEl.textContent = i + 1;
      numEl.style.background = '';
    }
  });

  // Update status text
  const statusEl = document.getElementById(`pstatus-${id}`);
  if (statusEl) statusEl.innerHTML = `<span style="color:#009688;font-weight:700">● RUNNING</span> — ${p.steps[state.stepIdx]}`;

  if (state.stepIdx < total - 1) {
    state.stepIdx++;
    state.timer = setTimeout(() => tickPipeline(id), 1800);
  } else {
    // Completed one cycle → reset and loop
    const progEl2 = document.getElementById(`prog-${id}`);
    if (progEl2) progEl2.style.width = '100%';
    state.timer = setTimeout(() => {
      state.stepIdx = 0;
      if (state.status === 'running') tickPipeline(id);
    }, 2000);
  }
}

function refreshPipelineCard(id) {
  const card = document.getElementById(`pcard-${id}`);
  if (!card) return;
  const p = PIPELINES.find(x => x.id === id);
  const state = pipelineState[id];
  const statusColor = { running:'#009688', idle:'#aaa', paused:'#FFB300' };

  const btn = document.getElementById(`pbtn-${id}`);
  if (btn) {
    btn.textContent = state.status === 'running' ? '⏸ Pause' : '▶ Run';
    btn.style.color  = p.color;
  }
  const statusEl = document.getElementById(`pstatus-${id}`);
  if (statusEl && state.status !== 'running') {
    statusEl.innerHTML = `<span style="color:${statusColor[state.status]};font-weight:700">${state.status === 'paused' ? '⏸' : '○'} ${state.status.toUpperCase()}</span>`;
  }

  // Add/remove progress bar
  const stepsEl = document.getElementById(`psteps-${id}`);
  let progWrap = document.getElementById(`prog-${id}`)?.parentElement;
  if (state.status === 'running' && !progWrap) {
    const div = document.createElement('div');
    div.className = 'pipeline-progress-wrap';
    div.innerHTML = `<div class="pipeline-progress-bar" id="prog-${id}" style="width:0%"></div>`;
    card.querySelector('.pipeline-header').after(div);
    tickPipeline(id);
  } else if (state.status !== 'running' && progWrap) {
    progWrap.remove();
    // Reset step styles
    p.steps.forEach((_, i) => {
      const el = document.getElementById(`step-${id}-${i}`);
      const numEl = el?.querySelector('.step-num');
      if (el) el.className = 'pipeline-step';
      if (numEl) { numEl.textContent = i + 1; numEl.style.background = ''; }
    });
  }
}



// ── Category badge helper ─────────────────────────────────────────────────────
const catColorMap = { 'cs.LG':'ml','cs.CL':'nlp','cs.CV':'cv','cs.RO':'ro','quant-ph':'qc','q-bio.GN':'bio' };
function categoryBadges(cats=[]) {
  return cats.slice(0,2).map(c=>`<span class="paper-badge ${catColorMap[c.arxiv_code]||'ml'}" title="${c.name}">${c.arxiv_code}</span>`).join('');
}

// ── Loading skeleton ──────────────────────────────────────────────────────────
function skeleton(n=3) {
  return Array(n).fill(`
    <div class="paper-item" style="pointer-events:none">
      <div style="height:14px;background:linear-gradient(90deg,var(--surface-high) 25%,var(--surface-low) 50%,var(--surface-high) 75%);background-size:200%;border-radius:6px;margin-bottom:8px;animation:shimmer 1.4s infinite"></div>
      <div style="height:10px;width:70%;background:linear-gradient(90deg,var(--surface-high) 25%,var(--surface-low) 50%,var(--surface-high) 75%);background-size:200%;border-radius:6px;animation:shimmer 1.4s infinite"></div>
    </div>`).join('');
}

// ── Paper list item ───────────────────────────────────────────────────────────
function renderPaperItem(p, showScore, score) {
  const authorStr = (p.authors||[]).slice(0,2).map(a=>a.full_name).join(', ') + ((p.authors||[]).length>2?' et al.':'');
  const year = p.published_date ? p.published_date.substring(0,4) : '';
  return `<div class="paper-item" onclick="openPaperDetail(${p.paper_id})">
    <div class="paper-title">${p.title}</div>
    <div class="paper-abstract">${p.abstract||''}</div>
    <div class="paper-meta">
      ${categoryBadges(p.categories)}
      <span style="font-size:11px;color:var(--on-surface-var)">${authorStr} · ${year}</span>
      <span style="font-size:11px;color:var(--on-surface-var)">📄 ${p.citation_count||0} citations</span>
      <span style="font-size:11px;color:var(--on-surface-var)" title="${p.venue?.name||''}">${p.venue?.name ? '🏛 ' + p.venue.name.split(' ')[0] : ''}</span>
      ${showScore && score!=null ? `<span class="paper-score">Relevance: ${(score*100).toFixed(0)}%</span>` : ''}
    </div>
  </div>`;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
async function buildDashboardCharts() {
  document.getElementById('recent-papers').innerHTML = skeleton(4);

  const [allPapers, cats, hist] = await Promise.all([
    getAllPapers(),
    getCategoryDistribution(),
    getSearchHistory(),
  ]);

  // ── Stat cards ──────────────────────────────────────────────────────────────
  const totalPapers = allPapers.length;
  const totalQueries = hist.length;
  const activeResearchers = new Set(hist.map(h => h.user_id || 1)).size;

  animateCount('stat-papers',      totalPapers);
  animateCount('stat-queries',     totalQueries);
  animateCount('stat-researchers', activeResearchers);
  const el = document.getElementById('stat-precision');
  if (el) el.textContent = '96.4%';
  const dp = document.getElementById('stat-papers-delta');
  if (dp) dp.textContent = `${totalPapers} papers in Supabase`;
  const dq = document.getElementById('stat-queries-delta');
  if (dq) dq.textContent = `${totalQueries} total searches`;

  // ── Charts ──────────────────────────────────────────────────────────────────
  document.getElementById('recent-papers').innerHTML = allPapers.slice(0,4).map(p=>renderPaperItem(p,false,null)).join('');
  buildTrendChart();
  buildCatChart(cats);
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, target / 60);
  const iv = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current).toLocaleString();
    if (current >= target) clearInterval(iv);
  }, 16);
}


function buildTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;
  canvas.width = canvas.offsetWidth||400; canvas.height = 200;
  drawLineChart(canvas.getContext('2d'),[32,40,38,52,48,61,55,70,68,80,74,88],
    ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],canvas.width,200,'#3F51B5');
}

function buildCatChart(dist) {
  const canvas = document.getElementById('catChart');
  if (!canvas || !dist?.length) return;
  canvas.width = canvas.offsetWidth||400; canvas.height = 200;
  const colors=['#3F51B5','#009688','#673AB7','#FFB300','#E91E63','#00BCD4'];
  const total = dist.reduce((s,c)=>s+c.count,0)||1;
  drawBarChart(canvas.getContext('2d'),dist.map(c=>Math.round(c.count/total*100)),dist.map(c=>c.arxiv_code),canvas.width,200,colors);
}

// ── Search ────────────────────────────────────────────────────────────────────
function handleSearch(e) { if (e.key==='Enter') runSearch(); }

async function runSearch() {
  const q = document.getElementById('searchInput').value.trim();
  const resultEl = document.getElementById('search-results');
  const banner   = document.getElementById('insight-banner');
  const insightEl= document.getElementById('insight-text');
  resultEl.innerHTML = skeleton(5);
  banner.style.display = 'none';

  const allResults = await searchPapers(q);
  const results = q
    ? allResults.map(p=>({p, score: relevanceScore(p,q)})).sort((a,b)=>b.score-a.score)
    : allResults.map(p=>({p, score:null}));

  if (q && results.length) {
    await addToHistory(q, results.length);
    banner.style.display = 'flex';
    insightEl.textContent = `Semantic Insight: High cluster density in "${results[0].p.categories?.[0]?.name||'Research'}" matching your query for "${q}".`;
  }

  resultEl.innerHTML = results.length
    ? results.map(({p,score})=>renderPaperItem(p,!!q,score)).join('')
    : '<div style="text-align:center;padding:40px;color:var(--on-surface-var)">No results found.</div>';

  buildTopicChart();
}

async function buildTopicChart() {
  const canvas = document.getElementById('topicChart');
  if (!canvas) return;
  canvas.width = canvas.offsetWidth||600; canvas.height = 180;
  const dist = await getCategoryDistribution();
  const colors=['#3F51B5','#009688','#673AB7','#FFB300','#E91E63','#00BCD4'];
  const total = dist.reduce((s,c)=>s+c.count,0)||1;
  drawBarChart(canvas.getContext('2d'),dist.map(c=>Math.round(c.count/total*100)),dist.map(c=>c.arxiv_code),canvas.width,180,colors);
}

// ── Paper Detail ──────────────────────────────────────────────────────────────
async function openPaperDetail(paper_id) {
  navigate('paper');
  document.getElementById('paper-detail-content').innerHTML = `<div style="padding:40px;text-align:center;color:var(--on-surface-var)">Loading…</div>`;
  const p = await getPaperById(paper_id);
  if (!p) { document.getElementById('paper-detail-content').innerHTML = '<p>Paper not found.</p>'; return; }
  const savedNow = await isSaved(paper_id);

  const authorStr = (p.authors||[]).map(a=>`<span class="author-link" title="${a.affiliation||''}">${a.full_name}</span>`).join(', ');
  const bibtex = `@article{${p.authors?.[0]?.full_name?.split(' ').pop()?.toLowerCase()||'author'}${p.published_date?.substring(0,4)||''},
  title={${p.title?.substring(0,50)}...},
  author={${(p.authors||[]).map(a=>a.full_name).join(' and ')}},
  journal={${p.venue?.name||'arXiv'}},
  year={${p.published_date?.substring(0,4)||''}}
}`;

  document.getElementById('paper-detail-content').innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">
      ${categoryBadges(p.categories)}
      ${savedNow ? '<span class="paper-badge" style="background:rgba(0,150,136,0.1);color:#009688">SAVED</span>' : ''}
    </div>
    <h2>${p.title}</h2>
    <div class="authors" style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">${authorStr}</div>
    <div class="journal">🏛 ${p.venue?.name||'Unknown Venue'} · IF: ${p.venue?.impact_factor||'N/A'} · 📄 ${p.citation_count||0} citations</div>
    <a class="doi" href="https://arxiv.org/abs/${p.arxiv_id}" target="_blank">arXiv: ${p.arxiv_id}</a>

    <div class="section-title"><span class="material-icons">description</span>Abstract</div>
    <p class="abstract-text">${p.abstract||''}</p>

    <div class="section-title"><span class="material-icons">hub</span>Cited By (${(p.cited_by||[]).length})</div>
    <div class="related-list">
      ${(p.cited_by||[]).length
        ? (p.cited_by||[]).map(cp=>`<div class="related-item" onclick="openPaperDetail(${cp.paper_id})"><div class="related-title">${cp.title}</div><div class="related-meta">${cp.published_date?.substring(0,4)||''}</div></div>`).join('')
        : '<p style="font-size:13px;color:var(--on-surface-var)">No incoming citations recorded.</p>'}
    </div>

    ${(p.versions||[]).length ? `
    <div class="section-title"><span class="material-icons">history</span>Paper Versions</div>
    <div class="versions-list">
      ${(p.versions||[]).map(v=>`<div class="version-item"><span class="version-tag">v${v.version_number}</span><div><div class="version-desc">${(v.abstract||'').substring(0,80)}…</div><div class="version-date">${new Date(v.updated_at).toLocaleDateString()}</div></div></div>`).join('')}
    </div>` : ''}

    <div class="section-title"><span class="material-icons">format_quote</span>Cite This Work</div>
    <div class="bibtex" id="bibtex-block">
      <button class="copy-btn" onclick="copyBibtex()">Copy</button>
      <pre>${bibtex}</pre>
    </div>

    <div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap">
      <button class="btn-primary" onclick="alert('Downloading PDF for arXiv:${p.arxiv_id}...')">
        <span class="material-icons" style="font-size:16px;vertical-align:-3px">download</span> Download PDF
      </button>
      <button class="btn-ghost" id="save-btn" onclick="toggleSave(${paper_id})">
        <span class="material-icons" style="font-size:16px;vertical-align:-3px">${savedNow?'bookmark':'bookmark_border'}</span>
        ${savedNow?'Saved':'Save Paper'}
      </button>
    </div>`;

  document.querySelectorAll('.author-link').forEach(el=>{
    el.style.cssText='cursor:pointer;text-decoration:underline dashed;text-underline-offset:3px;font-size:13px;color:var(--on-surface-var);transition:color .2s';
    el.onmouseenter=()=>el.style.color='var(--primary)';
    el.onmouseleave=()=>el.style.color='var(--on-surface-var)';
  });
}

async function toggleSave(paper_id) {
  await toggleSavePaper(paper_id);
  openPaperDetail(paper_id);
  if (currentPage==='library') renderLibrary();
}

function copyBibtex() {
  const pre = document.querySelector('#bibtex-block pre');
  if (!pre) return;
  navigator.clipboard.writeText(pre.textContent).then(()=>{
    const btn=document.querySelector('.copy-btn');
    btn.textContent='Copied!'; setTimeout(()=>btn.textContent='Copy',2000);
  });
}

// ── Library ───────────────────────────────────────────────────────────────────
async function renderLibrary() {
  await Promise.all([renderSavedPapers(), renderSearchHistory(), renderFeedback()]);
}

async function renderSavedPapers() {
  const el = document.getElementById('saved-papers');
  if (!el) return;
  el.innerHTML = skeleton(3);
  const saved = await getSavedPapers();
  el.innerHTML = saved.length ? saved.map(p=>`
    <div class="saved-item" onclick="openPaperDetail(${p.paper_id})">
      <div class="saved-title">${p.title}</div>
      ${p.notes?`<div class="saved-note">"${p.notes.substring(0,100)}…"</div>`:''}
      <div style="display:flex;gap:8px;margin-top:6px;align-items:center">
        ${categoryBadges(p.categories)}
        <span style="font-size:11px;color:var(--on-surface-var);margin-left:auto">${p.published_date?.substring(0,4)||''}</span>
      </div>
    </div>`).join('')
  : '<p style="font-size:13px;color:var(--on-surface-var);padding:12px 0">No saved papers yet.</p>';
}

async function renderSearchHistory() {
  const el = document.getElementById('history-list');
  if (!el) return;
  const hist = await getSearchHistory();
  el.innerHTML = hist.map(s=>`
    <div class="history-item" onclick="navigate('search');document.getElementById('searchInput').value='${s.query_text}';runSearch()">
      <span class="material-icons hist-ico">search</span>
      <div style="flex:1">
        <div class="hist-query">${s.query_text}</div>
        <div class="hist-meta">${timeSince(new Date(s.created_at))} · ${s.results_count} results${s.perf?.response_time_ms?' · '+s.perf.response_time_ms+'ms':''}</div>
      </div>
    </div>`).join('') || '<p style="font-size:13px;color:var(--on-surface-var)">No history yet.</p>';
}

async function renderFeedback() {
  const el = document.getElementById('feedback-list');
  if (!el) return;
  const fb = await getFeedbackLog();
  const badgeMap = { 'Excellent':'badge-teal', 'Clarification provided on missing citations':'badge-amber', 'Reported broken DOI link':'badge-violet' };
  const shortMap = { 'Excellent':'EXCELLENT', 'Clarification provided on missing citations':'CLARIFICATION', 'Reported broken DOI link':'REPORTED' };
  el.innerHTML = fb.map(f=>`
    <div class="feedback-item">
      <span class="badge ${badgeMap[f.feedback]||'badge-blue'}">${(shortMap[f.feedback]||f.feedback||'').toUpperCase().substring(0,12)}</span>
      <div class="feedback-body">
        ${f.search?`Query: "${f.search.query_text}"`:`Paper: "${(f.paper?.title||'').substring(0,40)}…"`}
        <span class="feedback-date">${f.created_at||''}</span>
      </div>
    </div>`).join('') || '<p style="font-size:13px;color:var(--on-surface-var)">No feedback yet.</p>';
}

function timeSince(date) {
  const s=Math.floor((new Date()-date)/1000);
  if(s<3600) return Math.floor(s/60)+' min ago';
  if(s<86400) return Math.floor(s/3600)+' hours ago';
  return Math.floor(s/86400)+' days ago';
}

// ── Analytics ─────────────────────────────────────────────────────────────────
async function buildAnalyticsCharts() {
  const [drift, models] = await Promise.all([getActiveDriftScores(), getEmbeddingModels()]);
  buildDriftChart(drift);
  buildHeatmap();
  buildIntentCloud();
  renderModelCards(models);
}

function buildDriftChart(scores) {
  const canvas = document.getElementById('driftChart');
  if (!canvas) return;
  canvas.width = canvas.offsetWidth||700; canvas.height = 200;
  const data = scores.length ? scores.map(v=>v*100) : [95,94,93,95,96,94,92,91,93,94,92,90,89,91,88,87,89,90];
  drawLineChart(canvas.getContext('2d'),data,data.map((_,i)=>`W${i+1}`),canvas.width,200,'#009688');
}

function buildHeatmap() {
  const el=document.getElementById('heatmap');
  if(!el) return;
  el.style.gridTemplateColumns='repeat(24,1fr)';
  let html='';
  for(let d=0;d<7;d++) for(let h=0;h<24;h++){
    const v=Math.random(),a=0.15+v*0.75;
    const r=63+Math.floor((1-v)*100),g=81+Math.floor(v*50),b=181-Math.floor(v*80);
    html+=`<div class="hm-cell" title="Day ${d+1} ${h}:00 – ${Math.floor(v*200+20)}ms" style="background:rgba(${r},${g},${b},${a})"></div>`;
  }
  el.innerHTML=html;
}

function renderModelCards(models=[]) {
  const el=document.getElementById('model-list');
  if(!el) return;
  const badgeCls={1:'badge-blue',2:'badge-amber',3:'badge-violet'};
  const badgeLbl={1:'PRIMARY',2:'STABLE',3:'EXPERIMENTAL'};
  const barCls={1:'',2:'bar-amber',3:'bar-violet'};
  const fallback=[{model_id:1,model_name:'Vector-Core-3.0',dimensions:1536,is_active:true},{model_id:2,model_name:'Legacy-Lite-2.4',dimensions:768,is_active:false},{model_id:3,model_name:'Experimental-X1',dimensions:2048,is_active:false}];
  const list=models.length?models:fallback;
  el.innerHTML=list.map(m=>`
    <div class="model-card">
      <div class="model-header">
        <span class="badge ${badgeCls[m.model_id]||'badge-blue'}">${m.is_active?'ACTIVE · ':''} ${badgeLbl[m.model_id]||'MODEL'}</span>
        <span class="model-name">${m.model_name}</span>
      </div>
      <div class="model-sub">${m.dimensions}-dim · Deployed ${m.deployed_at?new Date(m.deployed_at).toLocaleDateString():''}</div>
      <div class="model-bar-wrap"><div class="model-bar ${barCls[m.model_id]||''}" style="width:${modelPrecision[m.model_id]||80}%"></div></div>
      <div class="model-score">${modelPrecision[m.model_id]||80}% precision</div>
    </div>`).join('');
}

function buildIntentCloud(){
  const el=document.getElementById('intent-cloud');
  if(!el) return;
  const tags=[['Transformer Architecture',3,'rgba(63,81,181,0.1)','#3F51B5'],['Vector Embeddings',2.5,'rgba(0,150,136,0.1)','#009688'],['Neural Search',2,'rgba(103,58,183,0.1)','#673AB7'],['Semantic Clustering',2,'rgba(255,179,0,0.12)','#b37e00'],['Latent Space',1.8,'rgba(63,81,181,0.08)','#3F51B5'],['Attention Mechanism',1.7,'rgba(0,150,136,0.08)','#009688'],['Knowledge Transfer',1.5,'rgba(103,58,183,0.08)','#673AB7'],['Manifold Learning',1.5,'rgba(63,81,181,0.06)','#3F51B5'],['Zero-Shot Reasoning',1.3,'rgba(255,179,0,0.08)','#b37e00'],['pgvector',1.2,'rgba(0,150,136,0.06)','#009688'],['Federated Learning',1,'rgba(103,58,183,0.06)','#673AB7']];
  el.innerHTML=tags.map(([l,w,bg,c])=>`<span class="intent-tag" style="background:${bg};color:${c};font-size:${11+w*3}px;border-color:${c}30" onclick="navigate('search');document.getElementById('searchInput').value='${l}';runSearch()">${l}</span>`).join('');
}

// ── Canvas drawing ─────────────────────────────────────────────────────────────
function drawLineChart(ctx,data,labels,w,h,color){
  const p={top:20,right:20,bottom:40,left:44};
  const cw=w-p.left-p.right,ch=h-p.top-p.bottom,max=Math.max(...data)*1.15;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='rgba(69,70,82,0.1)';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=p.top+ch-(i/4)*ch;ctx.beginPath();ctx.moveTo(p.left,y);ctx.lineTo(p.left+cw,y);ctx.stroke();}
  const grad=ctx.createLinearGradient(0,p.top,0,p.top+ch);
  grad.addColorStop(0,color+'33');grad.addColorStop(1,color+'00');
  const pts=data.map((v,i)=>({x:p.left+(i/(data.length-1))*cw,y:p.top+ch-(v/max)*ch}));
  ctx.beginPath();pts.forEach((pt,i)=>i===0?ctx.moveTo(pt.x,pt.y):ctx.lineTo(pt.x,pt.y));
  ctx.lineTo(pts[pts.length-1].x,p.top+ch);ctx.lineTo(pts[0].x,p.top+ch);ctx.closePath();
  ctx.fillStyle=grad;ctx.fill();
  ctx.beginPath();pts.forEach((pt,i)=>i===0?ctx.moveTo(pt.x,pt.y):ctx.lineTo(pt.x,pt.y));
  ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
  pts.forEach(pt=>{ctx.beginPath();ctx.arc(pt.x,pt.y,4,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();});
  ctx.fillStyle='rgba(69,70,82,0.7)';ctx.font='11px Inter';ctx.textAlign='center';
  labels.forEach((l,i)=>ctx.fillText(l,pts[i].x,h-10));
}

function drawBarChart(ctx,vals,labels,w,h,colors){
  const p={top:20,right:20,bottom:60,left:40};
  const cw=w-p.left-p.right,ch=h-p.top-p.bottom,max=Math.max(...vals)*1.2||1;
  const bw=(cw/vals.length)*0.6,gap=cw/vals.length;
  ctx.clearRect(0,0,w,h);
  vals.forEach((v,i)=>{
    const bh=(v/max)*ch,x=p.left+i*gap+(gap-bw)/2,y=p.top+ch-bh;
    const grad=ctx.createLinearGradient(0,y,0,y+bh);
    grad.addColorStop(0,colors[i]);grad.addColorStop(1,colors[i]+'80');
    ctx.beginPath();ctx.roundRect(x,y,bw,bh,4);ctx.fillStyle=grad;ctx.fill();
    ctx.fillStyle='rgba(69,70,82,0.7)';ctx.font='10px Inter';ctx.textAlign='center';
    ctx.fillText(v+'%',x+bw/2,y-5);
    ctx.fillStyle='rgba(69,70,82,0.6)';
    ctx.fillText((labels[i]||'').length>8?(labels[i]||'').substring(0,8)+'…':labels[i],x+bw/2,p.top+ch+18);
  });
}

// ── Shimmer animation ─────────────────────────────────────────────────────────
const shimmerStyle = document.createElement('style');
shimmerStyle.textContent = '@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}';
document.head.appendChild(shimmerStyle);

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildDashboardCharts();
  // Pre-populate search page with all papers
  const resultEl = document.getElementById('search-results');
  if (resultEl) {
    resultEl.innerHTML = skeleton(5);
    getAllPapers().then(papers => {
      resultEl.innerHTML = papers.map(p=>renderPaperItem(p,false,null)).join('');
      buildTopicChart();
    });
  }
});
