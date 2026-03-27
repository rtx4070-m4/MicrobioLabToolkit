'use strict';
const express = require('express');
const router  = express.Router();

// POST /api/pcr/efficiency
router.post('/efficiency', (req, res) => {
  const { slope, r2, cq } = req.body;
  if (isNaN(Number(slope)))
    return res.status(400).json({ success: false, error: 'slope required.' });

  const S = Number(slope);
  const efficiency = (Math.pow(10, -1 / S) - 1) * 100;
  const isAcceptable = efficiency >= 90 && efficiency <= 110;
  const R2 = isNaN(Number(r2)) ? null : Number(r2);
  const qualityRating = R2 === null ? 'unknown' : R2 >= 0.99 ? 'excellent' : R2 >= 0.98 ? 'good' : 'poor';

  return res.json({
    success: true,
    data: { efficiency: parseFloat(efficiency.toFixed(2)), efficiencyFraction: efficiency / 100, isAcceptable, qualityRating, slope: S, r2: R2 },
    timestamp: new Date().toISOString(),
    calculator: 'pcr-efficiency'
  });
});

module.exports = router;
