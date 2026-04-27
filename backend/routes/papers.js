const express = require('express');
const router  = express.Router();
const pool    = require('../db').pool;

// ── GET /api/papers ───────────────────────────────────────────────────────────
// Returns all papers joined with venue, authors, categories, citation count.
// Optional query params: ?category=cs.LG  ?venue_id=1  ?year=2023
router.get('/', async (req, res) => {
  try {
    const conditions = [];
    const values     = [];

    if (req.query.category) {
      values.push(req.query.category);
      conditions.push(`EXISTS (
        SELECT 1 FROM paper_categories pc2
        JOIN categories cat ON cat.category_id = pc2.category_id
        WHERE pc2.paper_id = p.paper_id AND cat.arxiv_code = $${values.length}
      )`);
    }
    if (req.query.venue_id) {
      values.push(req.query.venue_id);
      conditions.push(`p.venue_id = $${values.length}`);
    }
    if (req.query.year) {
      values.push(req.query.year);
      conditions.push(`EXTRACT(YEAR FROM p.published_date) = $${values.length}`);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const sql = `
      SELECT
        p.paper_id,
        p.title,
        p.abstract,
        p.arxiv_id,
        p.published_date,
        p.created_at,
        v.venue_id,
        v.name           AS venue_name,
        v.publisher,
        v.impact_factor,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'author_id',  a.author_id,
            'full_name',  a.full_name,
            'affiliation',a.affiliation,
            'orcid_id',   a.orcid_id,
            'author_order', pa.author_order
          )) FILTER (WHERE a.author_id IS NOT NULL), '[]'
        ) AS authors,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'category_id', cat.category_id,
            'name',        cat.name,
            'arxiv_code',  cat.arxiv_code
          )) FILTER (WHERE cat.category_id IS NOT NULL), '[]'
        ) AS categories,
        COUNT(DISTINCT c.citation_id) AS citation_count
      FROM papers p
      LEFT JOIN venue          v   ON v.venue_id       = p.venue_id
      LEFT JOIN paper_authors  pa  ON pa.paper_id      = p.paper_id
      LEFT JOIN authors        a   ON a.author_id      = pa.author_id
      LEFT JOIN paper_categories pc ON pc.paper_id     = p.paper_id
      LEFT JOIN categories     cat ON cat.category_id  = pc.category_id
      LEFT JOIN citations      c   ON c.cited_paper_id = p.paper_id
      ${where}
      GROUP BY p.paper_id, v.venue_id
      ORDER BY p.published_date DESC
    `;
    const { rows } = await pool.query(sql, values);
    res.json(rows);
  } catch (err) {
    console.error('[GET /papers]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/papers/:id ───────────────────────────────────────────────────────
// Full paper detail: same joins + versions + cited-by list
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Main paper row
    const paperSql = `
      SELECT
        p.*,
        v.name AS venue_name, v.publisher, v.impact_factor,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'author_id',   a.author_id,
            'full_name',   a.full_name,
            'affiliation', a.affiliation,
            'email',       a.email,
            'orcid_id',    a.orcid_id,
            'author_order',pa.author_order
          )) FILTER (WHERE a.author_id IS NOT NULL), '[]'
        ) AS authors,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'category_id', cat.category_id,
            'name',        cat.name,
            'arxiv_code',  cat.arxiv_code
          )) FILTER (WHERE cat.category_id IS NOT NULL), '[]'
        ) AS categories,
        COUNT(DISTINCT c.citation_id) AS citation_count
      FROM papers p
      LEFT JOIN venue          v   ON v.venue_id       = p.venue_id
      LEFT JOIN paper_authors  pa  ON pa.paper_id      = p.paper_id
      LEFT JOIN authors        a   ON a.author_id      = pa.author_id
      LEFT JOIN paper_categories pc ON pc.paper_id     = p.paper_id
      LEFT JOIN categories     cat ON cat.category_id  = pc.category_id
      LEFT JOIN citations      c   ON c.cited_paper_id = p.paper_id
      WHERE p.paper_id = $1
      GROUP BY p.paper_id, v.venue_id
    `;
    const { rows: paperRows } = await pool.query(paperSql, [id]);
    if (!paperRows.length) return res.status(404).json({ error: 'Paper not found' });

    // Versions
    const verSql = `
      SELECT version_id, version_number, abstract, updated_at
      FROM paper_versions WHERE paper_id = $1 ORDER BY version_number DESC
    `;
    const { rows: versions } = await pool.query(verSql, [id]);

    // Cited-by papers
    const citedBySql = `
      SELECT p.paper_id, p.title, p.arxiv_id, p.published_date, c.citation_context
      FROM citations c
      JOIN papers p ON p.paper_id = c.citing_paper_id
      WHERE c.cited_paper_id = $1
    `;
    const { rows: cited_by } = await pool.query(citedBySql, [id]);

    res.json({ ...paperRows[0], versions, cited_by });
  } catch (err) {
    console.error('[GET /papers/:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
