require('dotenv').config();
const express    = require('express');
const cors       = require('cors');

const papersRouter    = require('./routes/papers');
const searchRouter    = require('./routes/search');
const analyticsRouter = require('./routes/analytics');
const libraryRouter   = require('./routes/library');
const miscRouter      = require('./routes/misc');

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5500',
  methods: ['GET','POST','PATCH','DELETE'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/papers',    papersRouter);
app.use('/api/search',    searchRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/library',   libraryRouter);
app.use('/api',           miscRouter);  // /api/authors, /api/categories, /api/venues, /api/citations

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ── 404 handler ────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ───────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Unhandled error]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ──────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  Semantic Lab API  →  http://localhost:${PORT}/api`);
  console.log(`  Health check      →  http://localhost:${PORT}/api/health\n`);
});
