"""
MicroLab Calculator Suite — Python Scientific Engine
NumPy / SciPy implementations of all microbiology calculations
"""

import numpy as np
from scipy import stats, optimize
from dataclasses import dataclass
from typing import Optional, List, Tuple
import json
import math


# ── Data classes ────────────────────────────────────────────────

@dataclass
class GrowthRateResult:
    mu: float                  # specific growth rate h⁻¹
    doubling_time: float       # hours
    generation_time_min: float # minutes

@dataclass
class CFUResult:
    cfu_per_ml: float
    log_cfu: float
    sci_notation: str
    is_countable: bool
    count_note: str

@dataclass
class PCRResult:
    efficiency_pct: float
    efficiency_fraction: float
    is_acceptable: bool
    quality_rating: str      # excellent / good / poor

@dataclass
class MutationResult:
    mutation_rate: float
    generations: float
    expected_mutants: float

@dataclass
class BiofilmResult:
    bgi: float
    classification: str

@dataclass
class ContaminationResult:
    probability_pct: float
    lambda_rate: float
    risk_level: str


# ── Growth calculations ─────────────────────────────────────────

def growth_rate(n1: float, n2: float, t1: float, t2: float) -> GrowthRateResult:
    """
    Specific growth rate: μ = (ln N₂ − ln N₁) / (t₂ − t₁)
    Doubling time:        Td = ln(2) / μ
    """
    if n1 <= 0 or n2 <= 0:
        raise ValueError("Cell counts must be positive.")
    if t2 <= t1:
        raise ValueError("t2 must be greater than t1.")

    mu = (np.log(n2) - np.log(n1)) / (t2 - t1)
    td = np.log(2) / mu
    return GrowthRateResult(
        mu=float(mu),
        doubling_time=float(td),
        generation_time_min=float(td * 60)
    )


def growth_curve(n0: float, mu: float, t_start: float, t_end: float, steps: int = 100) -> np.ndarray:
    """Return (time, count) array for exponential growth curve."""
    t = np.linspace(t_start, t_end, steps)
    n = n0 * np.exp(mu * (t - t_start))
    return np.column_stack((t, n))


def logistic_growth(n0: float, mu: float, k: float, t_end: float, steps: int = 200) -> np.ndarray:
    """
    Logistic growth model: dN/dt = μN(1 - N/K)
    Solution: N(t) = K / (1 + ((K-N0)/N0) * e^(-μt))
    """
    t = np.linspace(0, t_end, steps)
    n = k / (1 + ((k - n0) / n0) * np.exp(-mu * t))
    return np.column_stack((t, n))


def fit_growth_curve(times: List[float], counts: List[float]) -> dict:
    """Fit exponential growth to observed data using least-squares."""
    t = np.array(times, dtype=float)
    c = np.array(counts, dtype=float)

    if np.any(c <= 0):
        raise ValueError("All counts must be positive for log-transform fit.")

    log_c = np.log(c)
    slope, intercept, r, p, se = stats.linregress(t, log_c)

    mu = slope
    n0 = np.exp(intercept)
    td = np.log(2) / mu if mu > 0 else float('inf')

    return {
        "mu": float(mu),
        "n0_estimate": float(n0),
        "doubling_time": float(td),
        "r_squared": float(r ** 2),
        "p_value": float(p),
        "std_error": float(se),
    }


# ── CFU calculations ────────────────────────────────────────────

def cfu_per_ml(colonies: int, dilution_factor: float, volume_plated_ml: float) -> CFUResult:
    """
    CFU/mL = colonies × dilution_factor / volume_plated
    Valid count range: 30–300 colonies
    """
    if dilution_factor <= 0:
        raise ValueError("Dilution factor must be > 0.")
    if volume_plated_ml <= 0:
        raise ValueError("Volume plated must be > 0.")

    cfu = colonies * dilution_factor / volume_plated_ml
    log_cfu = math.log10(cfu) if cfu > 0 else 0.0
    is_countable = 30 <= colonies <= 300
    count_note = (
        "Countable range (30–300)" if is_countable
        else "TFTC (Too Few To Count)" if colonies < 30
        else "TNTC (Too Numerous To Count)"
    )
    return CFUResult(
        cfu_per_ml=float(cfu),
        log_cfu=float(log_cfu),
        sci_notation=f"{cfu:.3e}",
        is_countable=is_countable,
        count_note=count_note
    )


