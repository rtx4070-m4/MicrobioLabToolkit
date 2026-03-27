/**
 * MicroLab Calculator Suite — Java Enterprise Services
 * Spring Boot REST service for enterprise integration
 * Compile: mvn package | java -jar target/microlab-services.jar
 */
package com.microlab.services;

import java.util.*;
import java.util.logging.Logger;

// ── Scientific Calculator ─────────────────────────────────────────

public class MicrobiologyService {

    private static final Logger LOG = Logger.getLogger(MicrobiologyService.class.getName());
    private static final double LN2 = Math.log(2.0);
    private static final double SETTLING_RATE = 1e-3;

    // ── Growth Analysis ───────────────────────────────────────────

    public record GrowthRateResult(double mu, double doublingTimeH, double generationTimeMin) {}

    public GrowthRateResult calculateGrowthRate(double n1, double n2, double t1, double t2) {
        if (n1 <= 0 || n2 <= 0) throw new IllegalArgumentException("Cell counts must be positive.");
        if (t2 <= t1)            throw new IllegalArgumentException("t2 must be greater than t1.");

        double mu = (Math.log(n2) - Math.log(n1)) / (t2 - t1);
        double td = LN2 / mu;
        return new GrowthRateResult(mu, td, td * 60);
    }

    // ── CFU Calculation ───────────────────────────────────────────

    public record CfuResult(double cfuPerMl, double logCfu, boolean isCountable, String countNote) {}

    public CfuResult calculateCFU(double colonies, double dilutionFactor, double volumeMl) {
        if (dilutionFactor <= 0) throw new IllegalArgumentException("Dilution factor must be > 0.");
        if (volumeMl <= 0)       throw new IllegalArgumentException("Volume must be > 0.");

        double cfu    = colonies * dilutionFactor / volumeMl;
        double logCfu = cfu > 0 ? Math.log10(cfu) : 0.0;
        boolean countable = colonies >= 30 && colonies <= 300;
        String note = countable ? "Countable (30-300)"
                    : colonies < 30 ? "TFTC" : "TNTC";

        return new CfuResult(cfu, logCfu, countable, note);
    }

    // ── Serial Dilution ───────────────────────────────────────────

    public record DilutionStep(int step, double dilutionFactor, double concentration,
                                double volSampleMl, double volDiluentMl) {}

    public List<DilutionStep> serialDilution(double stockConc, double targetConc,
                                              double totalVolMl, int steps) {
        if (targetConc > stockConc) throw new IllegalArgumentException("Target must be <= stock.");
        if (steps < 1)              throw new IllegalArgumentException("Steps must be >= 1.");

        double totalDil   = stockConc / targetConc;
        double stepFactor = Math.pow(totalDil, 1.0 / steps);
        double current    = stockConc;
        List<DilutionStep> result = new ArrayList<>();

        for (int i = 1; i <= steps; i++) {
            double next = current / stepFactor;
            result.add(new DilutionStep(i, Math.pow(stepFactor, i), next,
                                         totalVolMl, totalVolMl * (stepFactor - 1)));
            current = next;
        }
        return result;
    }

    // ── OD600 Conversion ──────────────────────────────────────────

    private static final Map<String, Double> OD600_FACTORS = Map.of(
        "e_coli",       8e8,
        "s_cerevisiae", 3e7,
        "b_subtilis",   1e9
    );

    public double od600ToCells(double od, String organism, double dilution) {
        double factor = OD600_FACTORS.getOrDefault(organism, 8e8);
        return od * factor * dilution;
    }

    // ── PCR Efficiency ────────────────────────────────────────────

    public record PcrResult(double efficiencyPct, boolean isAcceptable, String qualityRating) {}

    public PcrResult pcrEfficiency(double slope, double r2) {
        if (slope >= 0) throw new IllegalArgumentException("Slope must be negative.");
        double eff = (Math.pow(10.0, -1.0 / slope) - 1.0) * 100.0;
        boolean acceptable = eff >= 90 && eff <= 110;
        String quality = r2 >= 0.99 ? "excellent" : r2 >= 0.98 ? "good" : "poor";
        return new PcrResult(eff, acceptable, quality);
    }

    // ── Mutation Rate ─────────────────────────────────────────────

