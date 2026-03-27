"""
MicroLab Calculator Suite — Julia Growth Simulations
High-performance bacterial population dynamics
Run: julia growth_simulation.jl
"""

using Statistics
using LinearAlgebra

# ── ODE solver (RK4) ────────────────────────────────────────────

"""
4th-order Runge-Kutta integrator for scalar ODE dy/dt = f(t, y)
Returns (times, values) arrays.
"""
function rk4(f, y0::Float64, t_span::Tuple{Float64,Float64}, dt::Float64)
    t_start, t_end = t_span
    t = collect(t_start:dt:t_end)
    n = length(t)
    y = Vector{Float64}(undef, n)
    y[1] = y0

    for i in 1:n-1
        k1 = f(t[i],        y[i])
        k2 = f(t[i] + dt/2, y[i] + dt/2 * k1)
        k3 = f(t[i] + dt/2, y[i] + dt/2 * k2)
        k4 = f(t[i] + dt,   y[i] + dt   * k3)
        y[i+1] = y[i] + dt/6 * (k1 + 2k2 + 2k3 + k4)
        y[i+1] = max(0.0, y[i+1])  # population cannot be negative
    end

    return t, y
end


# ── Growth Models ────────────────────────────────────────────────

"""
Exponential growth: dN/dt = μN
"""
function exponential_growth(n0::Float64, mu::Float64, t_end::Float64; dt=0.1)
    f(t, n) = mu * n
    return rk4(f, n0, (0.0, t_end), dt)
end


"""
Logistic growth: dN/dt = μN(1 - N/K)
Carrying capacity K limits population.
"""
function logistic_growth(n0::Float64, mu::Float64, K::Float64, t_end::Float64; dt=0.1)
    f(t, n) = mu * n * (1.0 - n / K)
    return rk4(f, n0, (0.0, t_end), dt)
end


"""
Gompertz growth: dN/dt = μN * ln(K/N)
More realistic for microbial populations.
"""
function gompertz_growth(n0::Float64, mu::Float64, K::Float64, t_end::Float64; dt=0.1)
    f(t, n) = n <= 0 ? 0.0 : mu * n * log(K / n)
    return rk4(f, n0, (0.0, t_end), dt)
end


"""
Monod growth: μ = μmax * S / (Ks + S)
dN/dt = μ(S) * N
dS/dt = -μ(S) * N / Y   (Y = yield coefficient)
"""
struct MonodResult
    times::Vector{Float64}
    population::Vector{Float64}
    substrate::Vector{Float64}
end

function monod_growth(n0::Float64, s0::Float64, mu_max::Float64, ks::Float64,
                      Y::Float64, t_end::Float64; dt=0.05)
    t_start = 0.0
    t = collect(t_start:dt:t_end)
    n_steps = length(t)

    N = Vector{Float64}(undef, n_steps)
    S = Vector{Float64}(undef, n_steps)
    N[1] = n0
    S[1] = s0

    for i in 1:n_steps-1
        mu_i = mu_max * max(S[i], 0.0) / (ks + max(S[i], 0.0))
        dN   = mu_i * N[i]
        dS   = -dN / Y
        N[i+1] = max(0.0, N[i] + dt * dN)
        S[i+1] = max(0.0, S[i] + dt * dS)
    end

    return MonodResult(t, N, S)
end


# ── Stochastic simulation (Gillespie) ────────────────────────────

"""
Stochastic birth-death process (Gillespie algorithm)
Events: birth (rate μ*N), death (rate δ*N)
Returns (times, population) for one trajectory.
"""
function gillespie_birth_death(n0::Int, mu::Float64, delta::Float64,
                                t_end::Float64; max_events=100_000)
    t = 0.0
    N = n0
    times = Float64[t]
    pops  = Int[N]

    for _ in 1:max_events
        if N == 0 break end
        rate_birth = mu * N
        rate_death = delta * N
        rate_total = rate_birth + rate_death

        # Time to next event (exponential)
        dt = -log(rand()) / rate_total
        t += dt
        if t > t_end break end

        # Which event?
        if rand() < rate_birth / rate_total
            N += 1
        else
            N -= 1
        end

        push!(times, t)
        push!(pops,  N)
    end

    # Pad to t_end
    if times[end] < t_end
        push!(times, t_end)
        push!(pops, pops[end])
    end

    return times, pops
end


