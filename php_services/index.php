<?php
/**
 * MicroLab Calculator Suite — PHP Web Services
 * REST-like API endpoints for web integration
 * Run: php -S localhost:8080 index.php
 */

declare(strict_types=1);

// ── CORS ──────────────────────────────────────────────────────────
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ── Scientific Calculations ───────────────────────────────────────

class MicroCalc
{
    private const SETTLING_RATE = 1e-3;

    /**
     * Growth rate: μ = (ln N₂ − ln N₁) / (t₂ − t₁)
     */
    public static function growthRate(
        float $n1, float $n2, float $t1, float $t2
    ): array {
        if ($n1 <= 0 || $n2 <= 0) {
            throw new InvalidArgumentException('Cell counts must be positive.');
        }
        if ($t2 <= $t1) {
            throw new InvalidArgumentException('t2 must be greater than t1.');
        }

        $mu = (log($n2) - log($n1)) / ($t2 - $t1);
        $td = log(2.0) / $mu;

        return [
            'mu'              => $mu,
            'doubling_time_h' => $td,
            'generation_min'  => $td * 60,
        ];
    }

    /**
     * CFU/mL = colonies × dilution / volume
     */
    public static function cfuPerMl(
        float $colonies, float $dilutionFactor, float $volumeMl
    ): array {
        if ($dilutionFactor <= 0) throw new InvalidArgumentException('Dilution factor must be > 0.');
        if ($volumeMl <= 0)       throw new InvalidArgumentException('Volume must be > 0.');

        $cfu       = $colonies * $dilutionFactor / $volumeMl;
        $countable = ($colonies >= 30 && $colonies <= 300);

        return [
            'cfu_per_ml'   => $cfu,
            'log_cfu'      => $cfu > 0 ? log10($cfu) : null,
            'sci_notation' => sprintf('%.3e', $cfu),
            'is_countable' => $countable,
            'count_note'   => $countable ? 'Countable (30-300)'
                            : ($colonies < 30 ? 'TFTC' : 'TNTC'),
        ];
    }

    /**
     * Serial dilution C₁V₁ = C₂V₂
     */
    public static function serialDilution(
        float $stockConc, float $targetConc, float $totalVol, int $steps = 6
    ): array {
        if ($targetConc > $stockConc) {
            throw new InvalidArgumentException('Target conc. must be ≤ stock.');
        }

        $totalDil   = $stockConc / $targetConc;
        $stepFactor = pow($totalDil, 1.0 / $steps);
        $current    = $stockConc;
        $result     = [];

        for ($i = 1; $i <= $steps; $i++) {
            $next = $current / $stepFactor;
            $result[] = [
                'step'             => $i,
                'dilution_factor'  => pow($stepFactor, $i),
                'concentration'    => $next,
                'vol_sample_ml'    => $totalVol,
                'vol_diluent_ml'   => $totalVol * ($stepFactor - 1),
            ];
            $current = $next;
        }

        return [
            'v1_needed_ml'       => ($targetConc * $totalVol) / $stockConc,
            'total_dilution'     => $totalDil,
            'steps'              => $result,
        ];
    }

    /**
     * OD600 to cells/mL
     */
    public static function od600ToCells(float $od, string $organism = 'e_coli', float $dilution = 1.0): array
    {
        $factors = [
            'e_coli'       => 8e8,
            's_cerevisiae' => 3e7,
            'b_subtilis'   => 1e9,
        ];
        $factor = $factors[$organism] ?? 8e8;
        $cells  = $od * $factor * $dilution;

        $phase = $od < 0.1 ? 'lag'
               : ($od < 0.5 ? 'early_exp'
               : ($od < 1.0 ? 'mid_exp'
               : ($od < 1.5 ? 'late_exp' : 'stationary')));

        return [
            'cells_per_ml'  => $cells,
            'sci_notation'  => sprintf('%.3e', $cells),
            'growth_phase'  => $phase,
        ];
    }

    /**
     * PCR Efficiency: E = 10^(−1/slope) − 1
     */
    public static function pcrEfficiency(float $slope, ?float $r2 = null): array
    {
        if ($slope >= 0) throw new InvalidArgumentException('Slope must be negative.');
        $eff = (pow(10.0, -1.0 / $slope) - 1.0) * 100.0;
        $ok  = $eff >= 90 && $eff <= 110;

        $quality = $r2 === null ? 'unknown'
                 : ($r2 >= 0.99 ? 'excellent' : ($r2 >= 0.98 ? 'good' : 'poor'));

        return [
            'efficiency_pct'      => $eff,
            'efficiency_fraction' => $eff / 100,
            'is_acceptable'       => $ok,
            'quality_rating'      => $quality,
        ];
    }

