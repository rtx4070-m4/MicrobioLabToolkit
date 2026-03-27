/**
 * MicroLab Calculator Suite — Main JavaScript
 * All scientific calculations, UI logic, chart rendering
 */

'use strict';

// ──────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────
let currentPanel = 'growth-rate';
let currentResult = null;
let charts = {};

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initSidebar();
  initTheme();
  initExport();
  initODChart();
  initGrowthChart();
});

function initNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const panel = item.dataset.panel;
      switchPanel(panel);
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.getElementById('pageTitle').textContent = item.querySelector('.nav-label').textContent + ' Calculator';
    });
  });
}

function switchPanel(panelId) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + panelId).classList.add('active');
  currentPanel = panelId;
  currentResult = null;
  hideStatus();
}

function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const toggle = document.getElementById('sidebarToggle');
  const main = document.getElementById('mainContent');

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    main.classList.toggle('expanded');
    toggle.textContent = sidebar.classList.contains('collapsed') ? '⟩' : '⟨';
  });

  document.getElementById('menuBtn').addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });
}

function initTheme() {
  const btn = document.getElementById('themeToggle');
  btn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    document.body.classList.toggle('dark-mode');
    btn.textContent = document.body.classList.contains('light-mode') ? '🌙 Dark Mode' : '☀ Light Mode';
    redrawCharts();
  });
}

function initExport() {
  document.getElementById('exportBtn').addEventListener('click', exportCSV);
  document.getElementById('saveBtn').addEventListener('click', saveResult);
}

// ──────────────────────────────────────────
// STATUS BAR
// ──────────────────────────────────────────
let statusTimer = null;

function showStatus(msg, type = 'info') {
  const bar = document.getElementById('statusBar');
  bar.textContent = msg;
  bar.className = 'status-bar show ' + type;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(hideStatus, 4000);
}

function hideStatus() {
  const bar = document.getElementById('statusBar');
  bar.className = 'status-bar';
}

// ──────────────────────────────────────────
// RESULT HELPERS
// ──────────────────────────────────────────
function formatSci(n) {
  if (n === null || isNaN(n)) return 'N/A';
  if (Math.abs(n) >= 1e6 || (Math.abs(n) < 0.001 && n !== 0)) {
    return n.toExponential(3);
  }
  return parseFloat(n.toPrecision(5)).toString();
}

function showResult(elId, label, value, unit, subtext) {
  const el = document.getElementById(elId);
  el.classList.add('has-result');
  el.innerHTML = `
    <div class="result-label">${label}</div>
    <div class="result-value">${formatSci(value)}</div>
    <div class="result-unit">${unit}</div>
    ${subtext ? `<div class="result-sub">${subtext}</div>` : ''}
  `;
  currentResult = { label, value, unit, subtext };
}

function showError(elId, msg) {
  const el = document.getElementById(elId);
  el.classList.add('has-result');
  el.innerHTML = `<div style="color:var(--accent-red);font-family:var(--font-mono);font-size:0.8rem">⚠ ${msg}</div>`;
}

// ──────────────────────────────────────────
// GROWTH RATE CALCULATOR
// ──────────────────────────────────────────
function calculateGrowthRate() {
  const n1 = parseFloat(document.getElementById('gr-n1').value);
  const n2 = parseFloat(document.getElementById('gr-n2').value);
  const t1 = parseFloat(document.getElementById('gr-t1').value);
  const t2 = parseFloat(document.getElementById('gr-t2').value);

  if ([n1, n2, t1, t2].some(isNaN)) return showError('gr-result', 'All fields are required.');
  if (n1 <= 0 || n2 <= 0) return showError('gr-result', 'Cell counts must be > 0.');
  if (t2 <= t1) return showError('gr-result', 't₂ must be greater than t₁.');

  const mu = (Math.log(n2) - Math.log(n1)) / (t2 - t1);
  const td = Math.LN2 / mu;

  showResult('gr-result', 'Specific Growth Rate (μ)', mu, 'h⁻¹',
    `Doubling time: <strong>${formatSci(td)} h</strong> | Generation time: ${formatSci(td * 60)} min`);
  showStatus('Growth rate calculated successfully', 'success');
  plotGrowthCurve(n1, mu, t1, t2);
}

