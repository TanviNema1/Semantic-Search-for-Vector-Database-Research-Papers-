const express = require('express');
const router  = express.Router();
const pool    = require('../db').pool;

// ── GET /api/authors
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT a.*,
        COUNT(DISTINCT pa.paper_id) AS paper_count
      FROM authors a
      LEFT JOIN paper_authors pa ON pa.author_id = a.author_id
      GROUP BY a.author_id
      ORDER BY paper_count DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('[GET /authors]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/authors/:id/papers
router.get('/:id/papers', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.paper_id, p.title, p.arxiv_id, p.published_date,
             v.name AS venue_name, pa.author_order
      FROM paper_authors pa
      JOIN papers p ON p.paper_id = pa.paper_id
      LEFT JOIN venue v ON v.venue_id = p.venue_id
      WHERE pa.author_id = $1
      ORDER BY p.published_date DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /authors/:id/papers]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/categories
router.get('/categories', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.*, COUNT(pc.paper_id) AS paper_count
      FROM categories c
      LEFT JOIN paper_categories pc ON pc.category_id = c.category_id
      GROUP BY c.category_id ORDER BY paper_count DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/venues
router.get('/venues', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT v.*, COUNT(p.paper_id) AS paper_count
      FROM venue v
      LEFT JOIN papers p ON p.venue_id = v.venue_id
      GROUP BY v.venue_id ORDER BY paper_count DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/citations?paper_id=1
router.get('/citations', async (req, res) => {
  const { paper_id, direction = 'cited_by' } = req.query;
  if (!paper_id) return res.status(400).json({ error: 'paper_id required' });
  try {
    const col  = direction === 'cites' ? 'citing_paper_id' : 'cited_paper_id';
    const join = direction === 'cites' ? 'cited_paper_id'  : 'citing_paper_id';
    const { rows } = await pool.query(`
      SELECT c.citation_context,
             p.paper_id, p.title, p.arxiv_id, p.published_date
      FROM citations c
      JOIN papers p ON p.paper_id = c.${join}
      WHERE c.${col} = $1
    `, [paper_id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
