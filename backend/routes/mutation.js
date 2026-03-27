'use strict';
const express = require('express');
const router  = express.Router();

// POST /api/mutation/rate
router.post('/rate', (req, res) => {
  const { mutants, finalPop, initialPop } = req.body;
  if ([mutants, finalPop, initialPop].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'mutants, finalPop, initialPop required.' });

  const r = Number(mutants), N = Number(finalPop), N0 = Number(initialPop);
  if (N <= N0) return res.status(400).json({ success: false, error: 'finalPop must be > initialPop.' });

  const denom = N * Math.log(N / N0);
  const mu    = r / denom;
  const gens  = Math.log2(N / N0);

  return res.json({
    success: true,
    data: { mutationRate: mu, mutationRateSci: mu.toExponential(4), generations: parseFloat(gens.toFixed(2)), expectedMutants: parseFloat((mu * denom).toFixed(3)) },
    timestamp: new Date().toISOString(),
    calculator: 'mutation-rate'
  });
});

module.exports = router;