function plotGrowthCurve(n0, mu, t1, t2) {
  const ctx = document.getElementById('growthChart').getContext('2d');
  if (charts.growth) charts.growth.destroy();

  const dur = t2 - t1;
  const steps = 40;
  const labels = [], data = [];
  for (let i = 0; i <= steps; i++) {
    const t = t1 + (dur * i / steps);
    labels.push(t.toFixed(2));
    data.push(n0 * Math.exp(mu * (t - t1)));
  }

  charts.growth = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Cell Count',
        data,
        borderColor: '#00d4ff',
        backgroundColor: 'rgba(0,212,255,0.08)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
      }]
    },
    options: chartOptions('Time (h)', 'Cells/mL')
  });
}

function initGrowthChart() {
  // placeholder curve
  const ctx = document.getElementById('growthChart');
  if (!ctx) return;
  const labels = Array.from({length: 20}, (_, i) => i * 0.5);
  const data   = labels.map(t => 1000 * Math.exp(0.231 * t));
  charts.growth = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Example', data, borderColor: '#00d4ff',
      backgroundColor: 'rgba(0,212,255,0.06)', borderWidth: 2, fill: true, tension: 0.4, pointRadius: 0 }] },
    options: chartOptions('Time (h)', 'Cells/mL')
  });
}

// ──────────────────────────────────────────
// DOUBLING TIME CALCULATOR
// ──────────────────────────────────────────
function calculateDoublingTime() {
  let mu = parseFloat(document.getElementById('dt-mu').value);

  if (isNaN(mu)) {
    const n1   = parseFloat(document.getElementById('dt-n1').value);
    const n2   = parseFloat(document.getElementById('dt-n2').value);
    const time = parseFloat(document.getElementById('dt-time').value);
    if ([n1, n2, time].some(isNaN)) return showError('dt-result', 'Provide μ or N₁, N₂, and time.');
    if (n1 <= 0 || n2 <= 0 || time <= 0) return showError('dt-result', 'Values must be positive.');
    mu = (Math.log(n2) - Math.log(n1)) / time;
  }

  if (mu <= 0) return showError('dt-result', 'Growth rate must be positive for doubling.');
  const td = Math.LN2 / mu;
  showResult('dt-result', 'Doubling Time (Td)', td, 'hours',
    `μ = ${formatSci(mu)} h⁻¹ | Generations per hour: ${formatSci(1/td)}`);
  showStatus('Doubling time calculated', 'success');
  plotDoublingCurve(mu, td);
}

function plotDoublingCurve(mu, td) {
  const ctx = document.getElementById('doublingChart').getContext('2d');
  if (charts.doubling) charts.doubling.destroy();

  const T = td * 8;
  const labels = [], data = [];
  for (let i = 0; i <= 40; i++) {
    const t = T * i / 40;
    labels.push(t.toFixed(2));
    data.push(1000 * Math.exp(mu * t));
  }

  charts.doubling = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Population',
      data, borderColor: '#b48eff', backgroundColor: 'rgba(180,142,255,0.08)',
      borderWidth: 2, fill: true, tension: 0.4, pointRadius: 0 }] },
    options: chartOptions('Time (h)', 'Population')
  });
}

// ──────────────────────────────────────────
// CFU CALCULATOR
// ──────────────────────────────────────────
function toggleCFUCustom() {
  const sel = document.getElementById('cfu-dilution');
  document.getElementById('cfu-custom-group').style.display = sel.value === 'custom' ? 'block' : 'none';
}

