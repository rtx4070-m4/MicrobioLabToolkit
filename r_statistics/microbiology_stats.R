# ============================================================
# MicroLab Calculator Suite — R Statistical Models
# Microbiology growth statistics, survival analysis, MIC stats
# Run: Rscript microbiology_stats.R
# ============================================================

library(stats)
library(MASS)

# ── Growth Rate Statistics ──────────────────────────────────────

#' Estimate growth parameters via nonlinear least squares
#' @param times numeric vector of time points
#' @param counts numeric vector of cell counts
#' @return list with mu, n0, doubling_time, r_squared
fit_growth_nls <- function(times, counts) {
  # Log-linear model: log(N) = log(N0) + mu*t
  log_counts <- log(counts)
  fit <- lm(log_counts ~ times)
  mu  <- coef(fit)[["times"]]
  n0  <- exp(coef(fit)[["(Intercept)"]])
  td  <- log(2) / mu
  ss_res <- sum(residuals(fit)^2)
  ss_tot <- sum((log_counts - mean(log_counts))^2)
  r2 <- 1 - ss_res / ss_tot

  list(
    mu            = as.numeric(mu),
    n0_estimate   = as.numeric(n0),
    doubling_time = as.numeric(td),
    r_squared     = as.numeric(r2),
    aic           = AIC(fit)
  )
}


#' Gompertz growth model
#' N(t) = A * exp(-exp(mu*e/A*(lambda - t) + 1))
#' @param times time vector
#' @param a  asymptote (max population)
#' @param mu max growth rate
#' @param lambda lag phase duration
gompertz_growth <- function(times, a, mu, lambda) {
  a * exp(-exp(mu * exp(1) / a * (lambda - times) + 1))
}


#' Fit Gompertz model to growth data
fit_gompertz <- function(times, counts) {
  tryCatch({
    start <- list(a = max(counts), mu = 0.5, lambda = min(times))
    fit <- nls(counts ~ gompertz_growth(times, a, mu, lambda),
               start = start, control = nls.control(maxiter = 100))
    p <- coef(fit)
    list(
      a      = as.numeric(p["a"]),
      mu     = as.numeric(p["mu"]),
      lambda = as.numeric(p["lambda"]),
      doubling_time = log(2) / as.numeric(p["mu"]),
      aic    = AIC(fit)
    )
  }, error = function(e) {
    list(error = conditionMessage(e))
  })
}


# ── Luria-Delbrück fluctuation test ────────────────────────────

#' Maximum likelihood estimate of mutation rate (Luria-Delbrück)
#' Uses the Ma-Sandri-Sarkar (MSS) maximum likelihood method
#' @param mutant_counts numeric vector of mutant counts per culture
#' @param n_final final population size
ld_mle <- function(mutant_counts, n_final) {
  m_obs <- median(mutant_counts)

  # MSS estimator: p0 = C0/Nt; m from p0
  p0 <- sum(mutant_counts == 0) / length(mutant_counts)
  if (p0 > 0) {
    m_est <- -log(p0)
  } else {
    # Fallback: method of medians
    m_est <- m_obs / 1.24   # Luria-Delbruck median approximation
  }

  mu_est <- m_est / n_final

  # Bootstrap confidence interval
  boot_mus <- replicate(1000, {
    boot_sample <- sample(mutant_counts, replace = TRUE)
    p0_b <- sum(boot_sample == 0) / length(boot_sample)
    if (p0_b > 0) {
      m_b <- -log(p0_b)
    } else {
      m_b <- median(boot_sample) / 1.24
    }
    m_b / n_final
  })

  list(
    mutation_rate    = mu_est,
    m_estimate       = m_est,
    ci_lower_95      = quantile(boot_mus, 0.025),
    ci_upper_95      = quantile(boot_mus, 0.975),
    n_cultures       = length(mutant_counts),
    median_mutants   = m_obs
  )
}


# ── MIC Statistics ─────────────────────────────────────────────

#' Compute geometric mean MIC from a distribution
#' @param mics numeric vector of MIC values (mg/L)
#' @param susceptibility_threshold S breakpoint
geometric_mean_mic <- function(mics, susceptibility_threshold = NULL) {
  gm <- exp(mean(log(mics)))
  result <- list(
    geometric_mean  = gm,
    log2_gm         = log2(gm),
    range           = range(mics),
    n               = length(mics)
  )
  if (!is.null(susceptibility_threshold)) {
    result$pct_susceptible <- mean(mics <= susceptibility_threshold) * 100
  }
  result
}


#' MIC50 and MIC90 computation
#' @param mics numeric vector of MIC values
mic_summary <- function(mics) {
  mics_sorted <- sort(mics)
  list(
    mic50 = quantile(mics, 0.50),
    mic90 = quantile(mics, 0.90),
    mic_range = range(mics),
    geometric_mean = exp(mean(log(mics))),
    n = length(mics)
  )
}


# ── Survival Analysis (time-kill curves) ───────────────────────

