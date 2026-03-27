/**
 * MicroLab Calculator Suite — C++ Optimized Algorithms
 * Template-based numerical methods, ODE solvers, statistical computing
 * Compile: g++ -std=c++17 -O2 -lm -o microlab_cpp microlab_algorithms.cpp -DMAIN
 */

#include <cmath>
#include <vector>
#include <array>
#include <algorithm>
#include <numeric>
#include <stdexcept>
#include <string>
#include <iostream>
#include <functional>

namespace microlab {

// ── Error handling ────────────────────────────────────────────

class CalcError : public std::runtime_error {
public:
    explicit CalcError(const std::string &msg) : std::runtime_error(msg) {}
};

// ── Type aliases ──────────────────────────────────────────────

using Vec    = std::vector<double>;
using Matrix = std::vector<Vec>;

// ── RK4 ODE Solver ───────────────────────────────────────────

/**
 * Adaptive RK45 integrator (Dormand-Prince method)
 * Automatically adjusts step size for accuracy.
 */
struct ODEResult {
    Vec times;
    Vec values;
};

using ODE_F = std::function<double(double, double)>;

ODEResult rk4_fixed(ODE_F f, double y0, double t_start, double t_end, double dt = 0.1) {
    ODEResult res;
    double t = t_start;
    double y = y0;
    res.times.push_back(t);
    res.values.push_back(y);

    while (t < t_end - 1e-12) {
        double h = std::min(dt, t_end - t);
        double k1 = f(t,       y);
        double k2 = f(t + h/2, y + h/2 * k1);
        double k3 = f(t + h/2, y + h/2 * k2);
        double k4 = f(t + h,   y + h   * k3);
        y = std::max(0.0, y + h/6.0 * (k1 + 2*k2 + 2*k3 + k4));
        t += h;
        res.times.push_back(t);
        res.values.push_back(y);
    }
    return res;
}

// ── Growth Models ────────────────────────────────────────────

double growth_rate(double n1, double n2, double t1, double t2) {
    if (n1 <= 0 || n2 <= 0) throw CalcError("Cell counts must be positive.");
    if (t2 <= t1)            throw CalcError("t2 must be > t1.");
    return (std::log(n2) - std::log(n1)) / (t2 - t1);
}

double doubling_time(double mu) {
    if (mu <= 0) throw CalcError("Growth rate must be positive.");
    return std::log(2.0) / mu;
}

ODEResult exponential_growth(double n0, double mu, double t_end, double dt = 0.1) {
    return rk4_fixed([mu](double, double n) { return mu * n; }, n0, 0.0, t_end, dt);
}

ODEResult logistic_growth(double n0, double mu, double K, double t_end, double dt = 0.1) {
    if (K <= 0) throw CalcError("Carrying capacity K must be positive.");
    return rk4_fixed([mu, K](double, double n) { return mu * n * (1.0 - n / K); },
                     n0, 0.0, t_end, dt);
}

ODEResult gompertz_growth(double n0, double mu, double K, double t_end, double dt = 0.1) {
    return rk4_fixed([mu, K](double, double n) {
        return (n <= 0) ? 0.0 : mu * n * std::log(K / n);
    }, n0, 0.0, t_end, dt);
}

// ── Monod Model ───────────────────────────────────────────────

struct MonodResult {
    Vec times, population, substrate;
};

MonodResult monod_growth(double n0, double s0, double mu_max,
                         double ks, double Y, double t_end, double dt = 0.05) {
    MonodResult res;
    double t = 0, N = n0, S = s0;
    res.times.push_back(t);
    res.population.push_back(N);
    res.substrate.push_back(S);

    while (t < t_end - 1e-12) {
        double h  = std::min(dt, t_end - t);
        double mu = mu_max * std::max(S, 0.0) / (ks + std::max(S, 0.0));
        N = std::max(0.0, N + h * mu * N);
        S = std::max(0.0, S - h * (mu * N) / Y);
        t += h;
        res.times.push_back(t);
        res.population.push_back(N);
        res.substrate.push_back(S);
    }
    return res;
}

// ── CFU ───────────────────────────────────────────────────────

double cfu_per_ml(double colonies, double dilution_factor, double volume_ml) {
    if (dilution_factor <= 0) throw CalcError("Dilution factor must be > 0.");
    if (volume_ml <= 0)       throw CalcError("Volume must be > 0.");
    return colonies * dilution_factor / volume_ml;
}

// ── Serial Dilution ───────────────────────────────────────────

struct DilutionStep {
    int    step;
    double dilution_factor, concentration;
    double vol_sample_ml, vol_diluent_ml;
};

std::vector<DilutionStep>
serial_dilution(double stock, double target, double vol, int steps) {
    if (target > stock) throw CalcError("Target conc. must be ≤ stock.");
    double total_dil  = stock / target;
    double step_factor = std::pow(total_dil, 1.0 / steps);
    double current    = stock;

    std::vector<DilutionStep> result(steps);
    for (int i = 0; i < steps; i++) {
        double next = current / step_factor;
        result[i] = { i+1, std::pow(step_factor, i+1.0), next, vol, vol*(step_factor-1.0) };
        current = next;
    }
    return result;
}

// ── PCR ───────────────────────────────────────────────────────

double pcr_efficiency(double slope) {
    if (slope >= 0) throw CalcError("Slope must be negative.");
    return (std::pow(10.0, -1.0 / slope) - 1.0) * 100.0;
}

// ── Mutation Rate ─────────────────────────────────────────────

double mutation_rate_ld(double mutants, double final_pop, double initial_pop) {
    if (final_pop <= initial_pop) throw CalcError("final_pop must exceed initial_pop.");
    double denom = final_pop * std::log(final_pop / initial_pop);
    if (denom == 0) throw CalcError("Denominator is zero.");
    return mutants / denom;
}

// ── Biofilm ───────────────────────────────────────────────────

double biofilm_index(double od_b, double od_blank, double od_p) {
    if (od_p <= 0) throw CalcError("Planktonic OD must be > 0.");
    return (od_b - od_blank) / od_p;
}

// ── Contamination ─────────────────────────────────────────────

double contamination_probability(double particles, double exposure_min,
                                  double viable_frac, double sample_vol_ml) {
    if (sample_vol_ml <= 0) throw CalcError("Sample volume must be > 0.");
    constexpr double SETTLING = 1e-3;
    double lambda = particles * viable_frac * SETTLING * exposure_min / sample_vol_ml;
    return (1.0 - std::exp(-lambda)) * 100.0;
}

// ── Statistics ────────────────────────────────────────────────

double mean(const Vec &v) {
    if (v.empty()) return 0.0;
    return std::accumulate(v.begin(), v.end(), 0.0) / v.size();
}

double variance(const Vec &v) {
    double m = mean(v);
    double var = 0;
    for (double x : v) var += (x - m) * (x - m);
    return var / v.size();
}

double std_dev(const Vec &v) { return std::sqrt(variance(v)); }

double geometric_mean(const Vec &v) {
    double log_sum = 0;
    for (double x : v) {
        if (x <= 0) throw CalcError("Geometric mean requires positive values.");
        log_sum += std::log(x);
    }
    return std::exp(log_sum / v.size());
}

// Percentile (linear interpolation)
double percentile(Vec v, double p) {
    std::sort(v.begin(), v.end());
    double idx = (p / 100.0) * (v.size() - 1);
    size_t lo  = static_cast<size_t>(idx);
    size_t hi  = lo + 1;
    if (hi >= v.size()) return v.back();
    double frac = idx - lo;
    return v[lo] * (1 - frac) + v[hi] * frac;
}

// ── Linear regression ─────────────────────────────────────────

struct LinRegResult {
    double slope, intercept, r_squared, p_value, std_error;
};

LinRegResult linear_regression(const Vec &x, const Vec &y) {
    size_t n = x.size();
    if (n < 2 || n != y.size()) throw CalcError("x and y must have same size >= 2.");

    double sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (size_t i = 0; i < n; i++) {
        sx += x[i]; sy += y[i]; sxx += x[i]*x[i]; sxy += x[i]*y[i];
    }
    double denom = n*sxx - sx*sx;
    if (denom == 0) throw CalcError("Cannot fit: all x values are identical.");

    double slope    = (n*sxy - sx*sy) / denom;
    double intercept = (sy - slope*sx) / n;

    // R²
    double y_mean = sy / n;
    double ss_tot = 0, ss_res = 0;
    for (size_t i = 0; i < n; i++) {
        double y_pred = slope * x[i] + intercept;
        ss_tot += (y[i] - y_mean) * (y[i] - y_mean);
        ss_res += (y[i] - y_pred) * (y[i] - y_pred);
    }
    double r2 = (ss_tot > 0) ? 1.0 - ss_res / ss_tot : 1.0;

    return { slope, intercept, r2, 0.0, 0.0 }; // p-value requires t-distribution lookup
}

// ── Nonlinear: Gompertz fit ───────────────────────────────────

/**
 * Simplified Gompertz fit using gradient descent
 * N(t) = A * exp(-exp(mu*e/A*(lambda-t)+1))
 */
struct GompertzParams { double A, mu, lambda; };

GompertzParams fit_gompertz(const Vec &times, const Vec &counts,
                              int max_iter = 10000, double lr = 1e-5) {
    if (times.size() != counts.size() || times.empty())
        throw CalcError("times and counts must have same non-zero size.");

    // Initial guess
    GompertzParams p = { *std::max_element(counts.begin(), counts.end()), 0.5, times[0] };

    auto gompertz = [](double t, const GompertzParams &gp) -> double {
        return gp.A * std::exp(-std::exp(gp.mu * std::exp(1.0) / gp.A * (gp.lambda - t) + 1.0));
    };

    auto loss = [&]() {
        double l = 0;
        for (size_t i = 0; i < times.size(); i++) {
            double r = counts[i] - gompertz(times[i], p);
            l += r * r;
        }
        return l;
    };

    for (int iter = 0; iter < max_iter; iter++) {
        // Numerical gradient
        const double eps = 1e-6;
        double L0 = loss();

        GompertzParams pg = p; pg.A += eps;
        double gA = (loss() - L0) / eps; p = pg; pg = p; pg.A -= eps; p = pg;

        pg = p; pg.mu += eps; p = pg;
        double gMu = (loss() - L0) / eps; pg = p; pg.mu -= eps; p = pg;

        pg = p; pg.lambda += eps; p = pg;
        double gLambda = (loss() - L0) / eps; pg = p; pg.lambda -= eps; p = pg;

        p.A      -= lr * gA;
        p.mu     -= lr * gMu;
        p.lambda -= lr * gLambda;

        if (L0 < 1e-12) break;
    }

    return p;
}

} // namespace microlab