# ── Serial dilution ─────────────────────────────────────────────

def serial_dilution_plan(stock_conc: float, target_conc: float,
                          total_volume_ml: float, steps: int = 6) -> List[dict]:
    """
    Plan a serial dilution series using C₁V₁ = C₂V₂
    Returns list of dilution steps with volumes.
    """
    if target_conc > stock_conc:
        raise ValueError("Target concentration must be ≤ stock concentration.")
    if steps < 1:
        raise ValueError("Must have at least 1 step.")

    total_dilution = stock_conc / target_conc
    step_factor    = total_dilution ** (1 / steps)
    v1_total       = (target_conc * total_volume_ml) / stock_conc

    result = []
    current_conc = stock_conc
    for i in range(1, steps + 1):
        next_conc = current_conc / step_factor
        v_sample  = total_volume_ml
        v_diluent = v_sample * (step_factor - 1)
        result.append({
            "step": i,
            "dilution_factor": float(step_factor ** i),
            "concentration": float(next_conc),
            "volume_sample_ml": float(v_sample),
            "volume_diluent_ml": float(v_diluent),
        })
        current_conc = next_conc

    return result


# ── OD600 conversion ────────────────────────────────────────────

ORGANISM_FACTORS = {
    "e_coli":       8e8,
    "s_cerevisiae": 3e7,
    "b_subtilis":   1e9,
}

def od600_to_cells(od: float, organism_or_factor, dilution: float = 1.0) -> dict:
    """Convert OD600 reading to cell density."""
    if isinstance(organism_or_factor, str):
        factor = ORGANISM_FACTORS.get(organism_or_factor.lower())
        if factor is None:
            raise ValueError(f"Unknown organism: {organism_or_factor}")
    else:
        factor = float(organism_or_factor)

    cells_per_ml = od * factor * dilution
    phase = (
        "lag"              if od < 0.1
        else "early_exp"   if od < 0.5
        else "mid_exp"     if od < 1.0
        else "late_exp"    if od < 1.5
        else "stationary"
    )
    return {
        "cells_per_ml": float(cells_per_ml),
        "sci_notation": f"{cells_per_ml:.3e}",
        "growth_phase": phase,
        "od600": od,
        "conversion_factor": factor,
    }


# ── PCR efficiency ──────────────────────────────────────────────

def pcr_efficiency(slope: float, r_squared: Optional[float] = None) -> PCRResult:
    """
    PCR efficiency from standard curve slope.
    E = 10^(−1/slope) − 1, expressed as percentage
    Ideal slope ≈ −3.32 for 100% efficiency
    """
    eff = (10 ** (-1.0 / slope) - 1) * 100.0
    is_acceptable = 90.0 <= eff <= 110.0

    if r_squared is None:
        quality = "unknown"
    elif r_squared >= 0.99:
        quality = "excellent"
    elif r_squared >= 0.98:
        quality = "good"
    else:
        quality = "poor"

    return PCRResult(
        efficiency_pct=float(eff),
        efficiency_fraction=float(eff / 100),
        is_acceptable=is_acceptable,
        quality_rating=quality
    )


def pcr_amplification_curve(n0: float, efficiency: float, cycles: int = 40,
                              cq: Optional[float] = None) -> np.ndarray:
    """
    Theoretical PCR amplification: N(c) = N₀ × (1 + E)^c
    Returns array of (cycle, copies).
    """
    c = np.arange(1, cycles + 1)
    n = n0 * (1 + efficiency / 100) ** c
    return np.column_stack((c, n))


# ── Mutation rate (Luria–Delbrück) ─────────────────────────────

def mutation_rate_ld(mutants: int, final_pop: float, initial_pop: float) -> MutationResult:
    """
    Luria–Delbrück mutation rate:
    μ = r / (N × ln(N/N₀))
    """
    if final_pop <= initial_pop:
        raise ValueError("Final population must be greater than initial population.")
    if mutants < 0:
        raise ValueError("Mutant count must be ≥ 0.")

    denom = final_pop * np.log(final_pop / initial_pop)
    if denom == 0:
        raise ValueError("Cannot compute: denominator is zero.")

    mu_rate    = mutants / denom
    generations = np.log2(final_pop / initial_pop)
    expected   = mu_rate * denom

    return MutationResult(
        mutation_rate=float(mu_rate),
        generations=float(generations),
        expected_mutants=float(expected)
    )


