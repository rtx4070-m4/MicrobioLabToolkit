/**
 * MicroLab Calculator Suite — iOS (Swift)
 * Mobile microbiology calculator
 * Xcode project: add this file under Sources/
 */

import Foundation
import SwiftUI

// ── Scientific Engine ─────────────────────────────────────────────

enum MicroCalcError: Error, LocalizedError {
    case invalidInput(String)
    case domainError(String)

    var errorDescription: String? {
        switch self {
        case .invalidInput(let m): return "Invalid input: \(m)"
        case .domainError(let m):  return "Domain error: \(m)"
        }
    }
}

struct MicroCalc {

    // μ = (ln N₂ − ln N₁) / (t₂ − t₁)
    static func growthRate(n1: Double, n2: Double, t1: Double, t2: Double) throws -> Double {
        guard n1 > 0, n2 > 0 else { throw MicroCalcError.domainError("Cell counts must be positive.") }
        guard t2 > t1          else { throw MicroCalcError.domainError("t2 must be > t1.") }
        return (log(n2) - log(n1)) / (t2 - t1)
    }

    // Td = ln(2) / μ
    static func doublingTime(mu: Double) throws -> Double {
        guard mu > 0 else { throw MicroCalcError.domainError("Growth rate must be positive.") }
        return log(2.0) / mu
    }

    // CFU/mL = colonies × dilution / volume
    static func cfuPerMl(colonies: Double, dilutionFactor: Double, volumeMl: Double) throws -> Double {
        guard dilutionFactor > 0 else { throw MicroCalcError.domainError("Dilution factor must be > 0.") }
        guard volumeMl > 0       else { throw MicroCalcError.domainError("Volume must be > 0.") }
        return colonies * dilutionFactor / volumeMl
    }

    // PCR efficiency: E = (10^(−1/slope) − 1) × 100
    static func pcrEfficiency(slope: Double) throws -> Double {
        guard slope < 0 else { throw MicroCalcError.domainError("Slope must be negative.") }
        return (pow(10.0, -1.0 / slope) - 1.0) * 100.0
    }

    // Mutation rate: μ = r / (N × ln(N/N₀))
    static func mutationRate(mutants: Double, finalPop: Double, initialPop: Double) throws -> Double {
        guard finalPop > initialPop else { throw MicroCalcError.domainError("Final pop must exceed initial.") }
        let denom = finalPop * log(finalPop / initialPop)
        guard denom != 0 else { throw MicroCalcError.domainError("Denominator is zero.") }
        return mutants / denom
    }

    // BGI = (OD_b − OD_blank) / OD_p
    static func biofilmIndex(odBiofilm: Double, odBlank: Double, odPlanktonic: Double) throws -> Double {
        guard odPlanktonic > 0 else { throw MicroCalcError.domainError("Planktonic OD must be > 0.") }
        return (odBiofilm - odBlank) / odPlanktonic
    }

    // OD600 → cells/mL
    static func od600ToCells(od: Double, factor: Double, dilution: Double = 1.0) -> Double {
        return od * factor * dilution
    }

    // Contamination: P = 1 − e^(−λ)
    static func contaminationProbability(
        particles: Double, exposureMin: Double,
        viableFraction: Double, sampleVolMl: Double
    ) throws -> Double {
        guard sampleVolMl > 0 else { throw MicroCalcError.domainError("Sample volume must be > 0.") }
        let lambda = particles * viableFraction * 1e-3 * exposureMin / sampleVolMl
        return (1.0 - exp(-lambda)) * 100.0
    }

    static func biofilmClassification(_ bgi: Double) -> String {
        switch bgi {
        case ...0.1: return "Non-biofilm producer"
        case ...0.5: return "Weak biofilm producer"
        case ...1.0: return "Moderate biofilm producer"
        default:     return "Strong biofilm producer"
        }
    }

