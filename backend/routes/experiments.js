'use strict';
const express = require('express');
const router  = express.Router();

// GET /api/experiments — list recent experiments
router.get('/', async (req, res) => {
  const db = req.app.locals.db;
  try {
    const limit  = Math.min(100, parseInt(req.query.limit || '20'));
    const offset = parseInt(req.query.offset || '0');
    const { rows } = await db.query(
      'SELECT * FROM experiments ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    return res.json({ success: true, data: rows, count: rows.length });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/experiments — save an experiment
router.post('/', async (req, res) => {
  const db = req.app.locals.db;
  const { calculator, inputs, result, notes } = req.body;
  if (!calculator || !inputs || !result)
    return res.status(400).json({ success: false, error: 'calculator, inputs, result required.' });

  try {
    const { rows } = await db.query(
      `INSERT INTO experiments (calculator, inputs, result, notes)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [calculator, JSON.stringify(inputs), JSON.stringify(result), notes || null]
    );
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/experiments/:id
router.delete('/:id', async (req, res) => {
  const db = req.app.locals.db;
  try {
    await db.query('DELETE FROM experiments WHERE id = $1', [req.params.id]);
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
