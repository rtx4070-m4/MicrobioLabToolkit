/*!
 * MicroLab Calculator Suite — Rust Core Math Engine
 * High-performance microbiology calculations
 * Compile: cargo build --release
 */

use std::f64::consts::{E, LN_2};

// ── Error type ───────────────────────────────────────────────────

#[derive(Debug, Clone, PartialEq)]
pub struct CalcError(pub String);

impl std::fmt::Display for CalcError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "CalcError: {}", self.0)
    }
}

type Result<T> = std::result::Result<T, CalcError>;

// ── Growth Rate ───────────────────────────────────────────────────

/// μ = (ln N₂ − ln N₁) / (t₂ − t₁)
pub fn growth_rate(n1: f64, n2: f64, t1: f64, t2: f64) -> Result<f64> {
    if n1 <= 0.0 || n2 <= 0.0 {
        return Err(CalcError("Cell counts must be positive.".into()));
    }
    if t2 <= t1 {
        return Err(CalcError("t2 must be greater than t1.".into()));
    }
    Ok((n2.ln() - n1.ln()) / (t2 - t1))
}

/// Td = ln(2) / μ
pub fn doubling_time(mu: f64) -> Result<f64> {
    if mu <= 0.0 {
        return Err(CalcError("Growth rate must be positive.".into()));
    }
    Ok(LN_2 / mu)
}

/// N(t) = N₀ · e^(μt)
pub fn exponential_count(n0: f64, mu: f64, t: f64) -> f64 {
    n0 * (mu * t).exp()
}

/// Logistic N(t) = K / (1 + ((K−N₀)/N₀) · e^(−μt))
pub fn logistic_count(n0: f64, mu: f64, k: f64, t: f64) -> Result<f64> {
    if k <= 0.0 {
        return Err(CalcError("Carrying capacity K must be positive.".into()));
    }
    Ok(k / (1.0 + ((k - n0) / n0) * (-mu * t).exp()))
}

// ── CFU Calculation ───────────────────────────────────────────────

/// CFU/mL = colonies × dilution_factor / volume_plated
pub fn cfu_per_ml(colonies: f64, dilution_factor: f64, volume_plated_ml: f64) -> Result<f64> {
    if dilution_factor <= 0.0 {
        return Err(CalcError("Dilution factor must be > 0.".into()));
    }
    if volume_plated_ml <= 0.0 {
        return Err(CalcError("Volume plated must be > 0.".into()));
    }
    Ok(colonies * dilution_factor / volume_plated_ml)
}

// ── Serial Dilution ───────────────────────────────────────────────

#[derive(Debug, Clone)]
pub struct DilutionStep {
    pub step: usize,
    pub dilution_factor: f64,
    pub concentration: f64,
    pub volume_sample_ml: f64,
    pub volume_diluent_ml: f64,
}

/// C₁V₁ = C₂V₂ serial dilution planner
pub fn serial_dilution(
    stock_conc: f64,
    target_conc: f64,
    total_volume_ml: f64,
    steps: usize,
) -> Result<Vec<DilutionStep>> {
    if target_conc > stock_conc {
        return Err(CalcError("Target concentration must be ≤ stock.".into()));
    }
    if steps == 0 {
        return Err(CalcError("Must have at least 1 step.".into()));
    }

    let total_dil  = stock_conc / target_conc;
    let step_factor = total_dil.powf(1.0 / steps as f64);
    let mut current = stock_conc;
    let mut result  = Vec::with_capacity(steps);

    for i in 1..=steps {
        let next = current / step_factor;
        result.push(DilutionStep {
            step: i,
            dilution_factor: step_factor.powi(i as i32),
            concentration:   next,
            volume_sample_ml: total_volume_ml,
            volume_diluent_ml: total_volume_ml * (step_factor - 1.0),
        });
        current = next;
    }

    Ok(result)
}

// ── OD600 Conversion ──────────────────────────────────────────────

pub const FACTOR_E_COLI:       f64 = 8e8;
pub const FACTOR_S_CEREVISIAE: f64 = 3e7;
pub const FACTOR_B_SUBTILIS:   f64 = 1e9;

