const express = require('express');
const router  = express.Router();
const pool    = require('../db').pool;

// ── GET /api/search?q=...&category=...&year=...&sort=relevance|date|citations
// Full-text ILIKE search across title + abstract + author names + arxiv_code.
// Optionally also does pgvector cosine similarity if embedding_vector is populated.
router.get('/', async (req, res) => {
  const { q = '', category, year, sort = 'relevance' } = req.query;

  if (!q.trim()) return res.json([]);

  try {
    const searchTerm = `%${q.trim()}%`;
    const values     = [searchTerm];

    const catFilter  = category ? `AND EXISTS (
      SELECT 1 FROM paper_categories pc2
      JOIN categories cat2 ON cat2.category_id = pc2.category_id
      WHERE pc2.paper_id = p.paper_id AND cat2.arxiv_code = '${category}'
    )` : '';

    const yearFilter = year
      ? `AND EXTRACT(YEAR FROM p.published_date) = ${parseInt(year)}`
      : '';

    // Sort clause
    const sortMap = {
      date:      'p.published_date DESC',
      citations: 'citation_count DESC',
      relevance: `(
        (CASE WHEN LOWER(p.title)    ILIKE $1 THEN 4 ELSE 0 END) +
        (CASE WHEN LOWER(p.abstract) ILIKE $1 THEN 2 ELSE 0 END)
      ) DESC, p.published_date DESC`,
    };
    const orderBy = sortMap[sort] || sortMap.relevance;

    const sql = `
      SELECT
        p.paper_id,
        p.title,
        p.abstract,
        p.arxiv_id,
        p.published_date,
        v.name          AS venue_name,
        v.impact_factor,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object(
            'author_id',  a.author_id,
            'full_name',  a.full_name,
            'affiliation',a.affiliation,
            'orcid_id',   a.orcid_id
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
      LEFT JOIN venue            v   ON v.venue_id       = p.venue_id
      LEFT JOIN paper_authors    pa  ON pa.paper_id      = p.paper_id
      LEFT JOIN authors          a   ON a.author_id      = pa.author_id
      LEFT JOIN paper_categories pc  ON pc.paper_id      = p.paper_id
      LEFT JOIN categories       cat ON cat.category_id  = pc.category_id
      LEFT JOIN citations        c   ON c.cited_paper_id = p.paper_id
      WHERE (
        LOWER(p.title)    ILIKE $1 OR
        LOWER(p.abstract) ILIKE $1 OR
        LOWER(a.full_name) ILIKE $1 OR
        LOWER(cat.arxiv_code) ILIKE $1 OR
        LOWER(cat.name) ILIKE $1
      )
      ${catFilter}
      ${yearFilter}
      GROUP BY p.paper_id, v.venue_id
      ORDER BY ${orderBy}
    `;
    const { rows } = await pool.query(sql, values);

    // Record to search_history (user_id = 1 as default for now)
    const userId = parseInt(req.query.user_id) || 1;
    await pool.query(
      `INSERT INTO search_history (query_text, user_id, results_count, created_at)
       VALUES ($1, $2, $3, NOW())`,
      [q.trim(), userId, rows.length]
    ).catch(() => {}); // non-fatal

    res.json(rows);
  } catch (err) {
    console.error('[GET /search]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
