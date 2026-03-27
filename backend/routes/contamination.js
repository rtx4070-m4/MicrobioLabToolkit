'use strict';
const express = require('express');
const router  = express.Router();

// POST /api/contamination/assess
router.post('/assess', (req, res) => {
  const { particles, exposureTime, viableFraction, sampleVolume } = req.body;
  if ([particles, exposureTime, viableFraction, sampleVolume].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'particles, exposureTime, viableFraction, sampleVolume required.' });

  const P  = Number(particles);
  const T  = Number(exposureTime);
  const VF = Number(viableFraction);
  const VS = Number(sampleVolume);

  const SETTLING_RATE = 1e-3;
  const lambda = P * VF * SETTLING_RATE * T / VS;
  const probability = (1 - Math.exp(-lambda)) * 100;
  const riskLevel = probability < 1 ? 'very_low' : probability < 5 ? 'low' : probability < 20 ? 'moderate' : probability < 50 ? 'high' : 'very_high';

  return res.json({
    success: true,
    data: { probability: parseFloat(probability.toFixed(4)), lambda: parseFloat(lambda.toFixed(6)), riskLevel },
    timestamp: new Date().toISOString(),
    calculator: 'contamination'
  });
});

module.exports = router;
