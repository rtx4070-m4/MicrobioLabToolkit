/*
 * MicroLab Calculator Suite — C Library
 * Low-level microbiology formula implementations
 * Compile: gcc -O2 -lm -shared -fPIC -o libmicrolab.so microlab.c
 *          gcc -O2 -lm -o microlab_demo microlab.c -DMAIN
 */

#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>

/* ── Error codes ─────────────────────────────────────────── */
#define ML_OK             0
#define ML_ERR_INVALID   -1
#define ML_ERR_DOMAIN    -2
#define ML_ERR_OVERFLOW  -3

/* ── Growth Rate ─────────────────────────────────────────── */

/**
 * growth_rate - Specific growth rate
 * μ = (ln N₂ − ln N₁) / (t₂ − t₁)
 * @n1: initial cell count (> 0)
 * @n2: final cell count   (> 0)
 * @t1: initial time (hours)
 * @t2: final time   (hours, > t1)
 * @out_mu: pointer to store result
 * Returns: ML_OK or error code
 */
int growth_rate(double n1, double n2, double t1, double t2, double *out_mu) {
    if (!out_mu) return ML_ERR_INVALID;
    if (n1 <= 0.0 || n2 <= 0.0) return ML_ERR_DOMAIN;
    if (t2 <= t1) return ML_ERR_DOMAIN;
    *out_mu = (log(n2) - log(n1)) / (t2 - t1);
    return ML_OK;
}

/**
 * doubling_time - Td = ln(2) / μ
 */
int doubling_time(double mu, double *out_td) {
    if (!out_td) return ML_ERR_INVALID;
    if (mu <= 0.0) return ML_ERR_DOMAIN;
    *out_td = M_LN2 / mu;
    return ML_OK;
}

/**
 * exp_count - N(t) = N₀ · e^(μt)
 */
double exp_count(double n0, double mu, double t) {
    return n0 * exp(mu * t);
}

/**
 * logistic_count - N(t) = K / (1 + ((K-N0)/N0) * e^(-μt))
 */
int logistic_count(double n0, double mu, double K, double t, double *out_n) {
    if (!out_n || K <= 0.0 || n0 <= 0.0) return ML_ERR_DOMAIN;
    *out_n = K / (1.0 + ((K - n0) / n0) * exp(-mu * t));
    return ML_OK;
}

/* ── CFU Calculation ─────────────────────────────────────── */

/**
 * cfu_per_ml - CFU/mL = colonies × dilution / volume
 */
int cfu_per_ml(double colonies, double dilution_factor,
               double volume_ml, double *out_cfu) {
    if (!out_cfu) return ML_ERR_INVALID;
    if (dilution_factor <= 0.0 || volume_ml <= 0.0) return ML_ERR_DOMAIN;
    *out_cfu = colonies * dilution_factor / volume_ml;
    return ML_OK;
}

/* ── Serial Dilution ─────────────────────────────────────── */

typedef struct {
    int    step;
    double dilution_factor;
    double concentration;
    double vol_sample_ml;
    double vol_diluent_ml;
} DilutionStep;

/**
 * serial_dilution - Compute serial dilution steps
 * @stock_conc:    C1 (CFU/mL)
 * @target_conc:   C2 (CFU/mL)
 * @total_vol_ml:  V2 (mL)
 * @steps:         number of dilution steps
 * @out_steps:     pre-allocated array of DilutionStep[steps]
 */
int serial_dilution(double stock_conc, double target_conc, double total_vol_ml,
                    int steps, DilutionStep *out_steps) {
    if (!out_steps || steps <= 0) return ML_ERR_INVALID;
    if (target_conc > stock_conc) return ML_ERR_DOMAIN;

    double total_dil   = stock_conc / target_conc;
    double step_factor = pow(total_dil, 1.0 / steps);
    double current     = stock_conc;

    for (int i = 0; i < steps; i++) {
        double next = current / step_factor;
        out_steps[i].step           = i + 1;
        out_steps[i].dilution_factor = pow(step_factor, i + 1);
        out_steps[i].concentration   = next;
        out_steps[i].vol_sample_ml   = total_vol_ml;
        out_steps[i].vol_diluent_ml  = total_vol_ml * (step_factor - 1.0);
        current = next;
    }
    return ML_OK;
}

