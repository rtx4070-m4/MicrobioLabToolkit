/**
 * MicroLab Calculator Suite — Android (Kotlin)
 * Mobile microbiology calculator
 * Place in: app/src/main/java/com/microlab/calculator/
 */

package com.microlab.calculator

import kotlin.math.*

// ── Scientific Calculations ──────────────────────────────────────

object MicroCalc {

    /**
     * Growth rate: μ = (ln N₂ − ln N₁) / (t₂ − t₁)
     */
    fun growthRate(n1: Double, n2: Double, t1: Double, t2: Double): Double {
        require(n1 > 0 && n2 > 0) { "Cell counts must be positive." }
        require(t2 > t1)          { "t2 must be greater than t1." }
        return (ln(n2) - ln(n1)) / (t2 - t1)
    }

    /**
     * Doubling time: Td = ln(2) / μ
     */
    fun doublingTime(mu: Double): Double {
        require(mu > 0) { "Growth rate must be positive." }
        return ln(2.0) / mu
    }

    /**
     * CFU/mL = colonies × dilution / volume
     */
    fun cfuPerMl(colonies: Double, dilutionFactor: Double, volumeMl: Double): Double {
        require(dilutionFactor > 0) { "Dilution factor must be > 0." }
        require(volumeMl > 0)       { "Volume must be > 0." }
        return colonies * dilutionFactor / volumeMl
    }

    /**
     * PCR efficiency: E = (10^(−1/slope) − 1) × 100
     */
    fun pcrEfficiency(slope: Double): Double {
        require(slope < 0) { "Slope must be negative." }
        return (10.0.pow(-1.0 / slope) - 1.0) * 100.0
    }

    /**
     * Mutation rate: μ = r / (N × ln(N/N₀))
     */
    fun mutationRate(mutants: Double, finalPop: Double, initialPop: Double): Double {
        require(finalPop > initialPop) { "Final population must exceed initial." }
        val denom = finalPop * ln(finalPop / initialPop)
        require(denom != 0.0) { "Denominator is zero." }
        return mutants / denom
    }

    /**
     * Biofilm Growth Index: BGI = (OD_b − OD_blank) / OD_p
     */
    fun biofilmIndex(odBiofilm: Double, odBlank: Double, odPlanktonic: Double): Double {
        require(odPlanktonic > 0) { "Planktonic OD must be > 0." }
        return (odBiofilm - odBlank) / odPlanktonic
    }

    /**
     * OD600 to cells/mL
     */
    fun od600ToCells(od: Double, factor: Double, dilution: Double = 1.0): Double =
        od * factor * dilution

    /**
     * Contamination probability: P = 1 − e^(−λ)
     */
    fun contaminationProbability(
        particles: Double,
        exposureMin: Double,
        viableFraction: Double,
        sampleVolMl: Double
    ): Double {
        require(sampleVolMl > 0) { "Sample volume must be > 0." }
        val lambda = particles * viableFraction * 1e-3 * exposureMin / sampleVolMl
        return (1.0 - exp(-lambda)) * 100.0
    }

    /** Generate exponential growth curve */
    fun growthCurve(n0: Double, mu: Double, tEnd: Double, steps: Int = 50): List<Pair<Double, Double>> {
        return (0..steps).map { i ->
            val t = tEnd * i / steps
            Pair(t, n0 * exp(mu * t))
        }
    }

    /** Serial dilution V1 = C2 × V2 / C1 */
    fun serialDilutionV1(c1: Double, c2: Double, v2: Double): Double = c2 * v2 / c1

    /** Classify biofilm index */
    fun biofilmClassification(bgi: Double): String = when {
        bgi <= 0.1 -> "Non-biofilm producer"
        bgi <= 0.5 -> "Weak biofilm producer"
        bgi <= 1.0 -> "Moderate biofilm producer"
        else       -> "Strong biofilm producer"
    }

    /** Risk level string */
    fun riskLevel(pct: Double): String = when {
        pct < 1  -> "Very Low"
        pct < 5  -> "Low"
        pct < 20 -> "Moderate"
        pct < 50 -> "High"
        else     -> "Very High"
    }

    /** Format scientific notation */
    fun formatSci(value: Double): String =
        if (value == 0.0) "0"
        else if (abs(value) >= 1e5 || abs(value) < 0.001) "%.3e".format(value)
        else "%.4g".format(value)
}

// ── Data classes ──────────────────────────────────────────────────

data class GrowthResult(
    val mu: Double,
    val doublingTimeH: Double,
    val generationTimeMin: Double
)

