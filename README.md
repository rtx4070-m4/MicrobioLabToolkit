# 🧬 MicroLab Calculator Suite

A **production-grade microbiology laboratory calculator platform** for microbiologists, medical researchers, and laboratory technicians.

---

## 🔬 Calculators

| Calculator | Formula | Module |
|---|---|---|
| **Growth Rate** | μ = (ln N₂ − ln N₁) / (t₂ − t₁) | Python, Rust, C, C++, Node.js |
| **Doubling Time** | Td = ln(2) / μ | All modules |
| **CFU/mL** | CFU = colonies × dilution / volume | All modules |
| **Serial Dilution** | C₁V₁ = C₂V₂ | All modules |
| **OD600 → Cells** | cells/mL = OD × factor × dilution | Python, Node.js |
| **PCR Efficiency** | E = 10^(−1/slope) − 1 | Python, Node.js |
| **Mutation Rate** | μ = r / (N × ln(N/N₀)) | Python, R, Node.js |
| **MIC Interpretation** | EUCAST breakpoints | Node.js, Python, C |
| **Biofilm Index** | BGI = (OD_b − OD_blank) / OD_p | All modules |
| **Contamination Risk** | P = 1 − e^(−λ) | All modules |

---

## 🏗️ Architecture

```
microbiology-calculator/
├── frontend/          # HTML + CSS + TypeScript UI dashboard
├── backend/           # Node.js Express REST API
├── python_engine/     # Scientific computation (NumPy/SciPy)
├── r_statistics/      # R statistical models
├── julia_simulation/  # Growth simulations (ODE/stochastic)
├── rust_core/         # High-performance math engine
├── c_library/         # Low-level C formulas
├── cpp_library/       # Optimized C++ algorithms
├── database/          # PostgreSQL schema
├── desktop_app/       # C# .NET application
├── android_app/       # Kotlin Android app
├── ios_app/           # Swift iOS app
├── java_services/     # Java enterprise services
├── php_services/      # PHP web utilities
├── docs/              # Documentation
├── Dockerfile
└── docker-compose.yml
```

---

## 🚀 Quick Start

### Option 1: Open frontend directly (no server needed)

```bash
# Simply open in a browser:
open frontend/index.html
```

All 10 calculators work fully in the browser with no backend required.

### Option 2: Full stack with Docker

```bash
git clone https://github.com/your-org/microbiology-calculator
cd microbiology-calculator
docker-compose up --build
# Open http://localhost:3000
```

### Option 3: Local development

```bash
# Backend
cd backend && npm install && npm start

# Python engine (separate terminal)
cd python_engine && pip install -r requirements.txt && python api.py

# Database
psql -U postgres -c "CREATE DATABASE microlab;"
psql -U postgres -d microlab -f database/schema.sql
```

---

## 🌐 API Reference

**Base URL:** `http://localhost:3000/api`

| Method | Endpoint | Body Parameters |
|--------|----------|-----------------|
| POST | `/growth/rate` | `n1, n2, t1, t2` |
| POST | `/growth/doubling` | `mu` or `n1, n2, time` |
| POST | `/cfu/calculate` | `colonies, dilutionFactor, volumePlated` |
| POST | `/dilution/serial` | `stockConc, targetConc, totalVolume, steps` |
| POST | `/pcr/efficiency` | `slope, r2` |
| POST | `/mutation/rate` | `mutants, finalPop, initialPop` |
| POST | `/mic/interpret` | `organism, antibiotic, mic` |
| POST | `/biofilm/index` | `odBiofilm, odBlank, odPlanktonic` |
| POST | `/contamination/assess` | `particles, exposureTime, viableFraction, sampleVolume` |
| GET | `/experiments` | — |
| POST | `/experiments` | `calculator, inputs, result, notes` |
| GET | `/health` | — |

### Example

```bash
curl -X POST http://localhost:3000/api/growth/rate \
  -H "Content-Type: application/json" \
  -d '{"n1":1000,"n2":8000,"t1":0,"t2":3}'

# {"success":true,"data":{"mu":0.6931,"doublingTime":1.0,"generationTimeMin":60.0}}
```

---

## 🧪 Testing

```bash
# API tests (Jest)
cd backend && npm test

# Python unit tests (pytest)
cd python_engine && python -m pytest tests/ -v

# Rust tests
cd rust_core && cargo test

# C demo
cd c_library && gcc -O2 -lm -DMAIN -o demo microlab.c && ./demo

# C++ demo  
cd cpp_library && g++ -std=c++17 -O2 -lm -DMAIN -o demo microlab_algorithms.cpp && ./demo

# R analysis
Rscript r_statistics/microbiology_stats.R

# Julia simulation
julia julia_simulation/growth_simulation.jl

# C# desktop app
cd desktop_app && dotnet run

# Python demo
cd python_engine && python microbiology_calc.py
```

---

## 🗄️ Database Tables

| Table | Purpose |
|-------|---------|
| `experiments` | Master records (JSONB) |
| `growth_results` | Growth rate/doubling time |
| `cfu_results` | CFU/mL calculations |
| `pcr_results` | qPCR efficiency results |
| `mic_results` | Antibiotic MIC results |
| `biofilm_results` | Biofilm Growth Index |
| `contamination_assessments` | Risk assessments |
| `organisms` | Reference: microbial species |
| `antibiotics` | Reference: antibiotics |

---

## 📱 Platform Support

| Platform | Tech | How to Run |
|----------|------|-----------|
| Web Browser | HTML/CSS/JS | Open `frontend/index.html` |
| REST API | Node.js | `cd backend && npm start` |
| Science Engine | Python | `cd python_engine && python api.py` |
| Desktop | C# .NET 8 | `cd desktop_app && dotnet run` |
| Android | Kotlin | Open `android_app/` in Android Studio |
| iOS | Swift/SwiftUI | Open `ios_app/` in Xcode |
| Enterprise | Java | `javac java_services/src/*.java` |
| Web PHP | PHP 8 | `cd php_services && php -S localhost:8080` |

---

## 📖 Scientific References

- Luria SE, Delbrück M (1943). Mutations of Bacteria. *Genetics* 28(6):491–511
- EUCAST Clinical Breakpoints v14.0 — https://www.eucast.org
- Zwietering MH et al. (1990). Modeling of Bacterial Growth Curve. *AEM* 56(6):1875–1881
- Pfaffl MW (2001). A new mathematical model for relative quantification in real-time RT-PCR. *NAR* 29(9):e45
- O'Toole GA (2011). Microtiter Dish Biofilm Formation Assay. *JoVE* 47:2437

---

## 📄 License

MIT License. See LICENSE file.