function calculateCFU() {
  const colonies = parseFloat(document.getElementById('cfu-colonies').value);
  const volume   = parseFloat(document.getElementById('cfu-volume').value);
  const sel      = document.getElementById('cfu-dilution');
  let dilFactor  = sel.value === 'custom'
    ? parseFloat(document.getElementById('cfu-custom').value)
    : parseFloat(sel.value);

  if ([colonies, volume, dilFactor].some(isNaN)) return showError('cfu-result', 'All fields required.');
  if (colonies < 0) return showError('cfu-result', 'Colony count must be ≥ 0.');
  if (volume <= 0)  return showError('cfu-result', 'Volume must be > 0.');
  if (dilFactor <= 0) return showError('cfu-result', 'Dilution factor must be > 0.');

  const cfu = colonies * dilFactor / volume;
  const countCategory = colonies < 30 ? 'TNTC (Too Low)' : colonies > 300 ? 'TNTC (Too High)' : 'Countable';

  showResult('cfu-result', 'CFU/mL', cfu, 'colony forming units per mL',
    `Colony count: <strong>${colonies}</strong> (${countCategory}) | Dilution: 10⁻${Math.log10(dilFactor).toFixed(0)}`);
  showStatus('CFU calculated', 'success');
  plotCFUChart(colonies, dilFactor, volume);
}

function plotCFUChart(colonies, dilFactor, volume) {
  const ctx = document.getElementById('cfuChart').getContext('2d');
  if (charts.cfu) charts.cfu.destroy();

  const factors = [1, 10, 100, 1000, 10000, 100000];
  const cfus    = factors.map(f => colonies * f / volume);

  charts.cfu = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: factors.map(f => '10⁻' + Math.log10(f).toFixed(0)),
      datasets: [{
        label: 'CFU/mL',
        data: cfus,
        backgroundColor: factors.map(f =>
          f === dilFactor ? 'rgba(0,229,160,0.7)' : 'rgba(0,212,255,0.25)'),
        borderColor: factors.map(f =>
          f === dilFactor ? '#00e5a0' : '#00d4ff'),
        borderWidth: 1,
      }]
    },
    options: chartOptions('Dilution', 'CFU/mL')
  });
}

// ──────────────────────────────────────────
// SERIAL DILUTION
// ──────────────────────────────────────────
function calculateDilution() {
  const c1    = parseFloat(document.getElementById('dil-c1').value);
  const c2    = parseFloat(document.getElementById('dil-c2').value);
  const v2    = parseFloat(document.getElementById('dil-v2').value);
  const steps = parseInt(document.getElementById('dil-steps').value);

  if ([c1, c2, v2].some(isNaN)) return showError('dil-result', 'All fields required.');
  if (c1 <= 0 || c2 <= 0 || v2 <= 0) return showError('dil-result', 'All values must be > 0.');
  if (c2 > c1) return showError('dil-result', 'Target conc. must be ≤ stock conc.');

  const v1 = (c2 * v2) / c1;
  const dilutionRatio = c1 / c2;
  const stepFactor = Math.pow(dilutionRatio, 1 / steps);

  let html = `<table class="dil-table">
    <thead><tr>
      <th>Step</th><th>Dilution</th><th>Conc (CFU/mL)</th>
      <th>Volume sample (mL)</th><th>Volume diluent (mL)</th>
    </tr></thead><tbody>`;

  let curConc = c1;
  for (let i = 1; i <= steps; i++) {
    const nextConc = curConc / stepFactor;
    const vs = v2;
    const vd = vs * (stepFactor - 1);
    html += `<tr>
      <td>${i}</td>
      <td>1:${formatSci(stepFactor)}</td>
      <td>${nextConc.toExponential(2)}</td>
      <td>${vs.toFixed(3)}</td>
      <td>${vd.toFixed(3)}</td>
    </tr>`;
    curConc = nextConc;
  }

  html += `</tbody></table>`;
  html += `<div class="result-sub">V₁ needed = ${formatSci(v1)} mL | Total dilution = 1:${formatSci(dilutionRatio)}</div>`;
  document.getElementById('dil-result').innerHTML = html;
  currentResult = { label: 'Serial Dilution', value: v1, unit: 'mL of stock needed' };
  showStatus('Dilution series calculated', 'success');
}

// ──────────────────────────────────────────
// OD600 CONVERTER
// ──────────────────────────────────────────
function toggleODCustom() {
  const sel = document.getElementById('od-organism');
  document.getElementById('od-custom-group').style.display = sel.value === 'custom' ? 'block' : 'none';
}

