const express = require('express');
const router  = express.Router();
const pool    = require('../db').pool;

// ── GET /api/library/saved?user_id=1
// Returns user_saved_papers joined with full paper + venue + authors + categories.
router.get('/saved', async (req, res) => {
  const userId = parseInt(req.query.user_id) || 1;
  try {
    const { rows } = await pool.query(`
      SELECT
        usp.saved_id,
        usp.saved_at,
        usp.notes,
        p.paper_id,
        p.title,
        p.abstract,
        p.arxiv_id,
        p.published_date,
        v.name AS venue_name,
        v.impact_factor,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'author_id', a.author_id, 'full_name', a.full_name,
            'affiliation', a.affiliation, 'orcid_id', a.orcid_id
          )) FILTER (WHERE a.author_id IS NOT NULL), '[]'
        ) AS authors,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'category_id', cat.category_id, 'name', cat.name, 'arxiv_code', cat.arxiv_code
          )) FILTER (WHERE cat.category_id IS NOT NULL), '[]'
        ) AS categories
      FROM user_saved_papers usp
      JOIN papers            p   ON p.paper_id      = usp.paper_id
      LEFT JOIN venue        v   ON v.venue_id       = p.venue_id
      LEFT JOIN paper_authors pa ON pa.paper_id      = p.paper_id
      LEFT JOIN authors      a   ON a.author_id      = pa.author_id
      LEFT JOIN paper_categories pc ON pc.paper_id   = p.paper_id
      LEFT JOIN categories   cat ON cat.category_id  = pc.category_id
      WHERE usp.user_id = $1
      GROUP BY usp.saved_id, p.paper_id, v.venue_id
      ORDER BY usp.saved_at DESC
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /library/saved]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/library/saved
// Body: { user_id, paper_id, notes? }
router.post('/saved', async (req, res) => {
  const { user_id = 1, paper_id, notes = '' } = req.body;
  if (!paper_id) return res.status(400).json({ error: 'paper_id is required' });
  try {
    // Upsert – ignore if already saved
    const { rows } = await pool.query(`
      INSERT INTO user_saved_papers (user_id, paper_id, saved_at, notes)
      VALUES ($1, $2, NOW(), $3)
      ON CONFLICT DO NOTHING
      RETURNING *
    `, [user_id, paper_id, notes]);
    res.status(201).json(rows[0] || { message: 'Already saved' });
  } catch (err) {
    console.error('[POST /library/saved]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /api/library/saved/:savedId
// Update notes on a saved paper. Body: { notes }
router.patch('/saved/:savedId', async (req, res) => {
  const { savedId } = req.params;
  const { notes }   = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE user_saved_papers SET notes = $1 WHERE saved_id = $2 RETURNING *`,
      [notes, savedId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Saved record not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('[PATCH /library/saved]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/library/saved/:savedId
router.delete('/saved/:savedId', async (req, res) => {
  const { savedId } = req.params;
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM user_saved_papers WHERE saved_id = $1`, [savedId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Removed from library' });
  } catch (err) {
    console.error('[DELETE /library/saved]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/library/history?user_id=1
// Returns search_history joined with query_performance.
router.get('/history', async (req, res) => {
  const userId = parseInt(req.query.user_id) || 1;
  try {
    const { rows } = await pool.query(`
      SELECT
        sh.search_id,
        sh.query_text,
        sh.results_count,
        sh.created_at,
        qp.response_time_ms,
        qp.cache_hit,
        qp.results_returned
      FROM search_history sh
      LEFT JOIN query_performance qp ON qp.search_id = sh.search_id
      WHERE sh.user_id = $1
      ORDER BY sh.created_at DESC
      LIMIT 50
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /library/history]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/library/feedback?user_id=1
// Returns search_feedback joined with paper title and search query.
router.get('/feedback', async (req, res) => {
  const userId = parseInt(req.query.user_id) || 1;
  try {
    const { rows } = await pool.query(`
      SELECT
        sf.feedback_id,
        sf.relevance_score,
        sf.feedback,
        sh.query_text,
        sh.created_at,
        p.paper_id,
        p.title AS paper_title,
        p.arxiv_id
      FROM search_feedback sf
      JOIN search_history sh ON sh.search_id = sf.search_id
      JOIN papers        p  ON p.paper_id    = sf.paper_id
      WHERE sh.user_id = $1
      ORDER BY sh.created_at DESC
    `, [userId]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /library/feedback]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/library/feedback
// Body: { search_id, paper_id, relevance_score, feedback }
router.post('/feedback', async (req, res) => {
  const { search_id, paper_id, relevance_score, feedback } = req.body;
  if (!search_id || !paper_id) return res.status(400).json({ error: 'search_id and paper_id required' });
  try {
    const { rows } = await pool.query(`
      INSERT INTO search_feedback (search_id, paper_id, relevance_score, feedback)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [search_id, paper_id, relevance_score ?? null, feedback ?? null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[POST /library/feedback]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
