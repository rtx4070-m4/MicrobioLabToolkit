# MicroLab Calculator Suite — Installation Guide

## Method 1: Browser-only (Fastest — No Install)

```bash
open frontend/index.html
```

All 10 calculators work immediately in the browser.

---

## Method 2: Docker (Full Stack)

```bash
docker-compose up --build
# Web: http://localhost:3000
# Python engine: http://localhost:5001
# PHP: http://localhost:8080
```

---

## Method 3: Manual

### Node.js Backend
```bash
cd backend && npm install && npm start
```

### Python Engine
```bash
cd python_engine
pip install -r requirements.txt
python api.py   # runs on port 5001
```

### PostgreSQL Database
```bash
createdb microlab
psql -U postgres -d microlab -f database/schema.sql
```

### Rust Engine
```bash
cd rust_core && cargo build --release && cargo test
```

### C Library
```bash
cd c_library && gcc -O2 -lm -DMAIN -o demo microlab.c && ./demo
```

### C++ Library
```bash
cd cpp_library && g++ -std=c++17 -O2 -lm -DMAIN -o demo microlab_algorithms.cpp && ./demo
```

### R Statistics
```bash
Rscript r_statistics/microbiology_stats.R
```

### Julia Simulation
```bash
julia julia_simulation/growth_simulation.jl
```

### C# Desktop App
```bash
cd desktop_app && dotnet run
```

### PHP Service
```bash
cd php_services && php -S localhost:8080 index.php
```

### Java Service
```bash
cd java_services/src && javac MicrobiologyService.java && java MicrobiologyService
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Node.js port |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_NAME` | `microlab` | Database name |
| `DB_USER` | `postgres` | DB user |
| `DB_PASSWORD` | `postgres` | DB password |
| `PYTHON_ENGINE_URL` | `http://localhost:5001` | Python service |

---

## Testing

```bash
# Node.js API
cd backend && npm test

# Python
cd python_engine && python -m pytest tests/ -v

# Rust
cd rust_core && cargo test
```