function calculateOD600() {
  const od  = parseFloat(document.getElementById('od-value').value);
  const dil = parseFloat(document.getElementById('od-dil').value);
  const sel = document.getElementById('od-organism');
  const factor = sel.value === 'custom'
    ? parseFloat(document.getElementById('od-custom').value)
    : parseFloat(sel.value);

  if ([od, dil, factor].some(isNaN)) return showError('od-result', 'All fields required.');
  if (od < 0) return showError('od-result', 'OD must be ≥ 0.');

  const cells = od * factor * dil;
  const phase = od < 0.1 ? 'Lag phase' : od < 0.5 ? 'Early exponential' : od < 1.0 ? 'Mid exponential' : od < 1.5 ? 'Late exponential' : 'Stationary phase';

  showResult('od-result', 'Cell Density', cells, 'cells/mL',
    `Growth phase: <strong>${phase}</strong> | OD: ${od} × factor: ${factor.toExponential(1)} × dilution: ${dil}`);
  showStatus('OD600 converted', 'success');
}

function initODChart() {
  const ctx = document.getElementById('odChart');
  if (!ctx) return;
  const ods = Array.from({length: 20}, (_, i) => i * 0.1);
  charts.od = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ods,
      datasets: [
        { label: 'E. coli',      data: ods.map(o => o * 8e8), borderColor: '#00d4ff',   borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 },
        { label: 'S. cerevisiae', data: ods.map(o => o * 3e7), borderColor: '#b48eff', borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 },
        { label: 'B. subtilis',  data: ods.map(o => o * 1e9), borderColor: '#00e5a0', borderWidth: 2, fill: false, tension: 0.3, pointRadius: 0 },
      ]
    },
    options: chartOptions('OD600', 'Cells/mL')
  });
}

// ──────────────────────────────────────────
// PCR EFFICIENCY
// ──────────────────────────────────────────
function calculatePCR() {
  const slope = parseFloat(document.getElementById('pcr-slope').value);
  const r2    = parseFloat(document.getElementById('pcr-r2').value);
  const cq    = parseFloat(document.getElementById('pcr-cq').value);

  if (isNaN(slope)) return showError('pcr-result', 'Slope is required.');

  const efficiency = (Math.pow(10, -1 / slope) - 1) * 100;
  const effFraction = efficiency / 100;
  const qualityMsg = r2 >= 0.99 ? '✓ Excellent linearity' : r2 >= 0.98 ? '✓ Good linearity' : '⚠ Check standard curve';
  const effMsg = efficiency >= 90 && efficiency <= 110 ? '✓ Acceptable efficiency' : '⚠ Efficiency outside ideal range (90–110%)';

  showResult('pcr-result', 'PCR Efficiency', efficiency, '%',
    `${effMsg} | R² = ${isNaN(r2) ? 'N/A' : r2.toFixed(4)} (${qualityMsg})`);
  showStatus('PCR efficiency calculated', 'success');

  if (!isNaN(cq)) plotPCRCurve(cq, effFraction);
}

function plotPCRCurve(cq, eff) {
  const ctx = document.getElementById('pcrChart').getContext('2d');
  if (charts.pcr) charts.pcr.destroy();

  const cycles = Array.from({length: 40}, (_, i) => i + 1);
  const fluorescence = cycles.map(c => {
    if (c < cq - 5) return Math.random() * 0.05 + 0.02;
    const x = c - (cq - 5);
    return 0.02 + (10 - 0.02) / (1 + Math.exp(-0.8 * (x - 5)));
  });

  charts.pcr = new Chart(ctx, {
    type: 'line',
    data: {
      labels: cycles,
      datasets: [{
        label: 'Fluorescence',
        data: fluorescence,
        borderColor: '#ffd166',
        backgroundColor: 'rgba(255,209,102,0.08)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
      }]
    },
    options: chartOptions('Cycle', 'Fluorescence (RFU)')
  });
}

