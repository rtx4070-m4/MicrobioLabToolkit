'use strict';
const express = require('express');
const router  = express.Router();

// POST /api/biofilm/index
router.post('/index', (req, res) => {
  const { odBiofilm, odBlank, odPlanktonic } = req.body;
  if ([odBiofilm, odBlank, odPlanktonic].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'odBiofilm, odBlank, odPlanktonic required.' });

  const ODB = Number(odBiofilm), ODBK = Number(odBlank), ODP = Number(odPlanktonic);
  if (ODP <= 0) return res.status(400).json({ success: false, error: 'odPlanktonic must be > 0.' });

  const bgi = (ODB - ODBK) / ODP;
  const classification = bgi <= 0.1 ? 'non_producer' : bgi <= 0.5 ? 'weak' : bgi <= 1.0 ? 'moderate' : 'strong';

  return res.json({
    success: true,
    data: { bgi: parseFloat(bgi.toFixed(4)), classification },
    timestamp: new Date().toISOString(),
    calculator: 'biofilm'
  });
});

module.exports = router;
