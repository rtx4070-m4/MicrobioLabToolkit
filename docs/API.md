# MicroLab Calculator Suite — API Documentation

## Base URL

```
http://localhost:3000/api
```

All endpoints accept and return `application/json`.

---

## Growth Analysis

### POST `/growth/rate`

Calculate specific growth rate μ.

**Body:**
```json
{ "n1": 1000, "n2": 8000, "t1": 0, "t2": 3 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "mu": 0.6931471805599453,
    "doublingTime": 1.0000000000000002,
    "generationTimeMin": 60.00000000000001
  }
}
```

---

### POST `/growth/doubling`

Calculate doubling time.

**Body (option A — provide μ):**
```json
{ "mu": 0.693 }
```

**Body (option B — provide counts + time):**
```json
{ "n1": 1000, "n2": 8000, "time": 3 }
```

---

### POST `/growth/curve`

Generate growth curve data points.

**Body:**
```json
{ "n0": 1000, "mu": 0.693, "tEnd": 5, "steps": 50 }
```

---

## Colony Analysis

### POST `/cfu/calculate`

Calculate CFU/mL.

**Body:**
```json
{ "colonies": 156, "dilutionFactor": 10000, "volumePlated": 0.1 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "cfuPerMl": 15600000,
    "sciNotation": "1.560e+7",
    "isCountable": true,
    "countNote": "Countable range (30–300)",
    "logCfu": 7.193124598
  }
}
```

---

### POST `/dilution/serial`

Plan a serial dilution series.

**Body:**
```json
{ "stockConc": 1000000, "targetConc": 100, "totalVolume": 1.0, "steps": 6 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "v1Needed": 0.0001,
    "totalDilutionFactor": 10000,
    "steps": [
      { "step": 1, "dilutionFactor": 10, "concentration": 100000.0, "volumeSample": 1.0, "volumeDiluent": 9.0 },
      ...
    ]
  }
}
```

---

## Molecular

### POST `/pcr/efficiency`

Calculate qPCR efficiency from standard curve.

**Body:**
```json
{ "slope": -3.322, "r2": 0.999 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "efficiency": 99.98,
    "efficiencyFraction": 0.9998,
    "isAcceptable": true,
    "qualityRating": "excellent"
  }
}
```

---

### POST `/mutation/rate`

Luria-Delbrück mutation rate.

**Body:**
```json
{ "mutants": 5, "finalPop": 100000000, "initialPop": 100 }
```

---

### POST `/mic/interpret`

Interpret MIC using EUCAST breakpoints.

**Organisms:** `e_coli`, `s_aureus`, `p_aeruginosa`, `k_pneumoniae`

**Antibiotics:** `ampicillin`, `ciprofloxacin`, `gentamicin`, `vancomycin`, `meropenem`

**Body:**
```json
{ "organism": "e_coli", "antibiotic": "ciprofloxacin", "mic": 0.125 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "category": "susceptible",
    "sBreakpoint": 0.25,
    "rBreakpoint": 0.5,
    "measuredMIC": 0.125
  }
}
```

Categories: `susceptible`, `intermediate`, `resistant`, `no_breakpoint`

---

## Advanced

### POST `/biofilm/index`

Calculate Biofilm Growth Index.

**Body:**
```json
{ "odBiofilm": 0.85, "odBlank": 0.05, "odPlanktonic": 0.6 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bgi": 1.3333,
    "classification": "strong"
  }
}
```

Classifications: `non_producer`, `weak`, `moderate`, `strong`

---

### POST `/contamination/assess`

Poisson contamination probability model.

**Body:**
```json
{ "particles": 3520, "exposureTime": 30, "viableFraction": 0.01, "sampleVolume": 10 }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "probability": 1.046,
    "lambda": 0.01056,
    "riskLevel": "low"
  }
}
```

Risk levels: `very_low`, `low`, `moderate`, `high`, `very_high`

---

## Experiments

### GET `/experiments`

List saved experiment records.

**Query params:** `limit` (default 20), `offset` (default 0)

---

### POST `/experiments`

Save an experiment.

**Body:**
```json
{
  "calculator": "growth-rate",
  "inputs": { "n1": 1000, "n2": 8000, "t1": 0, "t2": 3 },
  "result": { "mu": 0.693, "doublingTime": 1.0 },
  "notes": "E. coli in LB at 37°C"
}
```

---

### DELETE `/experiments/:id`

Delete an experiment by ID.

---

## Health Check

### GET `/health`

```json
{
  "status": "ok",
  "version": "1.0.0",
  "database": "connected",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

---

## Python Engine API

Base URL: `http://localhost:5001`

Same endpoints prefixed with `/py/` instead of `/api/`:

- `POST /py/growth/rate`
- `POST /py/growth/curve`
- `POST /py/growth/fit` — fit growth curve to data points
- `POST /py/growth/logistic` — logistic growth model
- `POST /py/cfu/calculate`
- `POST /py/dilution/serial`
- `POST /py/od600/convert`
- `POST /py/pcr/efficiency`
- `POST /py/mutation/rate`
- `POST /py/biofilm/index`
- `POST /py/contamination/assess`
- `POST /py/stats/ci` — confidence interval
- `POST /py/stats/regression` — linear regression
- `GET /py/health`

## PHP Service API

Base URL: `http://localhost:8080`

Endpoints prefixed with `/php/`:
- `POST /php/growth/rate`
- `POST /php/cfu/calculate`
- `POST /php/dilution/serial`
- `POST /php/od600/convert`
- `POST /php/pcr/efficiency`
- `POST /php/mutation/rate`
- `POST /php/biofilm/index`
- `POST /php/contamination/assess`
- `GET /health`

---

## Error Responses

All errors return:

```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

| HTTP Code | Meaning |
|-----------|---------|
| 200 | Success |
| 400 | Bad request (invalid input) |
| 404 | Endpoint not found |
| 500 | Server error |