"""
Run multiple stochastic trajectories and compute statistics.
Returns mean, std, and confidence band arrays at regular time points.
"""
function stochastic_ensemble(n0::Int, mu::Float64, delta::Float64,
                              t_end::Float64, n_reps::Int=50; dt=0.2)
    grid_t = collect(0.0:dt:t_end)
    matrix = Matrix{Float64}(undef, length(grid_t), n_reps)

    for rep in 1:n_reps
        times, pops = gillespie_birth_death(n0, mu, delta, t_end)
        # Interpolate onto regular grid
        for (j, tg) in enumerate(grid_t)
            idx = searchsortedlast(times, tg)
            idx = clamp(idx, 1, length(pops))
            matrix[j, rep] = pops[idx]
        end
    end

    means = vec(mean(matrix, dims=2))
    stds  = vec(std(matrix, dims=2))
    ci_lo = means .- 1.96 .* stds ./ sqrt(n_reps)
    ci_hi = means .+ 1.96 .* stds ./ sqrt(n_reps)

    return grid_t, means, ci_lo, ci_hi
end


# ── Antibiotic Kill Simulation ────────────────────────────────────

"""
Pharmacodynamic kill model:
dN/dt = (mu - E(C)) * N
E(C) = Emax * C^n / (EC50^n + C^n)   [Hill equation]
"""
function pk_kill_simulation(n0::Float64, mu::Float64, emax::Float64,
                             ec50::Float64, hill_n::Float64,
                             conc::Float64, t_end::Float64; dt=0.05)
    e = emax * conc^hill_n / (ec50^hill_n + conc^hill_n)
    net_rate = mu - e
    f(t, n) = net_rate * n
    return rk4(f, n0, (0.0, t_end), dt)
end


# ── Biofilm Growth Model ──────────────────────────────────────────

"""
Simple biofilm accumulation:
dB/dt = mu_b * B * (1 - B/Bmax) - kd * B
where B = biofilm density, kd = detachment rate
"""
function biofilm_simulation(b0::Float64, mu_b::Float64, b_max::Float64,
                             kd::Float64, t_end::Float64; dt=0.1)
    f(t, b) = mu_b * b * (1.0 - b / b_max) - kd * b
    return rk4(f, b0, (0.0, t_end), dt)
end


# ── Utility: doubling time from growth curve ──────────────────────

"""
Estimate doubling time from a population time-series.
Uses log-linear regression on the exponential phase.
"""
function estimate_doubling_time(times::Vector{Float64}, counts::Vector{Float64})
    n = length(times)
    if n < 2 return NaN end

    # Linear regression on log(counts)
    log_c = log.(max.(counts, 1e-10))
    t_mean = mean(times)
    c_mean = mean(log_c)
    slope = sum((times .- t_mean) .* (log_c .- c_mean)) /
            sum((times .- t_mean).^2)

    mu = slope
    td = mu > 0 ? log(2) / mu : Inf
    return td
end


# ── Main: Demo outputs ────────────────────────────────────────────

function main()
    println("=== MicroLab Julia Growth Simulation ===\n")

    # Exponential growth
    t, n = exponential_growth(1e3, 0.693, 5.0)
    println("Exponential growth: N(5h) = $(round(n[end], sigdigits=4))")

    # Logistic growth
    t_l, n_l = logistic_growth(1e3, 0.693, 1e9, 20.0)
    println("Logistic growth:    N(20h) = $(round(n_l[end], sigdigits=4))")

    # Monod growth
    m = monod_growth(1e4, 500.0, 0.8, 20.0, 0.4, 10.0)
    println("Monod growth:       N(10h) = $(round(m.population[end], sigdigits=4))")

    # Stochastic ensemble
    grid_t, means, lo, hi = stochastic_ensemble(100, 0.5, 0.1, 5.0, 20)
    println("Stochastic (t=5):   mean=$(round(means[end], sigdigits=4)), 95%CI=[$(round(lo[end],sigdigits=3)), $(round(hi[end],sigdigits=3))]")

    # PK/PD kill
    t_k, n_k = pk_kill_simulation(1e8, 0.2, 3.0, 2.0, 1.5, 8.0, 24.0)
    println("PK/PD kill (24h):   N = $(n_k[end] > 0 ? round(n_k[end], sigdigits=4) : "eradicated")")

    # Biofilm
    t_b, n_b = biofilm_simulation(0.01, 0.15, 1.0, 0.02, 48.0)
    println("Biofilm (48h):      B = $(round(n_b[end], sigdigits=4)) (max=1.0)")

    println("\nAll simulations complete.")
end

main()