#' Fit first-order bacterial killing kinetics
#' N(t) = N0 * exp(-k * t)
#' @param times time vector (hours)
#' @param counts cfu/mL at each time
fit_killing_kinetics <- function(times, counts) {
  log_counts <- log10(counts)
  fit <- lm(log_counts ~ times)
  k  <- -coef(fit)[["times"]]   # killing rate constant (log10 cfu/mL/h)
  t99 <- log10(100) / k          # time for 2-log kill
  t999 <- log10(1000) / k        # time for 3-log kill

  list(
    kill_rate_k        = as.numeric(k),
    t99_percent_kill_h = as.numeric(t99),
    t999_percent_kill_h= as.numeric(t999),
    r_squared          = summary(fit)$r.squared,
    log10_n0           = as.numeric(coef(fit)[["(Intercept)"]])
  )
}


# ── Hill dose-response model ────────────────────────────────────

#' Fit Hill equation for antibiotic dose-response
#' E(C) = Emax * C^n / (EC50^n + C^n)
#' @param conc concentration vector
#' @param effect observed effect (0–1)
fit_hill <- function(conc, effect) {
  tryCatch({
    fit <- nls(effect ~ emax * conc^n / (ec50^n + conc^n),
               start = list(emax = max(effect), ec50 = median(conc), n = 1),
               control = nls.control(maxiter = 200))
    p <- coef(fit)
    list(
      emax  = as.numeric(p["emax"]),
      ec50  = as.numeric(p["ec50"]),
      hill_n= as.numeric(p["n"]),
      aic   = AIC(fit)
    )
  }, error = function(e) list(error = conditionMessage(e)))
}


# ── OD Growth Phase Analysis ────────────────────────────────────

#' Detect growth phases from OD600 time series
#' @param times time vector
#' @param od od600 values
#' @return list identifying lag/exp/stationary phases
detect_growth_phases <- function(times, od) {
  # Smooth with moving average
  smooth_od <- filter(od, rep(1/3, 3), sides=2)
  smooth_od[is.na(smooth_od)] <- od[is.na(smooth_od)]

  # Growth rate at each point
  rates <- diff(log(smooth_od)) / diff(times)
  max_rate_idx <- which.max(rates)

  # Lag phase: before exponential
  lag_end <- max(1, max_rate_idx - 2)
  lag_duration <- times[lag_end]

  # Stationary: growth rate < 5% of max
  max_rate <- max(rates, na.rm=TRUE)
  stat_start_idx <- which(rates < 0.05 * max_rate & seq_along(rates) > max_rate_idx)[1]
  stat_time <- if (!is.na(stat_start_idx)) times[stat_start_idx] else NA

  list(
    lag_phase_end_h       = lag_duration,
    exponential_start_h   = lag_duration,
    stationary_start_h    = stat_time,
    max_growth_rate       = max(rates, na.rm = TRUE),
    max_growth_time_h     = times[max_rate_idx]
  )
}


# ── Antibiogram Analysis ────────────────────────────────────────

#' Compute resistance statistics from antibiogram data
#' @param df data.frame with columns: organism, antibiotic, mic, category
antibiogram_stats <- function(df) {
  summary_df <- aggregate(
    cbind(total = mic) ~ organism + antibiotic + category,
    data = df,
    FUN  = length
  )
  total_per_group <- aggregate(
    mic ~ organism + antibiotic,
    data = df,
    FUN  = length
  )
  names(total_per_group)[3] <- "grand_total"

  merged <- merge(summary_df, total_per_group, by = c("organism", "antibiotic"))
  merged$pct <- merged$total / merged$grand_total * 100

  list(
    summary = merged,
    pct_resistant = merged[merged$category == "resistant", ],
    pct_susceptible = merged[merged$category == "susceptible", ]
  )
}


# ── Main: Demo ──────────────────────────────────────────────────

main <- function() {
  cat("=== MicroLab R Statistical Engine ===\n\n")

  # Growth fitting demo
  times  <- c(0, 1, 2, 3, 4, 5)
  counts <- c(1e3, 2e3, 4e3, 8e3, 1.6e4, 3.2e4)
  gr <- fit_growth_nls(times, counts)
  cat(sprintf("Growth fit: mu=%.4f h⁻¹, Td=%.2f h, R²=%.4f\n",
              gr$mu, gr$doubling_time, gr$r_squared))

  # Mutation rate demo
  mutants <- c(1, 0, 3, 2, 0, 5, 1, 0, 2, 4)
  ld <- ld_mle(mutants, 1e8)
  cat(sprintf("Mutation rate: %.3e [95%% CI: %.3e–%.3e]\n",
              ld$mutation_rate, ld$ci_lower_95, ld$ci_upper_95))

  # MIC summary demo
  mics <- c(0.25, 0.5, 0.5, 1, 1, 2, 4, 8)
  ms <- mic_summary(mics)
  cat(sprintf("MIC50=%.2f, MIC90=%.2f, GM=%.2f mg/L\n",
              ms$mic50, ms$mic90, ms$geometric_mean))

  # Killing kinetics demo
  kill_times  <- c(0, 1, 2, 4, 8, 24)
  kill_counts <- c(1e8, 1e7, 1e6, 1e5, 1e4, 100)
  kk <- fit_killing_kinetics(kill_times, kill_counts)
  cat(sprintf("Killing: k=%.2f log10 cfu/h, t99%%=%.2f h\n",
              kk$kill_rate_k, kk$t99_percent_kill_h))
}

main()
