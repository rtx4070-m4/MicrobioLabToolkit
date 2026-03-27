-- ============================================================
-- MicroLab Calculator Suite — PostgreSQL Schema
-- Run: psql -U postgres -d microlab -f schema.sql
-- ============================================================

-- Create database (run as superuser)
-- CREATE DATABASE microlab;
-- \c microlab

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Experiments (master record) ──────────────────────────────

CREATE TABLE IF NOT EXISTS experiments (
    id          SERIAL PRIMARY KEY,
    uuid        UUID DEFAULT uuid_generate_v4() NOT NULL UNIQUE,
    calculator  VARCHAR(64) NOT NULL,
    inputs      JSONB NOT NULL,
    result      JSONB NOT NULL,
    notes       TEXT,
    tags        TEXT[],
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiments_calculator ON experiments (calculator);
CREATE INDEX IF NOT EXISTS idx_experiments_created_at ON experiments (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_experiments_inputs ON experiments USING GIN (inputs);

-- ── Growth Results ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS growth_results (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    n1              DOUBLE PRECISION NOT NULL,
    n2              DOUBLE PRECISION NOT NULL,
    t1              DOUBLE PRECISION NOT NULL,
    t2              DOUBLE PRECISION NOT NULL,
    mu              DOUBLE PRECISION NOT NULL,
    doubling_time_h DOUBLE PRECISION NOT NULL,
    organism        VARCHAR(128),
    medium          VARCHAR(128),
    temperature_c   DOUBLE PRECISION,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_growth_mu ON growth_results (mu);
CREATE INDEX IF NOT EXISTS idx_growth_organism ON growth_results (organism);

-- ── CFU Results ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS cfu_results (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    colonies        INTEGER NOT NULL,
    dilution_factor DOUBLE PRECISION NOT NULL,
    volume_plated   DOUBLE PRECISION NOT NULL,
    cfu_per_ml      DOUBLE PRECISION NOT NULL,
    log_cfu         DOUBLE PRECISION NOT NULL,
    is_countable    BOOLEAN NOT NULL,
    plate_type      VARCHAR(64),
    incubation_h    DOUBLE PRECISION,
    organism        VARCHAR(128),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cfu_organism ON cfu_results (organism);

-- ── PCR Results ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pcr_results (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    slope           DOUBLE PRECISION NOT NULL,
    r_squared       DOUBLE PRECISION,
    cq_value        DOUBLE PRECISION,
    efficiency_pct  DOUBLE PRECISION NOT NULL,
    is_acceptable   BOOLEAN NOT NULL,
    quality_rating  VARCHAR(16),
    target_gene     VARCHAR(128),
    primer_set      VARCHAR(128),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Serial Dilution Plans ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS dilution_plans (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    stock_conc      DOUBLE PRECISION NOT NULL,
    target_conc     DOUBLE PRECISION NOT NULL,
    total_volume_ml DOUBLE PRECISION NOT NULL,
    steps           INTEGER NOT NULL,
    v1_needed_ml    DOUBLE PRECISION NOT NULL,
    step_data       JSONB NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── MIC Results ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS mic_results (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    organism        VARCHAR(128) NOT NULL,
    antibiotic      VARCHAR(128) NOT NULL,
    mic_value       DOUBLE PRECISION NOT NULL,
    category        VARCHAR(16) NOT NULL,  -- susceptible/intermediate/resistant
    s_breakpoint    DOUBLE PRECISION,
    r_breakpoint    DOUBLE PRECISION,
    guideline       VARCHAR(32) DEFAULT 'EUCAST',
    strain_id       VARCHAR(64),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mic_organism ON mic_results (organism);
CREATE INDEX IF NOT EXISTS idx_mic_antibiotic ON mic_results (antibiotic);
CREATE INDEX IF NOT EXISTS idx_mic_category ON mic_results (category);

-- ── Biofilm Results ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS biofilm_results (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    od_biofilm      DOUBLE PRECISION NOT NULL,
    od_blank        DOUBLE PRECISION NOT NULL,
    od_planktonic   DOUBLE PRECISION NOT NULL,
    bgi             DOUBLE PRECISION NOT NULL,
    classification  VARCHAR(32) NOT NULL,
    organism        VARCHAR(128),
    surface         VARCHAR(64),
    time_h          DOUBLE PRECISION,
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Contamination Assessments ─────────────────────────────────

CREATE TABLE IF NOT EXISTS contamination_assessments (
    id              SERIAL PRIMARY KEY,
    experiment_id   INTEGER REFERENCES experiments(id) ON DELETE SET NULL,
    particles_m3    DOUBLE PRECISION NOT NULL,
    exposure_min    DOUBLE PRECISION NOT NULL,
    viable_fraction DOUBLE PRECISION NOT NULL,
    sample_vol_ml   DOUBLE PRECISION NOT NULL,
    lambda_rate     DOUBLE PRECISION NOT NULL,
    probability_pct DOUBLE PRECISION NOT NULL,
    risk_level      VARCHAR(16) NOT NULL,
    room_class      VARCHAR(32),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Organisms reference ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS organisms (
    id              SERIAL PRIMARY KEY,
    scientific_name VARCHAR(256) UNIQUE NOT NULL,
    common_name     VARCHAR(128),
    gram_stain      CHAR(1),          -- P/N/V (positive/negative/variable)
    od600_factor    DOUBLE PRECISION, -- cells/mL per OD600 unit
    shape           VARCHAR(32),
    notes           TEXT
);

INSERT INTO organisms (scientific_name, common_name, gram_stain, od600_factor, shape) VALUES
    ('Escherichia coli',        'E. coli',        'N', 8e8, 'rod'),
    ('Staphylococcus aureus',   'S. aureus',       'P', 4e8, 'coccus'),
    ('Bacillus subtilis',       'B. subtilis',     'P', 1e9, 'rod'),
    ('Saccharomyces cerevisiae','Baker''s yeast',  NULL, 3e7, 'oval'),
    ('Pseudomonas aeruginosa',  'P. aeruginosa',   'N', 8e8, 'rod'),
    ('Klebsiella pneumoniae',   'K. pneumoniae',   'N', 8e8, 'rod')
ON CONFLICT (scientific_name) DO NOTHING;

-- ── Antibiotics reference ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS antibiotics (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(128) UNIQUE NOT NULL,
    class       VARCHAR(64),
    mechanism   VARCHAR(256),
    spectrum    VARCHAR(64)
);

INSERT INTO antibiotics (name, class, mechanism, spectrum) VALUES
    ('ampicillin',     'Beta-lactam',        'Cell wall synthesis inhibition',  'Broad'),
    ('ciprofloxacin',  'Fluoroquinolone',    'DNA gyrase inhibition',           'Broad'),
    ('gentamicin',     'Aminoglycoside',     'Protein synthesis inhibition',    'Broad'),
    ('vancomycin',     'Glycopeptide',       'Cell wall synthesis inhibition',  'Gram-positive'),
    ('meropenem',      'Carbapenem',         'Cell wall synthesis inhibition',  'Broad')
ON CONFLICT (name) DO NOTHING;

-- ── Trigger: update updated_at ────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_experiments_updated_at
    BEFORE UPDATE ON experiments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Views ─────────────────────────────────────────────────────

CREATE OR REPLACE VIEW recent_experiments AS
SELECT
    e.id,
    e.calculator,
    e.created_at,
    e.notes,
    e.result->>'mu'          AS mu,
    e.result->>'doublingTime' AS doubling_time,
    e.result->>'cfuPerMl'    AS cfu_per_ml
FROM experiments e
ORDER BY e.created_at DESC
LIMIT 100;

CREATE OR REPLACE VIEW mic_resistance_summary AS
SELECT
    organism,
    antibiotic,
    category,
    COUNT(*) AS count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY organism, antibiotic), 1) AS pct
FROM mic_results
GROUP BY organism, antibiotic, category
ORDER BY organism, antibiotic, category;

-- ── Seed data (example experiments) ──────────────────────────

INSERT INTO experiments (calculator, inputs, result, notes) VALUES
    ('growth-rate',
     '{"n1": 1000, "n2": 8000, "t1": 0, "t2": 3}',
     '{"mu": 0.693, "doublingTime": 1.0, "generationTimeMin": 60}',
     'E. coli MG1655 in LB at 37°C'),
    ('cfu',
     '{"colonies": 156, "dilutionFactor": 10000, "volumePlated": 0.1}',
     '{"cfuPerMl": 15600000, "logCfu": 7.19, "isCountable": true}',
     'E. coli overnight culture'),
    ('pcr-efficiency',
     '{"slope": -3.322, "r2": 0.999}',
     '{"efficiency": 100.0, "isAcceptable": true, "qualityRating": "excellent"}',
     'rpoB qPCR standard curve')
ON CONFLICT DO NOTHING;

-- Done
SELECT 'MicroLab schema created successfully.' AS status;