    static func riskLevel(_ pct: Double) -> String {
        switch pct {
        case ..<1:   return "Very Low"
        case ..<5:   return "Low"
        case ..<20:  return "Moderate"
        case ..<50:  return "High"
        default:     return "Very High"
        }
    }

    static func formatSci(_ value: Double) -> String {
        if value == 0 { return "0" }
        if abs(value) >= 1e5 || abs(value) < 0.001 {
            return String(format: "%.3e", value)
        }
        return String(format: "%.4g", value)
    }
}

// ── MIC Breakpoints ────────────────────────────────────────────────

enum MicCategory: String {
    case susceptible   = "Susceptible"
    case intermediate  = "Intermediate"
    case resistant     = "Resistant"
    case noBreakpoint  = "No Breakpoint"
}

struct MicBreakpoint {
    let sBreak: Double
    let rBreak: Double
}

struct MicBreakpoints {
    private static let data: [String: MicBreakpoint] = [
        "e_coli/ampicillin":          MicBreakpoint(sBreak: 8,    rBreak: 8),
        "e_coli/ciprofloxacin":       MicBreakpoint(sBreak: 0.25, rBreak: 0.5),
        "e_coli/gentamicin":          MicBreakpoint(sBreak: 2,    rBreak: 4),
        "e_coli/meropenem":           MicBreakpoint(sBreak: 2,    rBreak: 8),
        "s_aureus/ampicillin":        MicBreakpoint(sBreak: 0.25, rBreak: 1),
        "s_aureus/ciprofloxacin":     MicBreakpoint(sBreak: 1,    rBreak: 2),
        "s_aureus/vancomycin":        MicBreakpoint(sBreak: 2,    rBreak: 2),
        "p_aeruginosa/ciprofloxacin": MicBreakpoint(sBreak: 0.5,  rBreak: 1),
        "p_aeruginosa/meropenem":     MicBreakpoint(sBreak: 2,    rBreak: 8),
    ]

    static func interpret(organism: String, antibiotic: String, mic: Double) -> MicCategory {
        guard let bp = data["\(organism)/\(antibiotic)"] else { return .noBreakpoint }
        if mic <= bp.sBreak { return .susceptible }
        if mic <= bp.rBreak { return .intermediate }
        return .resistant
    }
}

// ── SwiftUI View (main calculator screen) ─────────────────────────

struct ContentView: View {
    @StateObject var vm = CalculatorViewModel()

    var body: some View {
        NavigationStack {
            List {
                Section("Growth Analysis") {
                    NavigationLink("Growth Rate Calculator",  destination: GrowthRateView(vm: vm))
                    NavigationLink("Doubling Time",           destination: DoublingTimeView())
                }
                Section("Colony Analysis") {
                    NavigationLink("CFU/mL Calculator",       destination: CFUView(vm: vm))
                    NavigationLink("OD600 Converter",         destination: OD600View())
                }
                Section("Molecular") {
                    NavigationLink("PCR Efficiency",          destination: PCRView())
                    NavigationLink("Mutation Rate",           destination: MutationView())
                    NavigationLink("MIC Interpretation",      destination: MICView())
                }
                Section("Advanced") {
                    NavigationLink("Biofilm Index",           destination: BiofilmView())
                    NavigationLink("Contamination Risk",      destination: ContaminationView())
                }
            }
            .navigationTitle("MicroLab Suite")
            .navigationBarTitleDisplayMode(.large)
        }
    }
}

// ── ViewModel ─────────────────────────────────────────────────────

@MainActor
class CalculatorViewModel: ObservableObject {
    @Published var growthResult: String = ""
    @Published var cfuResult:    String = ""
    @Published var errorMessage: String = ""

    func calculateGrowth(n1: String, n2: String, t1: String, t2: String) {
        guard let N1 = Double(n1), let N2 = Double(n2),
              let T1 = Double(t1), let T2 = Double(t2) else {
            errorMessage = "Please enter valid numbers."; return
        }
        do {
            let mu = try MicroCalc.growthRate(n1: N1, n2: N2, t1: T1, t2: T2)
            let td = try MicroCalc.doublingTime(mu: mu)
            growthResult = "μ = \(MicroCalc.formatSci(mu)) h⁻¹\nTd = \(String(format: "%.2f", td)) h"
            errorMessage = ""
        } catch { errorMessage = error.localizedDescription }
    }