pub fn od600_to_cells(od: f64, conversion_factor: f64, dilution: f64) -> Result<f64> {
    if od < 0.0 {
        return Err(CalcError("OD must be ≥ 0.".into()));
    }
    Ok(od * conversion_factor * dilution)
}

// ── PCR Efficiency ────────────────────────────────────────────────

/// E = 10^(−1/slope) − 1, expressed as percentage
pub fn pcr_efficiency(slope: f64) -> Result<f64> {
    if slope >= 0.0 {
        return Err(CalcError("Slope should be negative for valid PCR standard curve.".into()));
    }
    let eff = (10_f64.powf(-1.0 / slope) - 1.0) * 100.0;
    Ok(eff)
}

// ── Mutation Rate (Luria–Delbrück) ────────────────────────────────

/// μ = r / (N · ln(N/N₀))
pub fn mutation_rate(mutants: f64, final_pop: f64, initial_pop: f64) -> Result<f64> {
    if final_pop <= initial_pop {
        return Err(CalcError("Final population must exceed initial population.".into()));
    }
    let denom = final_pop * (final_pop / initial_pop).ln();
    if denom == 0.0 {
        return Err(CalcError("Denominator is zero.".into()));
    }
    Ok(mutants / denom)
}

// ── Biofilm Growth Index ──────────────────────────────────────────

/// BGI = (OD_biofilm − OD_blank) / OD_planktonic
pub fn biofilm_index(od_biofilm: f64, od_blank: f64, od_planktonic: f64) -> Result<f64> {
    if od_planktonic <= 0.0 {
        return Err(CalcError("Planktonic OD must be > 0.".into()));
    }
    Ok((od_biofilm - od_blank) / od_planktonic)
}

// ── Contamination Probability ─────────────────────────────────────

const SETTLING_RATE: f64 = 1e-3;

/// P = 1 − e^(−λ), Poisson model
pub fn contamination_probability(
    particles: f64,
    exposure_min: f64,
    viable_fraction: f64,
    sample_vol_ml: f64,
) -> Result<f64> {
    if sample_vol_ml <= 0.0 {
        return Err(CalcError("Sample volume must be > 0.".into()));
    }
    let lambda = particles * viable_fraction * SETTLING_RATE * exposure_min / sample_vol_ml;
    Ok((1.0 - (-lambda).exp()) * 100.0)
}

// ── RK4 ODE Solver ────────────────────────────────────────────────

/// Generic RK4 integrator for dN/dt = f(t, N)
pub fn rk4<F>(f: F, y0: f64, t_start: f64, t_end: f64, dt: f64) -> Vec<(f64, f64)>
where
    F: Fn(f64, f64) -> f64,
{
    let steps = ((t_end - t_start) / dt).ceil() as usize;
    let mut result = Vec::with_capacity(steps + 1);
    let mut t = t_start;
    let mut y = y0;
    result.push((t, y));

    for _ in 0..steps {
        let k1 = f(t,        y);
        let k2 = f(t + dt/2.0, y + dt/2.0 * k1);
        let k3 = f(t + dt/2.0, y + dt/2.0 * k2);
        let k4 = f(t + dt,   y + dt * k3);
        y = (y + dt/6.0 * (k1 + 2.0*k2 + 2.0*k3 + k4)).max(0.0);
        t += dt;
        result.push((t, y));
    }
    result
}

// ── Statistical Helpers ───────────────────────────────────────────

/// Population mean
pub fn mean(data: &[f64]) -> f64 {
    if data.is_empty() { return f64::NAN; }
    data.iter().sum::<f64>() / data.len() as f64
}

/// Population standard deviation
pub fn std_dev(data: &[f64]) -> f64 {
    let m = mean(data);
    let variance = data.iter().map(|x| (x - m).powi(2)).sum::<f64>() / data.len() as f64;
    variance.sqrt()
}

/// Geometric mean (for MIC distributions)
pub fn geometric_mean(data: &[f64]) -> f64 {
    if data.is_empty() || data.iter().any(|&x| x <= 0.0) { return f64::NAN; }
    let log_sum: f64 = data.iter().map(|x| x.ln()).sum();
    (log_sum / data.len() as f64).exp()
}

/// Log10 of value (safe)
pub fn log10_safe(x: f64) -> f64 {
    if x <= 0.0 { f64::NEG_INFINITY } else { x.log10() }
}

