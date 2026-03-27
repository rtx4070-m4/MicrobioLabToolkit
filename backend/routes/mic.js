'use strict';
const express = require('express');
const router  = express.Router();

const BREAKPOINTS = {
  e_coli:       { ampicillin:[8,8],  ciprofloxacin:[0.25,0.5], gentamicin:[2,4],   vancomycin:[null,null], meropenem:[2,8] },
  s_aureus:     { ampicillin:[0.25,1],ciprofloxacin:[1,2],     gentamicin:[1,2],   vancomycin:[2,2],       meropenem:[0.25,1] },
  p_aeruginosa: { ampicillin:[null,null],ciprofloxacin:[0.5,1],gentamicin:[4,8],   vancomycin:[null,null], meropenem:[2,8] },
  k_pneumoniae: { ampicillin:[null,null],ciprofloxacin:[0.25,0.5],gentamicin:[2,4],vancomycin:[null,null], meropenem:[2,8] },
};

// POST /api/mic/interpret
router.post('/interpret', (req, res) => {
  const { organism, antibiotic, mic } = req.body;
  if (!organism || !antibiotic || isNaN(Number(mic)))
    return res.status(400).json({ success: false, error: 'organism, antibiotic, mic required.' });

  const bp = BREAKPOINTS[organism]?.[antibiotic];
  if (!bp) return res.json({ success: true, data: { category: 'no_breakpoint', sBreakpoint: null, rBreakpoint: null }, calculator: 'mic' });

  const [sBreak, rBreak] = bp;
  const MIC = Number(mic);
  let category;
  if (sBreak === null)      category = 'no_breakpoint';
  else if (MIC <= sBreak)   category = 'susceptible';
  else if (MIC <= rBreak)   category = 'intermediate';
  else                      category = 'resistant';

  return res.json({
    success: true,
    data: { category, sBreakpoint: sBreak, rBreakpoint: rBreak, measuredMIC: MIC },
    timestamp: new Date().toISOString(),
    calculator: 'mic'
  });
});

module.exports = router;