// ──────────────────────────────────────────
// MUTATION RATE (LURIA-DELBRÜCK)
// ──────────────────────────────────────────
function calculateMutation() {
  const r  = parseFloat(document.getElementById('mut-r').value);
  const N  = parseFloat(document.getElementById('mut-n').value);
  const N0 = parseFloat(document.getElementById('mut-n0').value);

  if ([r, N, N0].some(isNaN)) return showError('mut-result', 'All fields required.');
  if (N <= N0) return showError('mut-result', 'N must be greater than N₀.');
  if (r < 0)   return showError('mut-result', 'Mutant count must be ≥ 0.');

  const denom = N * Math.log(N / N0);
  if (denom === 0) return showError('mut-result', 'Cannot compute: check N and N₀.');

  const mu = r / denom;
  const generations = Math.log2(N / N0);

  showResult('mut-result', 'Mutation Rate (μ)', mu, 'mutations per cell per division',
    `Generations: ${formatSci(generations)} | Expected mutants at N: ${formatSci(mu * N * Math.log(N / N0))}`);
  showStatus('Mutation rate calculated', 'success');
  plotMutationDist(r);
}

function plotMutationDist(rObs) {
  const ctx = document.getElementById('mutChart').getContext('2d');
  if (charts.mut) charts.mut.destroy();

  const lambda = Math.max(rObs, 1);
  const max = Math.round(lambda * 3);
  const labels = Array.from({length: max + 1}, (_, i) => i);
  const poissonPMF = labels.map(k => {
    let logP = -lambda + k * Math.log(lambda);
    for (let i = 1; i <= k; i++) logP -= Math.log(i);
    return Math.exp(logP);
  });

  charts.mut = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'P(k mutants)',
        data: poissonPMF,
        backgroundColor: labels.map(k => k === Math.round(rObs)
          ? 'rgba(255,77,106,0.7)' : 'rgba(180,142,255,0.4)'),
        borderColor: labels.map(k => k === Math.round(rObs) ? '#ff4d6a' : '#b48eff'),
        borderWidth: 1,
      }]
    },
    options: chartOptions('# Mutants', 'Probability')
  });
}

// ──────────────────────────────────────────
// MIC INTERPRETATION
// ──────────────────────────────────────────
// Simplified EUCAST breakpoints [S≤, R>] in mg/L
const MIC_BREAKPOINTS = {
  e_coli:      { ampicillin: [8, 8],   ciprofloxacin: [0.25, 0.5], gentamicin: [2, 4],   vancomycin: [null, null], meropenem: [2, 8] },
  s_aureus:    { ampicillin: [0.25, 1], ciprofloxacin: [1, 2],     gentamicin: [1, 2],   vancomycin: [2, 2],       meropenem: [0.25, 1] },
  p_aeruginosa:{ ampicillin: [null, null], ciprofloxacin: [0.5, 1], gentamicin: [4, 8],  vancomycin: [null, null], meropenem: [2, 8] },
  k_pneumoniae:{ ampicillin: [null, null], ciprofloxacin: [0.25, 0.5], gentamicin: [2, 4], vancomycin: [null, null], meropenem: [2, 8] },
};