/* ── OD600 Conversion ────────────────────────────────────── */

#define FACTOR_E_COLI       8e8
#define FACTOR_S_CEREVISIAE 3e7
#define FACTOR_B_SUBTILIS   1e9

typedef enum {
    ORGANISM_E_COLI       = 0,
    ORGANISM_S_CEREVISIAE = 1,
    ORGANISM_B_SUBTILIS   = 2,
} Organism;

int od600_to_cells(double od, Organism org, double dilution, double *out_cells) {
    if (!out_cells || od < 0.0) return ML_ERR_DOMAIN;
    double factors[] = { FACTOR_E_COLI, FACTOR_S_CEREVISIAE, FACTOR_B_SUBTILIS };
    if (org < 0 || org > 2) return ML_ERR_INVALID;
    *out_cells = od * factors[org] * dilution;
    return ML_OK;
}

/* ── PCR Efficiency ──────────────────────────────────────── */

/**
 * pcr_efficiency - E = (10^(−1/slope) − 1) × 100%
 */
int pcr_efficiency(double slope, double *out_eff) {
    if (!out_eff || slope >= 0.0) return ML_ERR_DOMAIN;
    *out_eff = (pow(10.0, -1.0 / slope) - 1.0) * 100.0;
    return ML_OK;
}

/* ── Mutation Rate ───────────────────────────────────────── */

/**
 * mutation_rate_ld - Luria-Delbrück
 * μ = r / (N × ln(N/N₀))
 */
int mutation_rate_ld(double r, double N, double N0, double *out_mu) {
    if (!out_mu) return ML_ERR_INVALID;
    if (N <= N0 || N0 <= 0.0) return ML_ERR_DOMAIN;
    double denom = N * log(N / N0);
    if (denom == 0.0) return ML_ERR_DOMAIN;
    *out_mu = r / denom;
    return ML_OK;
}

/* ── Biofilm Growth Index ────────────────────────────────── */

/**
 * biofilm_index - BGI = (OD_b − OD_blank) / OD_p
 */
int biofilm_index(double od_b, double od_blank, double od_p, double *out_bgi) {
    if (!out_bgi || od_p <= 0.0) return ML_ERR_DOMAIN;
    *out_bgi = (od_b - od_blank) / od_p;
    return ML_OK;
}

/* ── Contamination Probability ───────────────────────────── */

#define SETTLING_RATE 1e-3

/**
 * contamination_prob - Poisson contamination model
 * P = 1 − e^(−λ)
 */
int contamination_prob(double particles, double exposure_min, double viable_frac,
                        double sample_vol_ml, double *out_prob) {
    if (!out_prob || sample_vol_ml <= 0.0) return ML_ERR_DOMAIN;
    double lambda = particles * viable_frac * SETTLING_RATE * exposure_min / sample_vol_ml;
    *out_prob = (1.0 - exp(-lambda)) * 100.0;
    return ML_OK;
}

/* ── Poisson PMF ─────────────────────────────────────────── */

/**
 * poisson_pmf - P(k; λ) = e^(−λ) · λ^k / k!
 */
double poisson_pmf(double lambda, int k) {
    if (k < 0 || lambda < 0.0) return 0.0;
    double log_p = -lambda + k * log(lambda);
    for (int i = 1; i <= k; i++) log_p -= log((double)i);
    return exp(log_p);
}

/* ── MIC Breakpoints ─────────────────────────────────────── */

typedef enum { MIC_SUSCEPTIBLE = 0, MIC_INTERMEDIATE = 1, MIC_RESISTANT = 2, MIC_NO_BP = 3 } MICCategory;

typedef struct { const char *organism; const char *antibiotic; double s_break; double r_break; } MICBreakpoint;

static const MICBreakpoint BREAKPOINTS[] = {
    {"e_coli",       "ampicillin",     8.0,   8.0  },
    {"e_coli",       "ciprofloxacin",  0.25,  0.5  },
    {"e_coli",       "gentamicin",     2.0,   4.0  },
    {"e_coli",       "meropenem",      2.0,   8.0  },
    {"s_aureus",     "ampicillin",     0.25,  1.0  },
    {"s_aureus",     "ciprofloxacin",  1.0,   2.0  },
    {"s_aureus",     "gentamicin",     1.0,   2.0  },
    {"s_aureus",     "vancomycin",     2.0,   2.0  },
    {"p_aeruginosa", "ciprofloxacin",  0.5,   1.0  },
    {"p_aeruginosa", "gentamicin",     4.0,   8.0  },
    {"p_aeruginosa", "meropenem",      2.0,   8.0  },
    {NULL, NULL, 0, 0}
};

