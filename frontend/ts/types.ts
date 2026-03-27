/**
 * MicroLab Calculator Suite — TypeScript Definitions
 * Type-safe interfaces for all calculator modules
 */

// ── Growth Analysis ──────────────────────────────
export interface GrowthRateInput {
  n1: number;        // Initial cell count (cells/mL)
  n2: number;        // Final cell count (cells/mL)
  t1: number;        // Initial time (hours)
  t2: number;        // Final time (hours)
}

export interface GrowthRateResult {
  mu: number;           // Specific growth rate (h⁻¹)
  doublingTime: number; // Td in hours
  generationTime: number; // minutes
}

export interface DoublingTimeInput {
  mu?: number;       // Growth rate (h⁻¹) — optional if counts provided
  n1?: number;       // Initial count
  n2?: number;       // Final count
  time?: number;     // Elapsed time (hours)
}

// ── Colony Analysis ──────────────────────────────
export interface CFUInput {
  colonies: number;      // counted colonies
  dilutionFactor: number; // numeric dilution factor (e.g., 10000 for 10⁻⁴)
  volumePlated: number;  // mL
}

export interface CFUResult {
  cfuPerMl: number;
  isCountable: boolean;   // 30–300 colonies considered valid
  sciNotation: string;
}

export interface SerialDilutionInput {
  stockConcentration: number;  // C1 (CFU/mL)
  targetConcentration: number; // C2
  totalVolume: number;          // V2 (mL)
  steps: number;
}

export interface DilutionStep {
  step: number;
  dilutionFactor: number;
  concentration: number;
  volumeSample: number;
  volumeDiluent: number;
}

// ── OD600 ─────────────────────────────────────
export interface OD600Input {
  od600: number;
  conversionFactor: number;  // cells/mL per OD unit
  dilutionFactor: number;
}

export interface OD600Result {
  cellsPerMl: number;
  growthPhase: 'lag' | 'early_exponential' | 'mid_exponential' | 'late_exponential' | 'stationary';
}

// ── PCR ───────────────────────────────────────
export interface PCRInput {
  slope: number;    // slope of standard curve
  r2?: number;      // R² of standard curve
  cq?: number;      // quantification cycle
}

export interface PCRResult {
  efficiency: number;        // as percentage
  efficiencyFraction: number; // 0–1
  qualityRating: 'excellent' | 'good' | 'poor';
  isAcceptable: boolean;     // 90–110% is acceptable
}

// ── Mutation Rate ─────────────────────────────
export interface MutationRateInput {
  mutants: number;           // r: observed mutants
  finalPopulation: number;   // N
  initialPopulation: number; // N0
}

export interface MutationRateResult {
  mutationRate: number;      // mutations per cell per division
  generations: number;
  expectedMutants: number;
}

// ── MIC ──────────────────────────────────────
export type MICCategory = 'susceptible' | 'intermediate' | 'resistant' | 'no_breakpoint';

export interface MICInput {
  organism: 'e_coli' | 's_aureus' | 'p_aeruginosa' | 'k_pneumoniae';
  antibiotic: 'ampicillin' | 'ciprofloxacin' | 'gentamicin' | 'vancomycin' | 'meropenem';
  measuredMIC: number; // mg/L
}

export interface MICResult {
  category: MICCategory;
  sBreakpoint: number | null;
  rBreakpoint: number | null;
  interpretation: string;
}

// ── Biofilm ───────────────────────────────────
export interface BiofilmInput {
  odBiofilm: number;
  odBlank: number;
  odPlanktonic: number;
}

export interface BiofilmResult {
  bgi: number;
  classification: 'non_producer' | 'weak' | 'moderate' | 'strong';
}

// ── Contamination ─────────────────────────────
export interface ContaminationInput {
  particles: number;     // particles/m³
  exposureTime: number;  // minutes
  viableFraction: number; // 0–1
  sampleVolume: number;  // mL
}

export interface ContaminationResult {
  probability: number;   // 0–100%
  lambda: number;        // Poisson rate
  riskLevel: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high';
}

// ── API Response wrapper ──────────────────────
export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
  calculator: string;
}

// ── Experiment record (DB) ────────────────────
export interface ExperimentRecord {
  id?: number;
  calculator: string;
  inputs: Record<string, number | string>;
  result: Record<string, number | string>;
  notes?: string;
  created_at?: string;
}