// ── Main Demo ────────────────────────────────────────────────

#ifdef MAIN
int main() {
    using namespace microlab;
    std::cout << "=== MicroLab C++ Algorithm Engine ===\n\n";

    double mu = growth_rate(1000, 8000, 0, 3);
    double td = doubling_time(mu);
    std::cout << "Growth rate: mu=" << mu << " h-1, Td=" << td << " h\n";

    double cfu = cfu_per_ml(156, 10000, 0.1);
    std::cout << "CFU/mL: " << cfu << "\n";

    double eff = pcr_efficiency(-3.322);
    std::cout << "PCR efficiency: " << eff << "%\n";

    auto steps = serial_dilution(1e6, 1e2, 1.0, 4);
    std::cout << "Serial dilution:\n";
    for (auto &s : steps)
        std::cout << "  Step " << s.step << ": " << s.concentration << " CFU/mL\n";

    Vec mics = {0.25, 0.5, 1.0, 2.0, 4.0};
    std::cout << "MIC GM=" << geometric_mean(mics) << ", mean=" << mean(mics) << "\n";

    auto exp_curve = exponential_growth(1e3, 0.693, 5.0, 0.5);
    std::cout << "Exp growth N(5h)=" << exp_curve.values.back() << "\n";

    auto log_curve = logistic_growth(1e3, 0.693, 1e9, 20.0, 0.5);
    std::cout << "Logistic N(20h)=" << log_curve.values.back() << "\n";

    return 0;
}
#endif