// ── Main (CLI demo) ───────────────────────────────────────────────

fn main() {
    println!("=== MicroLab Rust Core Engine ===\n");

    // Growth rate
    let mu = growth_rate(1000.0, 8000.0, 0.0, 3.0).unwrap();
    let td = doubling_time(mu).unwrap();
    println!("Growth rate: μ={:.4} h⁻¹, Td={:.2} h", mu, td);

    // CFU
    let cfu = cfu_per_ml(156.0, 10000.0, 0.1).unwrap();
    println!("CFU/mL: {:.2e}", cfu);

    // PCR
    let eff = pcr_efficiency(-3.322).unwrap();
    println!("PCR efficiency: {:.1}%", eff);

    // Mutation
    let mu_rate = mutation_rate(5.0, 1e8, 100.0).unwrap();
    println!("Mutation rate: {:.4e}", mu_rate);

    // Biofilm
    let bgi = biofilm_index(0.85, 0.05, 0.6).unwrap();
    println!("BGI: {:.3}", bgi);

    // Contamination
    let ct = contamination_probability(3520.0, 30.0, 0.01, 10.0).unwrap();
    println!("Contamination probability: {:.2}%", ct);

    // Serial dilution
    let steps = serial_dilution(1e6, 1e2, 1.0, 4).unwrap();
    println!("\nSerial dilution plan:");
    for s in &steps {
        println!("  Step {}: {:.2e} CFU/mL", s.step, s.concentration);
    }

    // Logistic growth curve
    println!("\nLogistic growth N(t) every 2h:");
    for t in (0..=10).step_by(2) {
        let n = logistic_count(1e3, 0.693, 1e9, t as f64).unwrap();
        println!("  t={}h: {:.3e}", t, n);
    }

    // Statistical helpers
    let mics = vec![0.25, 0.5, 1.0, 2.0, 4.0];
    println!("\nMIC stats: GM={:.2}, mean={:.2}, sd={:.2}",
        geometric_mean(&mics), mean(&mics), std_dev(&mics));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_growth_rate() {
        let mu = growth_rate(1000.0, 8000.0, 0.0, 3.0).unwrap();
        assert!((mu - (8_f64.ln() / 3.0)).abs() < 1e-10);
    }

    #[test]
    fn test_doubling_time() {
        let mu = growth_rate(1000.0, 2000.0, 0.0, 1.0).unwrap();
        let td = doubling_time(mu).unwrap();
        assert!((td - 1.0).abs() < 1e-8);
    }

    #[test]
    fn test_cfu() {
        let cfu = cfu_per_ml(156.0, 10000.0, 0.1).unwrap();
        assert!((cfu - 15_600_000.0).abs() < 1.0);
    }

    #[test]
    fn test_pcr_efficiency_ideal() {
        let eff = pcr_efficiency(-3.322).unwrap();
        assert!((eff - 100.0).abs() < 0.5);
    }

    #[test]
    fn test_mutation_rate() {
        let rate = mutation_rate(5.0, 1e8, 100.0).unwrap();
        assert!(rate > 0.0);
    }

    #[test]
    fn test_biofilm_strong() {
        let bgi = biofilm_index(1.5, 0.05, 0.6).unwrap();
        assert!(bgi > 1.0);
    }

    #[test]
    fn test_contamination_probability_bounds() {
        let p = contamination_probability(1000.0, 30.0, 0.01, 10.0).unwrap();
        assert!(p >= 0.0 && p <= 100.0);
    }

    #[test]
    fn test_geometric_mean() {
        let gm = geometric_mean(&[1.0, 2.0, 4.0]);
        assert!((gm - 2_f64.powf(2.0/3.0 * 2.0 - 0.415_f64)).abs() < 0.01);
    }

    #[test]
    fn test_invalid_growth_rate() {
        assert!(growth_rate(-1.0, 8000.0, 0.0, 3.0).is_err());
        assert!(growth_rate(1000.0, 8000.0, 5.0, 3.0).is_err());
    }

    #[test]
    fn test_logistic_growth() {
        let n = logistic_count(1e3, 0.693, 1e9, 100.0).unwrap();
        assert!((n - 1e9).abs() / 1e9 < 0.001);
    }
}
