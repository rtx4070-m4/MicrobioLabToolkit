'use strict';
const express = require('express');
const router  = express.Router();

/**
 * POST /api/growth/rate
 * Body: { n1, n2, t1, t2 }
 * Returns: { mu, doublingTime, generationTimeMin }
 */
router.post('/rate', (req, res) => {
  try {
    const { n1, n2, t1, t2 } = req.body;

    if ([n1, n2, t1, t2].some(v => v === undefined || v === null || isNaN(Number(v))))
      return res.status(400).json({ success: false, error: 'All fields (n1, n2, t1, t2) are required and must be numeric.' });

    const N1 = Number(n1), N2 = Number(n2), T1 = Number(t1), T2 = Number(t2);
    if (N1 <= 0 || N2 <= 0) return res.status(400).json({ success: false, error: 'Cell counts must be > 0.' });
    if (T2 <= T1)            return res.status(400).json({ success: false, error: 't2 must be greater than t1.' });

    const mu = (Math.log(N2) - Math.log(N1)) / (T2 - T1);
    const doublingTime = Math.LN2 / mu;
    const generationTimeMin = doublingTime * 60;

    return res.json({
      success: true,
      data: { mu, doublingTime, generationTimeMin },
      timestamp: new Date().toISOString(),
      calculator: 'growth-rate'
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/growth/curve
 * Body: { n0, mu, tStart, tEnd, steps? }
 * Returns: array of { time, count }
 */
router.post('/curve', (req, res) => {
  const { n0, mu, tStart = 0, tEnd, steps = 50 } = req.body;
  if ([n0, mu, tEnd].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'n0, mu, tEnd required.' });

  const N0 = Number(n0), MU = Number(mu), T1 = Number(tStart), T2 = Number(tEnd);
  const STEPS = Math.min(200, Math.max(1, parseInt(steps)));

  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = T1 + (T2 - T1) * i / STEPS;
    return { time: parseFloat(t.toFixed(4)), count: N0 * Math.exp(MU * (t - T1)) };
  });

  return res.json({ success: true, data: points, calculator: 'growth-curve', timestamp: new Date().toISOString() });
});

/**
 * POST /api/growth/doubling
 * Body: { mu } or { n1, n2, time }
 */
router.post('/doubling', (req, res) => {
  let { mu, n1, n2, time } = req.body;

  if (mu !== undefined && !isNaN(Number(mu))) {
    mu = Number(mu);
  } else {
    if ([n1, n2, time].some(v => isNaN(Number(v))))
      return res.status(400).json({ success: false, error: 'Provide mu, or n1 + n2 + time.' });
    const N1 = Number(n1), N2 = Number(n2), T = Number(time);
    if (N1 <= 0 || N2 <= 0 || T <= 0)
      return res.status(400).json({ success: false, error: 'All values must be positive.' });
    mu = (Math.log(N2) - Math.log(N1)) / T;
  }

  if (mu <= 0)
    return res.status(400).json({ success: false, error: 'Growth rate must be positive.' });

  const td = Math.LN2 / Number(mu);
  return res.json({
    success: true,
    data: { doublingTime: td, mu, generationsPerHour: 1 / td },
    timestamp: new Date().toISOString(),
    calculator: 'doubling-time'
  });
});

module.exports = router;
