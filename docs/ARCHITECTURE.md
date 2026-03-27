# MicroLab Architecture

## System Overview

```
Browser (Frontend)
     │
     ▼
Node.js Express (port 3000)
     │
     ├── /api/growth/*      ─► growthRoutes.js
     ├── /api/cfu/*         ─► cfuRoutes.js
     ├── /api/dilution/*    ─► dilutionRoutes.js
     ├── /api/pcr/*         ─► pcrRoutes.js
     ├── /api/mutation/*    ─► mutationRoutes.js
     ├── /api/mic/*         ─► micRoutes.js
     ├── /api/biofilm/*     ─► biofilmRoutes.js
     ├── /api/contamination ─► contaminationRoutes.js
     └── /api/experiments/* ─► experimentRoutes.js ─► PostgreSQL
          │
          ▼
     Python Flask (port 5001)
     /py/growth/rate, /py/cfu/calculate, ...
          │
          ▼
     microbiology_calc.py (NumPy/SciPy)
```

## Language Roles

| Language | Role |
|----------|------|
| JavaScript | UI logic, Chart.js rendering, browser-side calculations |
| TypeScript | Type definitions and interfaces |
| Node.js | REST API, request routing, DB access |
| Python | High-accuracy scientific calculations (NumPy/SciPy) |
| R | Statistical models, growth curve fitting, MIC analysis |
| Julia | ODE growth simulations, stochastic models |
| Rust | High-performance math, all formulas compiled natively |
| C | Low-level formula library, shared object |
| C++ | Template-based algorithms, NLS fitting |
| PostgreSQL | Experiment persistence, JSONB results |
| C# | Desktop GUI application |
| Kotlin | Android mobile app |
| Swift | iOS mobile app |
| Java | Enterprise Spring Boot services |
| PHP | Lightweight web service |