function calculateMIC() {
  const org   = document.getElementById('mic-organism').value;
  const drug  = document.getElementById('mic-antibiotic').value;
  const value = parseFloat(document.getElementById('mic-value').value);

  if (isNaN(value)) return document.getElementById('mic-result').innerHTML =
    '<div style="color:var(--accent-red);font-family:var(--font-mono);font-size:0.8rem">⚠ Enter a MIC value.</div>';

  const bp = MIC_BREAKPOINTS[org] ? MIC_BREAKPOINTS[org][drug] : null;

  if (!bp || bp[0] === null) {
    document.getElementById('mic-result').innerHTML = `
      <div class="mic-card intermediate">
        <div class="mic-badge">❓</div>
        <div class="mic-info">
          <h3>No Breakpoint Available</h3>
          <p>No EUCAST breakpoint defined for this organism/antibiotic combination.<br>
          MIC = ${value} mg/L. Consult current EUCAST guidelines.</p>
        </div>
      </div>`;
    return;
  }

  const [sBreak, rBreak] = bp;
  let category, icon;

  if (value <= sBreak)       { category = 'susceptible';   icon = '✓'; }
  else if (value <= rBreak)  { category = 'intermediate';  icon = '~'; }
  else                       { category = 'resistant';     icon = '✗'; }

  const labels = { susceptible: 'SUSCEPTIBLE (S)', intermediate: 'INTERMEDIATE (I)', resistant: 'RESISTANT (R)' };
  const descs  = {
    susceptible: `MIC (${value} mg/L) is below the susceptibility breakpoint (S ≤ ${sBreak} mg/L). Standard dosing is likely effective.`,
    intermediate: `MIC (${value} mg/L) is in the intermediate zone. Use with caution; high-dose regimens may be required.`,
    resistant: `MIC (${value} mg/L) exceeds the resistance breakpoint (R > ${rBreak} mg/L). Treatment with this antibiotic is unlikely to succeed.`,
  };

  document.getElementById('mic-result').innerHTML = `
    <div class="mic-card ${category}">
      <div class="mic-badge">${icon}</div>
      <div class="mic-info">
        <h3>${labels[category]}</h3>
        <p>${descs[category]}</p>
      </div>
    </div>`;

  showStatus('MIC interpreted', 'success');
  currentResult = { label: 'MIC Result', value, unit: 'mg/L', subtext: labels[category] };
}

// ──────────────────────────────────────────
// BIOFILM INDEX
// ──────────────────────────────────────────
function calculateBiofilm() {
  const odB = parseFloat(document.getElementById('bf-biofilm').value);
  const odBlank = parseFloat(document.getElementById('bf-blank').value);
  const odP = parseFloat(document.getElementById('bf-planktonic').value);

  if ([odB, odBlank, odP].some(isNaN)) return showError('bf-result', 'All fields required.');
  if (odP <= 0) return showError('bf-result', 'Planktonic OD must be > 0.');

  const bgi = (odB - odBlank) / odP;
  let classification;
  if (bgi <= 0.1)      classification = 'Non-biofilm producer';
  else if (bgi <= 0.5) classification = 'Weak biofilm producer';
  else if (bgi <= 1.0) classification = 'Moderate biofilm producer';
  else                 classification = 'Strong biofilm producer';

  showResult('bf-result', 'Biofilm Growth Index (BGI)', bgi, '(dimensionless)',
    `Classification: <strong>${classification}</strong>`);
  showStatus('BGI calculated', 'success');
  plotBiofilmChart(bgi);
}

function plotBiofilmChart(bgi) {
  const ctx = document.getElementById('biofilmChart').getContext('2d');
  if (charts.biofilm) charts.biofilm.destroy();

  charts.biofilm = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Non-producer (0–0.1)', 'Weak (0.1–0.5)', 'Moderate (0.5–1.0)', 'Strong (>1.0)'],
      datasets: [{
        data: [0.1, 0.4, 0.5, 1.0],
        backgroundColor: [
          bgi <= 0.1 ? '#00e5a0' : 'rgba(0,229,160,0.2)',
          bgi > 0.1 && bgi <= 0.5 ? '#ffd166' : 'rgba(255,209,102,0.2)',
          bgi > 0.5 && bgi <= 1.0 ? '#ff9a3c' : 'rgba(255,154,60,0.2)',
          bgi > 1.0 ? '#ff4d6a' : 'rgba(255,77,106,0.2)',
        ],
        borderWidth: 0,
      }]
    },
    options: {
      ...chartOptions(),
      cutout: '65%',
      plugins: { legend: { display: true, position: 'bottom', labels: { color: '#7a9bb8', font: { size: 10 } } } }
    }
  });
}

