/*
 * MicroLab Calculator Suite — C Library Header
 */
#ifndef MICROLAB_H
#define MICROLAB_H

#include <stddef.h>

/* Error codes */
#define ML_OK           0
#define ML_ERR_INVALID -1
#define ML_ERR_DOMAIN  -2
#define ML_ERR_OVERFLOW -3

/* Organism constants */
typedef enum {
    ORGANISM_E_COLI       = 0,
    ORGANISM_S_CEREVISIAE = 1,
    ORGANISM_B_SUBTILIS   = 2,
} Organism;

/* MIC category */
typedef enum {
    MIC_SUSCEPTIBLE  = 0,
    MIC_INTERMEDIATE = 1,
    MIC_RESISTANT    = 2,
    MIC_NO_BP        = 3,
} MICCategory;

/* Dilution step */
typedef struct {
    int    step;
    double dilution_factor;
    double concentration;
    double vol_sample_ml;
    double vol_diluent_ml;
} DilutionStep;

/* Growth */
int    growth_rate(double n1, double n2, double t1, double t2, double *out_mu);
int    doubling_time(double mu, double *out_td);
double exp_count(double n0, double mu, double t);
int    logistic_count(double n0, double mu, double K, double t, double *out_n);

/* Colony */
int  cfu_per_ml(double colonies, double dilution_factor, double volume_ml, double *out_cfu);
int  serial_dilution(double stock_conc, double target_conc, double total_vol_ml, int steps, DilutionStep *out_steps);

/* OD600 */
int  od600_to_cells(double od, Organism org, double dilution, double *out_cells);

/* PCR */
int  pcr_efficiency(double slope, double *out_eff);

/* Mutation */
int  mutation_rate_ld(double r, double N, double N0, double *out_mu);

/* Biofilm */
int  biofilm_index(double od_b, double od_blank, double od_p, double *out_bgi);

/* Contamination */
int  contamination_prob(double particles, double exposure_min, double viable_frac,
                         double sample_vol_ml, double *out_prob);

/* Statistics */
double array_mean(const double *data, size_t n);
double array_std(const double *data, size_t n);
double geometric_mean(const double *data, size_t n);
double poisson_pmf(double lambda, int k);

/* MIC */
MICCategory interpret_mic(const char *organism, const char *antibiotic, double mic);

#endif /* MICROLAB_H */
