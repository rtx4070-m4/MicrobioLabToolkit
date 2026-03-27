'use strict';
const express = require('express');
const router  = express.Router();

/**
 * POST /api/cfu/calculate
 * Body: { colonies, dilutionFactor, volumePlated }
 */
router.post('/calculate', (req, res) => {
  const { colonies, dilutionFactor, volumePlated } = req.body;

  if ([colonies, dilutionFactor, volumePlated].some(v => isNaN(Number(v))))
    return res.status(400).json({ success: false, error: 'colonies, dilutionFactor, volumePlated required.' });

  const C  = Number(colonies);
  const DF = Number(dilutionFactor);
  const VP = Number(volumePlated);

  if (C < 0)   return res.status(400).json({ success: false, error: 'Colony count must be >= 0.' });
  if (DF <= 0) return res.status(400).json({ success: false, error: 'Dilution factor must be > 0.' });
  if (VP <= 0) return res.status(400).json({ success: false, error: 'Volume plated must be > 0.' });

  const cfuPerMl = C * DF / VP;
  const isCountable = C >= 30 && C <= 300;
  const countNote = C < 30 ? 'TFTC (Too Few To Count)' : C > 300 ? 'TNTC (Too Numerous To Count)' : 'Countable range (30–300)';

  return res.json({
    success: true,
    data: {
      cfuPerMl,
      sciNotation: cfuPerMl.toExponential(3),
      isCountable,
      countNote,
      logCfu: Math.log10(cfuPerMl),
    },
    timestamp: new Date().toISOString(),
    calculator: 'cfu'
  });
});

module.exports = router;