    func calculateCFU(colonies: String, dilution: String, volume: String) {
        guard let c = Double(colonies), let d = Double(dilution), let v = Double(volume) else {
            errorMessage = "Please enter valid numbers."; return
        }
        do {
            let cfu = try MicroCalc.cfuPerMl(colonies: c, dilutionFactor: d, volumeMl: v)
            cfuResult = "\(MicroCalc.formatSci(cfu)) CFU/mL"
            errorMessage = ""
        } catch { errorMessage = error.localizedDescription }
    }
}

// ── Calculator views (simplified) ────────────────────────────────

struct GrowthRateView: View {
    @ObservedObject var vm: CalculatorViewModel
    @State var n1 = "", n2 = "", t1 = "0", t2 = ""

    var body: some View {
        Form {
            Section("Inputs") {
                HStack { Text("N₁"); TextField("cells/mL", text: $n1).keyboardType(.decimalPad) }
                HStack { Text("N₂"); TextField("cells/mL", text: $n2).keyboardType(.decimalPad) }
                HStack { Text("t₁"); TextField("hours",    text: $t1).keyboardType(.decimalPad) }
                HStack { Text("t₂"); TextField("hours",    text: $t2).keyboardType(.decimalPad) }
            }
            Section {
                Button("Calculate") { vm.calculateGrowth(n1: n1, n2: n2, t1: t1, t2: t2) }
                    .buttonStyle(.borderedProminent)
            }
            if !vm.growthResult.isEmpty {
                Section("Result") {
                    Text(vm.growthResult).font(.system(.body, design: .monospaced))
                }
            }
            if !vm.errorMessage.isEmpty {
                Section { Text(vm.errorMessage).foregroundColor(.red) }
            }
        }
        .navigationTitle("Growth Rate")
    }
}

struct CFUView: View {
    @ObservedObject var vm: CalculatorViewModel
    @State var colonies = "", dilution = "10000", volume = "0.1"

    var body: some View {
        Form {
            Section("Inputs") {
                HStack { Text("Colonies");  TextField("count",  text: $colonies).keyboardType(.numberPad) }
                HStack { Text("Dilution");  TextField("factor", text: $dilution).keyboardType(.decimalPad) }
                HStack { Text("Volume mL"); TextField("0.1",    text: $volume).keyboardType(.decimalPad) }
            }
            Section { Button("Calculate") { vm.calculateCFU(colonies: colonies, dilution: dilution, volume: volume) }.buttonStyle(.borderedProminent) }
            if !vm.cfuResult.isEmpty {
                Section("Result") { Text(vm.cfuResult).font(.system(.body, design: .monospaced)) }
            }
        }
        .navigationTitle("CFU/mL")
    }
}

// Stub views for completeness
struct DoublingTimeView: View   { var body: some View { Text("Doubling Time Calculator").navigationTitle("Doubling Time") } }
struct OD600View: View          { var body: some View { Text("OD600 Converter").navigationTitle("OD600") } }
struct PCRView: View            { var body: some View { Text("PCR Efficiency Calculator").navigationTitle("PCR Efficiency") } }
struct MutationView: View       { var body: some View { Text("Mutation Rate Calculator").navigationTitle("Mutation Rate") } }
struct MICView: View            { var body: some View { Text("MIC Interpretation Tool").navigationTitle("MIC Interpretation") } }
struct BiofilmView: View        { var body: some View { Text("Biofilm Index Calculator").navigationTitle("Biofilm Index") } }
struct ContaminationView: View  { var body: some View { Text("Contamination Risk Assessor").navigationTitle("Contamination Risk") } }

// ── App entry point ───────────────────────────────────────────────

@main
struct MicroLabApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}