    public record MutationResult(double mutationRate, double generations, double expectedMutants) {}

    public MutationResult mutationRateLD(double mutants, double finalPop, double initialPop) {
        if (finalPop <= initialPop) throw new IllegalArgumentException("Final pop must exceed initial.");
        double denom = finalPop * Math.log(finalPop / initialPop);
        if (denom == 0) throw new ArithmeticException("Denominator is zero.");
        double rate = mutants / denom;
        double gens = Math.log(finalPop / initialPop) / Math.log(2);
        return new MutationResult(rate, gens, rate * denom);
    }

    // ── Biofilm ───────────────────────────────────────────────────

    public record BiofilmResult(double bgi, String classification) {}

    public BiofilmResult biofilmIndex(double odBiofilm, double odBlank, double odPlanktonic) {
        if (odPlanktonic <= 0) throw new IllegalArgumentException("Planktonic OD must be > 0.");
        double bgi = (odBiofilm - odBlank) / odPlanktonic;
        String cls = bgi <= 0.1 ? "non_producer"
                   : bgi <= 0.5 ? "weak"
                   : bgi <= 1.0 ? "moderate" : "strong";
        return new BiofilmResult(bgi, cls);
    }

    // ── Contamination ─────────────────────────────────────────────

    public record ContaminationResult(double probabilityPct, double lambda, String riskLevel) {}

    public ContaminationResult contaminationProbability(double particles, double exposureMin,
                                                          double viableFraction, double sampleVolMl) {
        if (sampleVolMl <= 0) throw new IllegalArgumentException("Sample volume must be > 0.");
        double lambda = particles * viableFraction * SETTLING_RATE * exposureMin / sampleVolMl;
        double prob   = (1.0 - Math.exp(-lambda)) * 100.0;
        String risk   = prob < 1 ? "very_low" : prob < 5 ? "low" : prob < 20 ? "moderate"
                      : prob < 50 ? "high" : "very_high";
        return new ContaminationResult(prob, lambda, risk);
    }

    // ── Statistics ────────────────────────────────────────────────

    public double mean(double[] data) {
        double sum = 0;
        for (double v : data) sum += v;
        return sum / data.length;
    }

    public double stdDev(double[] data) {
        double m = mean(data), var = 0;
        for (double v : data) var += (v - m) * (v - m);
        return Math.sqrt(var / data.length);
    }

    public double geometricMean(double[] data) {
        double logSum = 0;
        for (double v : data) {
            if (v <= 0) throw new IllegalArgumentException("Geometric mean requires positive values.");
            logSum += Math.log(v);
        }
        return Math.exp(logSum / data.length);
    }

    // ── Main demo ─────────────────────────────────────────────────

    public static void main(String[] args) {
        System.out.println("=== MicroLab Java Enterprise Services ===\n");
        MicrobiologyService svc = new MicrobiologyService();

        var gr = svc.calculateGrowthRate(1000, 8000, 0, 3);
        System.out.printf("Growth rate: μ=%.4f h⁻¹, Td=%.2f h%n", gr.mu(), gr.doublingTimeH());

        var cfu = svc.calculateCFU(156, 10000, 0.1);
        System.out.printf("CFU/mL: %.3e (%s)%n", cfu.cfuPerMl(), cfu.countNote());

        var pcr = svc.pcrEfficiency(-3.322, 0.999);
        System.out.printf("PCR efficiency: %.1f%% (%s)%n", pcr.efficiencyPct(), pcr.qualityRating());

        var bf = svc.biofilmIndex(0.85, 0.05, 0.6);
        System.out.printf("BGI: %.3f → %s%n", bf.bgi(), bf.classification());

        var mut = svc.mutationRateLD(5, 1e8, 100);
        System.out.printf("Mutation rate: %.4e per cell/division%n", mut.mutationRate());

        var ct = svc.contaminationProbability(3520, 30, 0.01, 10);
        System.out.printf("Contamination: %.2f%% (%s)%n", ct.probabilityPct(), ct.riskLevel());

        // Serial dilution
        System.out.println("\nSerial dilution plan:");
        svc.serialDilution(1e6, 1e2, 1.0, 4).forEach(step ->
            System.out.printf("  Step %d: %.2e CFU/mL%n", step.step(), step.concentration()));
    }
}
