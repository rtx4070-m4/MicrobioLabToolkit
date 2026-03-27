// MicroLab Calculator Suite — C# Desktop Application
// .NET WPF / Console calculator
// Compile: dotnet build | dotnet run

using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace MicroLabDesktop
{
    // ── Scientific calculation engine ─────────────────────────────

    public static class MicroCalc
    {
        // Growth rate: μ = (ln N₂ − ln N₁) / (t₂ − t₁)
        public static double GrowthRate(double n1, double n2, double t1, double t2)
        {
            if (n1 <= 0 || n2 <= 0) throw new ArgumentException("Cell counts must be positive.");
            if (t2 <= t1)            throw new ArgumentException("t2 must be > t1.");
            return (Math.Log(n2) - Math.Log(n1)) / (t2 - t1);
        }

        // Doubling time: Td = ln(2) / μ
        public static double DoublingTime(double mu)
        {
            if (mu <= 0) throw new ArgumentException("Growth rate must be positive.");
            return Math.Log(2.0) / mu;
        }

        // CFU/mL = colonies × dilution / volume
        public static double CfuPerMl(double colonies, double dilutionFactor, double volumeMl)
        {
            if (dilutionFactor <= 0) throw new ArgumentException("Dilution factor must be > 0.");
            if (volumeMl <= 0)       throw new ArgumentException("Volume must be > 0.");
            return colonies * dilutionFactor / volumeMl;
        }

        // PCR efficiency: E = 10^(−1/slope) − 1
        public static double PcrEfficiency(double slope)
        {
            if (slope >= 0) throw new ArgumentException("Slope must be negative.");
            return (Math.Pow(10.0, -1.0 / slope) - 1.0) * 100.0;
        }

        // Luria-Delbrück mutation rate: μ = r / (N × ln(N/N₀))
        public static double MutationRate(double mutants, double finalPop, double initialPop)
        {
            if (finalPop <= initialPop) throw new ArgumentException("Final pop must exceed initial.");
            double denom = finalPop * Math.Log(finalPop / initialPop);
            if (denom == 0) throw new ArgumentException("Denominator is zero.");
            return mutants / denom;
        }

        // Biofilm Growth Index: BGI = (OD_b − OD_blank) / OD_p
        public static double BiofilmIndex(double odBiofilm, double odBlank, double odPlanktonic)
        {
            if (odPlanktonic <= 0) throw new ArgumentException("Planktonic OD must be > 0.");
            return (odBiofilm - odBlank) / odPlanktonic;
        }

        // Contamination probability (Poisson): P = 1 − e^(−λ)
        public static double ContaminationProbability(double particles, double exposureMin,
            double viableFraction, double sampleVolMl)
        {
            if (sampleVolMl <= 0) throw new ArgumentException("Sample volume must be > 0.");
            const double SETTLING = 1e-3;
            double lambda = particles * viableFraction * SETTLING * exposureMin / sampleVolMl;
            return (1.0 - Math.Exp(-lambda)) * 100.0;
        }

        // OD600 to cell density
        public static double Od600ToCells(double od, double conversionFactor, double dilution = 1.0)
        {
            return od * conversionFactor * dilution;
        }

        // Exponential growth: N(t) = N₀ × e^(μt)
        public static double ExponentialCount(double n0, double mu, double t)
            => n0 * Math.Exp(mu * t);

        // Logistic growth: N(t) = K / (1 + ((K-N0)/N0) × e^(-μt))
        public static double LogisticCount(double n0, double mu, double K, double t)
        {
            if (K <= 0) throw new ArgumentException("K must be positive.");
            return K / (1.0 + ((K - n0) / n0) * Math.Exp(-mu * t));
        }

        // Serial dilution C₁V₁ = C₂V₂ — returns V₁
        public static double SerialDilutionV1(double c1, double c2, double v2)
            => (c2 * v2) / c1;

        public static string BiofilmClassification(double bgi)
            => bgi <= 0.1 ? "Non-producer"
            : bgi <= 0.5  ? "Weak biofilm producer"
            : bgi <= 1.0  ? "Moderate biofilm producer"
            : "Strong biofilm producer";

        public static string RiskLevel(double pct)
            => pct < 1  ? "Very Low"
            : pct < 5   ? "Low"
            : pct < 20  ? "Moderate"
            : pct < 50  ? "High"
            : "Very High";
    }

    // ── Experiment record ─────────────────────────────────────────

    public record ExperimentRecord(
        string Calculator,
        Dictionary<string, double> Inputs,
        Dictionary<string, object> Result,
        string Notes,
        DateTime Timestamp
    );

    // ── Main console application ──────────────────────────────────

    class Program
    {
        static readonly List<ExperimentRecord> _history = new();

        static void Main(string[] args)
        {
            Console.OutputEncoding = Encoding.UTF8;
            Console.WriteLine("╔══════════════════════════════════════╗");
            Console.WriteLine("║    MicroLab Calculator Suite         ║");
            Console.WriteLine("║    v1.0.0  —  C# Desktop App         ║");
            Console.WriteLine("╚══════════════════════════════════════╝");
            Console.WriteLine();

            bool running = true;
            while (running)
            {
                ShowMenu();
                string? choice = Console.ReadLine()?.Trim();
                Console.WriteLine();

                switch (choice)
                {
                    case "1": RunGrowthRate();       break;
                    case "2": RunDoublingTime();     break;
                    case "3": RunCFU();              break;
                    case "4": RunPCR();              break;
                    case "5": RunMutation();         break;
                    case "6": RunBiofilm();          break;
                    case "7": RunContamination();    break;
                    case "8": RunOD600();            break;
                    case "9": ShowHistory();         break;
                    case "0": running = false;       break;
                    default:  Console.WriteLine("Invalid option.\n"); break;
                }
            }
            Console.WriteLine("Goodbye!");
        }

        static void ShowMenu()
        {
            Console.WriteLine("┌─────────────────────────────────────┐");
            Console.WriteLine("│  SELECT CALCULATOR                  │");
            Console.WriteLine("├─────────────────────────────────────┤");
            Console.WriteLine("│  1. Growth Rate (μ)                 │");
            Console.WriteLine("│  2. Doubling Time (Td)              │");
            Console.WriteLine("│  3. CFU/mL                          │");
            Console.WriteLine("│  4. qPCR Efficiency                 │");
            Console.WriteLine("│  5. Mutation Rate (Luria-Delbrück)  │");
            Console.WriteLine("│  6. Biofilm Growth Index            │");
            Console.WriteLine("│  7. Contamination Probability       │");
            Console.WriteLine("│  8. OD600 → Cell Density            │");
            Console.WriteLine("│  9. Experiment History              │");
            Console.WriteLine("│  0. Exit                            │");
            Console.WriteLine("└─────────────────────────────────────┘");
            Console.Write("Choice: ");
        }

        static double ReadDouble(string prompt, string unit = "")
        {
            while (true)
            {
                Console.Write($"  {prompt}" + (unit.Length > 0 ? $" [{unit}]" : "") + ": ");
                string? s = Console.ReadLine();
                if (double.TryParse(s, out double val)) return val;
                Console.WriteLine("  ⚠ Invalid number. Try again.");
            }
        }

        static void PrintResult(string label, double value, string unit, string? extra = null)
        {
            Console.WriteLine();
            Console.WriteLine($"  ┌─ RESULT ──────────────────────────────");
            Console.WriteLine($"  │  {label}: {value:G6} {unit}");
            if (extra != null) Console.WriteLine($"  │  {extra}");
            Console.WriteLine($"  └───────────────────────────────────────");
            Console.WriteLine();
        }

        static void RunGrowthRate()
        {
            Console.WriteLine("── Growth Rate (μ = (ln N₂ − ln N₁) / (t₂ − t₁)) ──");
            try
            {
                double n1 = ReadDouble("N₁ (initial count)", "cells/mL");
                double n2 = ReadDouble("N₂ (final count)",   "cells/mL");
                double t1 = ReadDouble("t₁ (initial time)",  "h");
                double t2 = ReadDouble("t₂ (final time)",    "h");

                double mu = MicroCalc.GrowthRate(n1, n2, t1, t2);
                double td = MicroCalc.DoublingTime(mu);
                PrintResult("Growth Rate μ", mu, "h⁻¹", $"Doubling time: {td:F2} h ({td*60:F0} min)");

                SaveExperiment("growth-rate",
                    new() { ["n1"]=n1, ["n2"]=n2, ["t1"]=t1, ["t2"]=t2 },
                    new() { ["mu"]=mu, ["doublingTime"]=td },
                    $"μ={mu:G4} h⁻¹");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunDoublingTime()
        {
            Console.WriteLine("── Doubling Time (Td = ln(2) / μ) ──");
            try
            {
                double mu = ReadDouble("Growth rate μ", "h⁻¹");
                double td = MicroCalc.DoublingTime(mu);
                PrintResult("Doubling Time", td, "h", $"Generation time: {td*60:F1} min");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunCFU()
        {
            Console.WriteLine("── CFU/mL Calculator ──");
            try
            {
                double colonies = ReadDouble("Colony count", "colonies");
                double dilFactor = ReadDouble("Dilution factor (e.g. 10000 for 10⁻⁴)");
                double volume    = ReadDouble("Volume plated", "mL");

                double cfu = MicroCalc.CfuPerMl(colonies, dilFactor, volume);
                bool countable = colonies >= 30 && colonies <= 300;
                PrintResult("CFU/mL", cfu, "CFU/mL",
                    $"Countable: {(countable ? "Yes" : "No")} | log₁₀: {Math.Log10(cfu):F2}");

                SaveExperiment("cfu",
                    new() { ["colonies"]=colonies, ["dilutionFactor"]=dilFactor, ["volumePlated"]=volume },
                    new() { ["cfuPerMl"]=cfu, ["logCfu"]=Math.Log10(cfu), ["isCountable"]=countable },
                    $"CFU={cfu:G4}");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunPCR()
        {
            Console.WriteLine("── qPCR Efficiency (E = 10^(−1/slope) − 1) ──");
            try
            {
                double slope = ReadDouble("Slope of standard curve (negative)");
                double r2    = ReadDouble("R² value");
                double eff   = MicroCalc.PcrEfficiency(slope);
                bool acceptable = eff >= 90 && eff <= 110;
                string quality = r2 >= 0.99 ? "Excellent" : r2 >= 0.98 ? "Good" : "Poor";
                PrintResult("PCR Efficiency", eff, "%",
                    $"Acceptable: {(acceptable ? "Yes ✓" : "No ✗")} | R²={r2:F4} ({quality})");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunMutation()
        {
            Console.WriteLine("── Mutation Rate (Luria–Delbrück) ──");
            try
            {
                double r   = ReadDouble("Number of mutants (r)");
                double N   = ReadDouble("Final population (N)",   "cells");
                double N0  = ReadDouble("Initial population (N₀)","cells");
                double mu  = MicroCalc.MutationRate(r, N, N0);
                double gens = Math.Log2(N / N0);
                PrintResult("Mutation Rate", mu, "mutations/cell/division",
                    $"Generations: {gens:F1} | Expected mutants: {mu*N*Math.Log(N/N0):F2}");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunBiofilm()
        {
            Console.WriteLine("── Biofilm Growth Index ──");
            try
            {
                double odB  = ReadDouble("OD Biofilm (crystal violet)");
                double odBl = ReadDouble("OD Blank");
                double odP  = ReadDouble("OD Planktonic");
                double bgi  = MicroCalc.BiofilmIndex(odB, odBl, odP);
                string cls  = MicroCalc.BiofilmClassification(bgi);
                PrintResult("BGI", bgi, "(dimensionless)", cls);
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunContamination()
        {
            Console.WriteLine("── Contamination Probability (Poisson) ──");
            try
            {
                double particles = ReadDouble("Air particles", "particles/m³");
                double time      = ReadDouble("Exposure time", "min");
                double viable    = ReadDouble("Viable fraction (0–1)");
                double volume    = ReadDouble("Sample volume", "mL");
                double prob      = MicroCalc.ContaminationProbability(particles, time, viable, volume);
                PrintResult("Contamination Probability", prob, "%", MicroCalc.RiskLevel(prob));
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void RunOD600()
        {
            Console.WriteLine("── OD600 → Cell Density ──");
            Console.WriteLine("  Conversion factors: E. coli=8e8, S. cerevisiae=3e7, B. subtilis=1e9");
            try
            {
                double od     = ReadDouble("OD600 reading");
                double factor = ReadDouble("Conversion factor (cells/mL per OD unit)");
                double dilution = ReadDouble("Dilution factor (1=undiluted)");
                double cells  = MicroCalc.Od600ToCells(od, factor, dilution);
                PrintResult("Cell Density", cells, "cells/mL", $"OD600={od} × factor={factor:G2}");
            }
            catch (Exception e) { Console.WriteLine($"  ⚠ Error: {e.Message}\n"); }
        }

        static void ShowHistory()
        {
            if (_history.Count == 0) { Console.WriteLine("  No experiments saved yet.\n"); return; }
            Console.WriteLine($"  ── Experiment History ({_history.Count} records) ──");
            foreach (var (exp, i) in _history.Select((e, i) => (e, i + 1)))
            {
                Console.WriteLine($"  {i}. [{exp.Timestamp:HH:mm:ss}] {exp.Calculator} — {exp.Notes}");
            }
            Console.WriteLine();
        }

        static void SaveExperiment(string calc, Dictionary<string,double> inputs,
            Dictionary<string,object> result, string notes)
        {
            _history.Add(new ExperimentRecord(calc, inputs, result, notes, DateTime.Now));
            Console.WriteLine("  ✓ Saved to experiment history.\n");
        }
    }
}
