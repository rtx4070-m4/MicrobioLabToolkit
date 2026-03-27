'use strict';
/**
 * MicroLab Calculator Suite — Express API Server
 */

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const { Pool }   = require('pg');
const path       = require('path');

const growthRoutes        = require('./routes/growth');
const cfuRoutes           = require('./routes/cfu');
const dilutionRoutes      = require('./routes/dilution');
const pcrRoutes           = require('./routes/pcr');
const mutationRoutes      = require('./routes/mutation');
const micRoutes           = require('./routes/mic');
const biofilmRoutes       = require('./routes/biofilm');
const contaminationRoutes = require('./routes/contamination');
const experimentRoutes    = require('./routes/experiments');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── PostgreSQL pool ──────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'microlab',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

app.locals.db = pool;

// ── Middleware ───────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(morgan('[:date[iso]] :method :url :status :response-time ms'));

// ── Static frontend ──────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ── API routes ───────────────────────────────────
app.use('/api/growth',        growthRoutes);
app.use('/api/cfu',           cfuRoutes);
app.use('/api/dilution',      dilutionRoutes);
app.use('/api/pcr',           pcrRoutes);
app.use('/api/mutation',      mutationRoutes);
app.use('/api/mic',           micRoutes);
app.use('/api/biofilm',       biofilmRoutes);
app.use('/api/contamination', contaminationRoutes);
app.use('/api/experiments',   experimentRoutes);

// ── Health check ─────────────────────────────────
app.get('/api/health', async (req, res) => {
  let dbStatus = 'unknown';
  try {
    await pool.query('SELECT 1');
    dbStatus = 'connected';
  } catch (e) {
    dbStatus = 'disconnected';
  }
  res.json({
    status: 'ok',
    version: '1.0.0',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// ── Catch-all: serve frontend ─────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Error handler ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: err.message });
});

// ── Start ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`MicroLab API running on http://localhost:${PORT}`);
});

module.exports = app;