    /**
     * Mutation rate (Luria–Delbrück)
     */
    public static function mutationRate(float $mutants, float $finalPop, float $initialPop): array
    {
        if ($finalPop <= $initialPop) throw new InvalidArgumentException('Final pop must exceed initial.');
        $denom = $finalPop * log($finalPop / $initialPop);
        if ($denom == 0) throw new DivisionByZeroError('Denominator is zero.');

        $rate = $mutants / $denom;
        $gens = log($finalPop / $initialPop) / log(2);

        return [
            'mutation_rate'    => $rate,
            'sci_notation'     => sprintf('%.4e', $rate),
            'generations'      => $gens,
            'expected_mutants' => $rate * $denom,
        ];
    }

    /**
     * Biofilm Growth Index
     */
    public static function biofilmIndex(float $odB, float $odBlank, float $odP): array
    {
        if ($odP <= 0) throw new InvalidArgumentException('Planktonic OD must be > 0.');
        $bgi = ($odB - $odBlank) / $odP;
        $cls = $bgi <= 0.1 ? 'non_producer'
             : ($bgi <= 0.5 ? 'weak' : ($bgi <= 1.0 ? 'moderate' : 'strong'));

        return ['bgi' => round($bgi, 5), 'classification' => $cls];
    }

    /**
     * Contamination probability (Poisson)
     */
    public static function contaminationProbability(
        float $particles, float $exposureMin, float $viableFrac, float $sampleVol
    ): array {
        if ($sampleVol <= 0) throw new InvalidArgumentException('Sample volume must be > 0.');
        $lambda = $particles * $viableFrac * self::SETTLING_RATE * $exposureMin / $sampleVol;
        $prob   = (1 - exp(-$lambda)) * 100;
        $risk   = $prob < 1 ? 'very_low' : ($prob < 5 ? 'low' : ($prob < 20 ? 'moderate'
                : ($prob < 50 ? 'high' : 'very_high')));

        return ['probability_pct' => $prob, 'lambda' => $lambda, 'risk_level' => $risk];
    }
}

// ── Router ────────────────────────────────────────────────────────

function respond(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode(['success' => true, 'data' => $data, 'timestamp' => date('c')]);
    exit;
}

function respondError(string $msg, int $code = 400): void
{
    http_response_code($code);
    echo json_encode(['success' => false, 'error' => $msg]);
    exit;
}

$path   = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$body   = json_decode(file_get_contents('php://input'), true) ?? [];
$method = $_SERVER['REQUEST_METHOD'];

// Health check
if ($path === '/health') {
    respond(['status' => 'ok', 'engine' => 'php', 'version' => '1.0.0']);
}

if ($method !== 'POST') {
    respond(['message' => 'MicroLab PHP API v1.0. Use POST requests.']);
}

try {
    switch ($path) {
        case '/php/growth/rate':
            respond(MicroCalc::growthRate(
                (float)$body['n1'], (float)$body['n2'],
                (float)$body['t1'], (float)$body['t2']
            ));

        case '/php/cfu/calculate':
            respond(MicroCalc::cfuPerMl(
                (float)$body['colonies'],
                (float)$body['dilution_factor'],
                (float)$body['volume_ml']
            ));

        case '/php/dilution/serial':
            respond(MicroCalc::serialDilution(
                (float)$body['stock_conc'],
                (float)$body['target_conc'],
                (float)$body['total_vol'],
                (int)($body['steps'] ?? 6)
            ));

        case '/php/od600/convert':
            respond(MicroCalc::od600ToCells(
                (float)$body['od'],
                $body['organism'] ?? 'e_coli',
                (float)($body['dilution'] ?? 1.0)
            ));

        case '/php/pcr/efficiency':
            respond(MicroCalc::pcrEfficiency(
                (float)$body['slope'],
                isset($body['r2']) ? (float)$body['r2'] : null
            ));

        case '/php/mutation/rate':
            respond(MicroCalc::mutationRate(
                (float)$body['mutants'],
                (float)$body['final_pop'],
                (float)$body['initial_pop']
            ));

        case '/php/biofilm/index':
            respond(MicroCalc::biofilmIndex(
                (float)$body['od_biofilm'],
                (float)$body['od_blank'],
                (float)$body['od_planktonic']
            ));

        case '/php/contamination/assess':
            respond(MicroCalc::contaminationProbability(
                (float)$body['particles'],
                (float)$body['exposure_min'],
                (float)$body['viable_fraction'],
                (float)$body['sample_vol_ml']
            ));

        default:
            respondError("Unknown endpoint: $path", 404);
    }
} catch (InvalidArgumentException $e) {
    respondError($e->getMessage(), 400);
} catch (Throwable $e) {
    respondError('Server error: ' . $e->getMessage(), 500);
}
