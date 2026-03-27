# ============================================================
# MicroLab Calculator Suite — Dockerfile
# Multi-stage build: Node.js backend + Python engine
# ============================================================

# ── Stage 1: Python scientific engine ──────────────────────────
FROM python:3.12-slim AS python-engine

WORKDIR /python_engine
COPY python_engine/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY python_engine/ .

# ── Stage 2: Node.js backend (production) ──────────────────────
FROM node:20-alpine AS node-backend

WORKDIR /app

# Copy package files and install
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --only=production

# Copy application code
COPY backend/ ./
COPY frontend/ ./frontend/

# ── Stage 3: Final runtime image ───────────────────────────────
FROM node:20-alpine AS runtime

# Install Python for the engine
RUN apk add --no-cache python3 py3-pip py3-numpy py3-scipy

WORKDIR /app

# Copy Node.js app
COPY --from=node-backend /app ./

# Copy Python engine
COPY --from=python-engine /python_engine ./python_engine

# Environment
ENV NODE_ENV=production
ENV PORT=3000
ENV PYTHON_ENGINE_URL=http://localhost:5001

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

# Start both services
CMD ["node", "server.js"]
