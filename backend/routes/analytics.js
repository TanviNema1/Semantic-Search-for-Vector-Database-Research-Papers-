const express = require('express');
const router  = express.Router();
const pool    = require('../db').pool;

// ── GET /api/analytics/drift?model_id=1
// Returns embeddings_drift rows joined with embedding_models for the given (or active) model.
router.get('/drift', async (req, res) => {
  try {
    const modelId = req.query.model_id
      ? parseInt(req.query.model_id)
      : null;

    const sql = modelId
      ? `SELECT ed.*, em.model_name, em.dimensions
         FROM embeddings_drift ed
         JOIN embedding_models em ON em.model_id = ed.model_id
         WHERE ed.model_id = $1
         ORDER BY ed.measured_at ASC`
      : `SELECT ed.*, em.model_name, em.dimensions
         FROM embeddings_drift ed
         JOIN embedding_models em ON em.model_id = ed.model_id
         WHERE em.is_active = true
         ORDER BY ed.measured_at ASC`;

    const values = modelId ? [modelId] : [];
    const { rows } = await pool.query(sql, values);
    res.json(rows);
  } catch (err) {
    console.error('[GET /analytics/drift]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/analytics/models
// Returns all embedding_models with their latest precision from query_performance.
router.get('/models', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT em.*,
        AVG(qp.response_time_ms)   AS avg_latency_ms,
        COUNT(qp.query_id)         AS total_queries,
        SUM(CASE WHEN qp.cache_hit THEN 1 ELSE 0 END) AS cache_hits
      FROM embedding_models em
      LEFT JOIN search_history sh ON true   -- all queries go through active model
      LEFT JOIN query_performance qp ON qp.search_id = sh.search_id
      GROUP BY em.model_id
      ORDER BY em.model_id
    `);
    res.json(rows);
  } catch (err) {
    console.error('[GET /analytics/models]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/analytics/query-performance
// Returns recent query_performance rows joined with search_history.
router.get('/query-performance', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const { rows } = await pool.query(`
      SELECT qp.*, sh.query_text, sh.user_id, sh.results_count
      FROM query_performance qp
      JOIN search_history sh ON sh.search_id = qp.search_id
      ORDER BY qp.executed_at DESC
      LIMIT $1
    `, [limit]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /analytics/query-performance]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/analytics/categories
// Returns category distribution (paper count per category).
router.get('/categories', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.category_id, c.name, c.arxiv_code,
             COUNT(pc.paper_id) AS paper_count
      FROM categories c
      LEFT JOIN paper_categories pc ON pc.category_id = c.category_id
      GROUP BY c.category_id
      ORDER BY paper_count DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('[GET /analytics/categories]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/analytics/stats
// Dashboard top-level stats: total papers, total queries today, active researchers, avg precision.
router.get('/stats', async (req, res) => {
  try {
    const [papers, queries, users, latency] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS total FROM papers`),
      pool.query(`SELECT COUNT(*) AS today FROM search_history WHERE created_at >= CURRENT_DATE`),
      pool.query(`SELECT COUNT(DISTINCT user_id) AS active FROM search_history WHERE created_at >= NOW() - INTERVAL '30 days'`),
      pool.query(`SELECT ROUND(AVG(response_time_ms)) AS avg_ms FROM query_performance WHERE executed_at >= NOW() - INTERVAL '7 days'`),
    ]);
    res.json({
      total_papers:        parseInt(papers.rows[0].total),
      queries_today:       parseInt(queries.rows[0].today),
      active_researchers:  parseInt(users.rows[0].active),
      avg_latency_ms:      parseInt(latency.rows[0].avg_ms) || 0,
    });
  } catch (err) {
    console.error('[GET /analytics/stats]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