def poisson_distribution(lam: float, k_max: int = None) -> Tuple[np.ndarray, np.ndarray]:
    """Return (k, PMF) arrays for Poisson distribution with rate λ."""
    if k_max is None:
        k_max = int(lam * 4) + 10
    k = np.arange(0, k_max + 1)
    log_pmf = -lam + k * np.log(lam) - np.array([sum(np.log(i) for i in range(1, ki+1)) for ki in k])
    pmf = np.exp(log_pmf)
    return k, pmf


# ── Biofilm Growth Index ────────────────────────────────────────

def biofilm_growth_index(od_biofilm: float, od_blank: float, od_planktonic: float) -> BiofilmResult:
    """
    BGI = (OD_biofilm − OD_blank) / OD_planktonic
    Classification thresholds (O'Toole method):
      ≤ 0.1  : non-producer
      ≤ 0.5  : weak
      ≤ 1.0  : moderate
      > 1.0  : strong
    """
    if od_planktonic <= 0:
        raise ValueError("Planktonic OD must be > 0.")
    bgi = (od_biofilm - od_blank) / od_planktonic
    cls = (
        "non_producer" if bgi <= 0.1
        else "weak"     if bgi <= 0.5
        else "moderate" if bgi <= 1.0
        else "strong"
    )
    return BiofilmResult(bgi=float(bgi), classification=cls)


# ── Contamination probability (Poisson) ────────────────────────

SETTLING_RATE = 1e-3  # simplified coefficient

def contamination_probability(particles_per_m3: float, exposure_min: float,
                               viable_fraction: float, sample_vol_ml: float) -> ContaminationResult:
    """
    Poisson contamination model:
    λ = particles × viable_fraction × settling_rate × time / volume
    P(contamination) = 1 − e^(−λ)
    """
    lam  = particles_per_m3 * viable_fraction * SETTLING_RATE * exposure_min / sample_vol_ml
    prob = (1 - np.exp(-lam)) * 100

    risk = (
        "very_low"  if prob < 1
        else "low"       if prob < 5
        else "moderate"  if prob < 20
        else "high"      if prob < 50
        else "very_high"
    )

    return ContaminationResult(
        probability_pct=float(prob),
        lambda_rate=float(lam),
        risk_level=risk
    )


# ── Statistical helpers ─────────────────────────────────────────

def confidence_interval_mean(data: List[float], confidence: float = 0.95) -> dict:
    """Compute mean ± CI for a sample."""
    a = np.array(data, dtype=float)
    n = len(a)
    m = np.mean(a)
    se = stats.sem(a)
    h = se * stats.t.ppf((1 + confidence) / 2, n - 1)
    return {"mean": float(m), "ci_lower": float(m - h), "ci_upper": float(m + h), "n": n}


def linear_regression(x: List[float], y: List[float]) -> dict:
    """Simple linear regression, returns slope/intercept/R²."""
    slope, intercept, r, p, se = stats.linregress(x, y)
    return {
        "slope": float(slope),
        "intercept": float(intercept),
        "r_squared": float(r ** 2),
        "p_value": float(p),
        "std_error": float(se),
    }


# ── CLI entrypoint (for testing) ────────────────────────────────

if __name__ == "__main__":
    # Quick smoke tests
    gr = growth_rate(1000, 8000, 0, 3)
    print(f"Growth rate: {gr.mu:.4f} h⁻¹, Td={gr.doubling_time:.2f} h")

    cfu = cfu_per_ml(156, 10000, 0.1)
    print(f"CFU/mL: {cfu.sci_notation} ({cfu.count_note})")

    pcr = pcr_efficiency(-3.322, 0.999)
    print(f"PCR efficiency: {pcr.efficiency_pct:.1f}% ({pcr.quality_rating})")

    mut = mutation_rate_ld(5, 1e8, 100)
    print(f"Mutation rate: {mut.mutation_rate:.3e} per cell per division")

    bf = biofilm_growth_index(0.85, 0.05, 0.6)
    print(f"BGI: {bf.bgi:.3f} → {bf.classification}")

    ct = contamination_probability(3520, 30, 0.01, 10)
    print(f"Contamination P: {ct.probability_pct:.2f}% ({ct.risk_level})")