// ──────────────────────────────────────────
// CONTAMINATION PROBABILITY
// ──────────────────────────────────────────
function calculateContamination() {
  const particles = parseFloat(document.getElementById('ct-particles').value);
  const time      = parseFloat(document.getElementById('ct-time').value);
  const viable    = parseFloat(document.getElementById('ct-viable').value);
  const volume    = parseFloat(document.getElementById('ct-volume').value);

  if ([particles, time, viable, volume].some(isNaN)) return showError('ct-result', 'All fields required.');

  // Lambda: expected # of viable particles settling into sample per mL per min
  const settlingRate = 1e-3; // simplified settling coefficient
  const lambda = particles * viable * settlingRate * time / volume;
  const probability = (1 - Math.exp(-lambda)) * 100;

  const risk = probability < 1 ? 'Very Low' : probability < 5 ? 'Low' : probability < 20 ? 'Moderate' : probability < 50 ? 'High' : 'Very High';
  const riskColor = probability < 1 ? 'var(--accent-green)' : probability < 5 ? '#00d4ff' : probability < 20 ? 'var(--accent-yellow)' : 'var(--accent-red)';

  showResult('ct-result', 'Contamination Probability', probability, '%',
    `Risk level: <strong style="color:${riskColor}">${risk}</strong> | λ = ${formatSci(lambda)}`);
  showStatus('Contamination risk assessed', 'success');
  plotContaminationChart(particles, viable, volume);
}

function plotContaminationChart(particles, viable, volume) {
  const ctx = document.getElementById('ctChart').getContext('2d');
  if (charts.ct) charts.ct.destroy();

  const times = Array.from({length: 30}, (_, i) => i + 1);
  const settlingRate = 1e-3;
  const probs = times.map(t => {
    const lam = particles * viable * settlingRate * t / volume;
    return (1 - Math.exp(-lam)) * 100;
  });

  charts.ct = new Chart(ctx, {
    type: 'line',
    data: {
      labels: times,
      datasets: [{
        label: 'P(contamination) %',
        data: probs,
        borderColor: '#ff4d6a',
        backgroundColor: 'rgba(255,77,106,0.08)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
      }]
    },
    options: chartOptions('Time (min)', 'Probability (%)')
  });
}

// ──────────────────────────────────────────
// CHART DEFAULTS
// ──────────────────────────────────────────
function chartOptions(xLabel = '', yLabel = '') {
  const isLight = document.body.classList.contains('light-mode');
  const gridColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
  const textColor = isLight ? '#4a6080' : '#7a9bb8';

  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(10,14,20,0.9)',
        titleColor: '#00d4ff',
        bodyColor: '#e8f0f8',
        borderColor: 'rgba(0,212,255,0.2)',
        borderWidth: 1,
        padding: 10,
      }
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { family: "'Space Mono', monospace", size: 10 } },
        title: { display: !!xLabel, text: xLabel, color: textColor, font: { size: 10 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { family: "'Space Mono', monospace", size: 10 } },
        title: { display: !!yLabel, text: yLabel, color: textColor, font: { size: 10 } },
      }
    }
  };
}

function redrawCharts() {
  Object.values(charts).forEach(c => {
    if (c && c.options) {
      const opts = chartOptions();
      c.options.plugins = opts.plugins;
      c.options.scales  = opts.scales;
      c.update();
    }
  });
}

// ──────────────────────────────────────────
// EXPORT & SAVE
// ──────────────────────────────────────────
function exportCSV() {
  if (!currentResult) {
    showStatus('Nothing to export. Run a calculation first.', 'error');
    return;
  }
  const now = new Date().toISOString();
  const rows = [
    ['Calculator', 'Parameter', 'Value', 'Unit', 'Notes', 'Timestamp'],
    [currentPanel, currentResult.label, currentResult.value, currentResult.unit, (currentResult.subtext || '').replace(/<[^>]+>/g, ''), now]
  ];
  const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `microlab_${currentPanel}_${Date.now()}.csv`;
  a.click();
  showStatus('Result exported to CSV', 'success');
}

function saveResult() {
  if (!currentResult) {
    showStatus('Run a calculation first.', 'error');
    return;
  }
  const saved = JSON.parse(localStorage.getItem('microlab_results') || '[]');
  saved.push({ ...currentResult, panel: currentPanel, ts: new Date().toISOString() });
  localStorage.setItem('microlab_results', JSON.stringify(saved));
  showStatus(`Result saved (${saved.length} total stored locally)`, 'success');
}