/**
 * interpret_mic - Return MIC category based on EUCAST-like breakpoints
 */
MICCategory interpret_mic(const char *organism, const char *antibiotic, double mic) {
    for (int i = 0; BREAKPOINTS[i].organism != NULL; i++) {
        if (strcmp(BREAKPOINTS[i].organism, organism) == 0 &&
            strcmp(BREAKPOINTS[i].antibiotic, antibiotic) == 0) {
            double s = BREAKPOINTS[i].s_break;
            double r = BREAKPOINTS[i].r_break;
            if (mic <= s) return MIC_SUSCEPTIBLE;
            if (mic <= r) return MIC_INTERMEDIATE;
            return MIC_RESISTANT;
        }
    }
    return MIC_NO_BP;
}

/* ── Simple statistical helpers ──────────────────────────── */

double array_mean(const double *data, size_t n) {
    if (n == 0) return 0.0;
    double sum = 0.0;
    for (size_t i = 0; i < n; i++) sum += data[i];
    return sum / n;
}

double array_std(const double *data, size_t n) {
    if (n < 2) return 0.0;
    double m = array_mean(data, n);
    double var = 0.0;
    for (size_t i = 0; i < n; i++) var += (data[i] - m) * (data[i] - m);
    return sqrt(var / n);
}

double geometric_mean(const double *data, size_t n) {
    if (n == 0) return 0.0;
    double log_sum = 0.0;
    for (size_t i = 0; i < n; i++) {
        if (data[i] <= 0.0) return 0.0;
        log_sum += log(data[i]);
    }
    return exp(log_sum / n);
}

/* ── Main demo ────────────────────────────────────────────── */

#ifdef MAIN
int main(void) {
    printf("=== MicroLab C Library Demo ===\n\n");

    double mu, td, cfu, eff, mut_rate, bgi, ct, cells_ml;

    growth_rate(1000.0, 8000.0, 0.0, 3.0, &mu);
    doubling_time(mu, &td);
    printf("Growth rate: mu=%.4f h-1, Td=%.2f h\n", mu, td);

    cfu_per_ml(156.0, 10000.0, 0.1, &cfu);
    printf("CFU/mL: %.3e\n", cfu);

    pcr_efficiency(-3.322, &eff);
    printf("PCR efficiency: %.1f%%\n", eff);

    mutation_rate_ld(5.0, 1e8, 100.0, &mut_rate);
    printf("Mutation rate: %.4e\n", mut_rate);

    biofilm_index(0.85, 0.05, 0.6, &bgi);
    printf("BGI: %.3f\n", bgi);

    contamination_prob(3520.0, 30.0, 0.01, 10.0, &ct);
    printf("Contamination: %.2f%%\n", ct);

    od600_to_cells(0.5, ORGANISM_E_COLI, 1.0, &cells_ml);
    printf("OD600=0.5 E.coli: %.2e cells/mL\n", cells_ml);

    /* Serial dilution */
    DilutionStep steps[4];
    serial_dilution(1e6, 1e2, 1.0, 4, steps);
    printf("\nSerial dilution plan:\n");
    for (int i = 0; i < 4; i++) {
        printf("  Step %d: %.2e CFU/mL  (%.3f mL + %.3f mL diluent)\n",
            steps[i].step, steps[i].concentration,
            steps[i].vol_sample_ml, steps[i].vol_diluent_ml);
    }

    /* MIC */
    const char *cat_names[] = {"Susceptible", "Intermediate", "Resistant", "No breakpoint"};
    MICCategory cat = interpret_mic("e_coli", "ciprofloxacin", 0.125);
    printf("\nMIC (E.coli, ciprofloxacin, 0.125 mg/L): %s\n", cat_names[cat]);

    /* Poisson PMF */
    printf("\nPoisson PMF (lambda=3): ");
    for (int k = 0; k <= 8; k++) printf("P(%d)=%.3f ", k, poisson_pmf(3.0, k));
    printf("\n");

    return 0;
}
#endif /* MAIN */