data class CfuResult(
    val cfuPerMl: Double,
    val logCfu: Double,
    val isCountable: Boolean,
    val countNote: String
)

data class DilutionStep(
    val step: Int,
    val dilutionFactor: Double,
    val concentration: Double,
    val volSampleMl: Double,
    val volDiluentMl: Double
)

// MIC breakpoints (EUCAST-simplified)
enum class MicCategory { SUSCEPTIBLE, INTERMEDIATE, RESISTANT, NO_BREAKPOINT }

data class MicBreakpoint(val sBreak: Double?, val rBreak: Double?)

object MicBreakpoints {
    private val data = mapOf(
        "e_coli/ampicillin"     to MicBreakpoint(8.0, 8.0),
        "e_coli/ciprofloxacin"  to MicBreakpoint(0.25, 0.5),
        "e_coli/gentamicin"     to MicBreakpoint(2.0, 4.0),
        "e_coli/meropenem"      to MicBreakpoint(2.0, 8.0),
        "s_aureus/ampicillin"   to MicBreakpoint(0.25, 1.0),
        "s_aureus/ciprofloxacin" to MicBreakpoint(1.0, 2.0),
        "s_aureus/vancomycin"   to MicBreakpoint(2.0, 2.0),
        "p_aeruginosa/ciprofloxacin" to MicBreakpoint(0.5, 1.0),
        "p_aeruginosa/meropenem" to MicBreakpoint(2.0, 8.0),
    )

    fun interpret(organism: String, antibiotic: String, mic: Double): MicCategory {
        val bp = data["$organism/$antibiotic"] ?: return MicCategory.NO_BREAKPOINT
        val s  = bp.sBreak ?: return MicCategory.NO_BREAKPOINT
        val r  = bp.rBreak ?: return MicCategory.NO_BREAKPOINT
        return when {
            mic <= s -> MicCategory.SUSCEPTIBLE
            mic <= r -> MicCategory.INTERMEDIATE
            else     -> MicCategory.RESISTANT
        }
    }
}

// ── ViewModel (simplified for demo) ──────────────────────────────

class CalculatorViewModel {
    var lastGrowthResult: GrowthResult? = null
    var lastCfuResult: CfuResult? = null

    fun calculateGrowth(n1: Double, n2: Double, t1: Double, t2: Double): Result<GrowthResult> =
        runCatching {
            val mu = MicroCalc.growthRate(n1, n2, t1, t2)
            val td = MicroCalc.doublingTime(mu)
            GrowthResult(mu, td, td * 60).also { lastGrowthResult = it }
        }

    fun calculateCFU(colonies: Double, dilution: Double, volume: Double): Result<CfuResult> =
        runCatching {
            val cfu = MicroCalc.cfuPerMl(colonies, dilution, volume)
            val countable = colonies in 30.0..300.0
            CfuResult(
                cfuPerMl = cfu,
                logCfu = if (cfu > 0) log10(cfu) else 0.0,
                isCountable = countable,
                countNote = if (countable) "Countable (30–300)" else if (colonies < 30) "TFTC" else "TNTC"
            ).also { lastCfuResult = it }
        }
}

// ── Main (JVM demo, not Android Activity) ────────────────────────

fun main() {
    println("=== MicroLab Android/Kotlin Calculator ===\n")

    // Growth rate
    val mu = MicroCalc.growthRate(1000.0, 8000.0, 0.0, 3.0)
    val td = MicroCalc.doublingTime(mu)
    println("Growth rate: μ=${MicroCalc.formatSci(mu)} h⁻¹, Td=${td.format(2)} h")

    // CFU
    val cfu = MicroCalc.cfuPerMl(156.0, 10000.0, 0.1)
    println("CFU/mL: ${MicroCalc.formatSci(cfu)}")

    // PCR
    val eff = MicroCalc.pcrEfficiency(-3.322)
    println("PCR efficiency: ${"%.1f".format(eff)}%")

    // MIC
    val cat = MicBreakpoints.interpret("e_coli", "ciprofloxacin", 0.125)
    println("MIC category: $cat")

    // Biofilm
    val bgi = MicroCalc.biofilmIndex(0.85, 0.05, 0.6)
    println("BGI: ${bgi.format(3)} → ${MicroCalc.biofilmClassification(bgi)}")

    // Contamination
    val ct = MicroCalc.contaminationProbability(3520.0, 30.0, 0.01, 10.0)
    println("Contamination: ${"%.2f".format(ct)}% (${MicroCalc.riskLevel(ct)})")
}

// Extension
fun Double.format(digits: Int) = "%.${digits}f".format(this)
