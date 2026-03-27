'use strict';
const express = require('express');
const router  = express.Router();

// POST /api/dilution/serial
router.post('/serial', (req, res) => {
  const { stockConc, targetConc, totalVolume, steps = 6 } = req.body;
  if ([stockConc, targetConc, totalVolume].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'stockConc, targetConc, totalVolume required.' });

  const C1 = Number(stockConc), C2 = Number(targetConc), V2 = Number(totalVolume);
  const S  = Math.max(1, Math.min(20, parseInt(steps)));

  if (C2 > C1) return res.status(400).json({ success: false, error: 'Target must be <= stock.' });

  const totalDilution = C1 / C2;
  const stepFactor    = Math.pow(totalDilution, 1 / S);
  const V1 = (C2 * V2) / C1;

  const dilutionSteps = Array.from({ length: S }, (_, i) => {
    const conc = C1 / Math.pow(stepFactor, i + 1);
    return {
      step: i + 1,
      dilutionFactor: parseFloat(Math.pow(stepFactor, i + 1).toFixed(4)),
      concentration: parseFloat(conc.toExponential(4)),
      volumeSample: parseFloat(V2.toFixed(4)),
      volumeDiluent: parseFloat((V2 * (stepFactor - 1)).toFixed(4)),
    };
  });

  return res.json({ success: true, data: { v1Needed: V1, totalDilutionFactor: totalDilution, steps: dilutionSteps }, timestamp: new Date().toISOString(), calculator: 'serial-dilution' });
});

module.exports = router;
