/**
 * MicroLab API Tests
 */
const request = require('supertest');
const app     = require('../server');

describe('Growth Rate API', () => {
  test('POST /api/growth/rate — valid input', async () => {
    const res = await request(app).post('/api/growth/rate').send({ n1: 1000, n2: 8000, t1: 0, t2: 3 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mu).toBeCloseTo(0.6931, 3);
    expect(res.body.data.doublingTime).toBeCloseTo(1.0, 3);
  });

  test('POST /api/growth/rate — missing field', async () => {
    const res = await request(app).post('/api/growth/rate').send({ n1: 1000, n2: 8000, t1: 0 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/growth/rate — t2 <= t1', async () => {
    const res = await request(app).post('/api/growth/rate').send({ n1: 1000, n2: 8000, t1: 5, t2: 3 });
    expect(res.status).toBe(400);
  });
});

describe('CFU API', () => {
  test('POST /api/cfu/calculate — valid', async () => {
    const res = await request(app).post('/api/cfu/calculate').send({ colonies: 156, dilutionFactor: 1000, volumePlated: 0.1 });
    expect(res.status).toBe(200);
    expect(res.body.data.cfuPerMl).toBe(1560000);
    expect(res.body.data.isCountable).toBe(true);
  });

  test('POST /api/cfu/calculate — TNTC', async () => {
    const res = await request(app).post('/api/cfu/calculate').send({ colonies: 500, dilutionFactor: 1000, volumePlated: 0.1 });
    expect(res.body.data.isCountable).toBe(false);
    expect(res.body.data.countNote).toMatch(/TNTC/);
  });
});

describe('PCR Efficiency API', () => {
  test('POST /api/pcr/efficiency — valid slope', async () => {
    const res = await request(app).post('/api/pcr/efficiency').send({ slope: -3.322, r2: 0.999 });
    expect(res.status).toBe(200);
    expect(res.body.data.efficiency).toBeCloseTo(100, 0);
    expect(res.body.data.isAcceptable).toBe(true);
    expect(res.body.data.qualityRating).toBe('excellent');
  });
});

describe('MIC Interpretation API', () => {
  test('POST /api/mic/interpret — susceptible', async () => {
    const res = await request(app).post('/api/mic/interpret').send({ organism: 'e_coli', antibiotic: 'ciprofloxacin', mic: 0.125 });
    expect(res.status).toBe(200);
    expect(res.body.data.category).toBe('susceptible');
  });

  test('POST /api/mic/interpret — resistant', async () => {
    const res = await request(app).post('/api/mic/interpret').send({ organism: 'e_coli', antibiotic: 'ciprofloxacin', mic: 2 });
    expect(res.body.data.category).toBe('resistant');
  });
});

describe('Biofilm Index API', () => {
  test('POST /api/biofilm/index — strong biofilm', async () => {
    const res = await request(app).post('/api/biofilm/index').send({ odBiofilm: 1.5, odBlank: 0.05, odPlanktonic: 0.6 });
    expect(res.status).toBe(200);
    expect(res.body.data.classification).toBe('strong');
    expect(res.body.data.bgi).toBeGreaterThan(1);
  });
});

describe('Contamination API', () => {
  test('POST /api/contamination/assess — low risk', async () => {
    const res = await request(app).post('/api/contamination/assess')
      .send({ particles: 100, exposureTime: 5, viableFraction: 0.001, sampleVolume: 100 });
    expect(res.status).toBe(200);
    expect(res.body.data.riskLevel).toBe('very_low');
  });
});

describe('Health check', () => {
  test('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
