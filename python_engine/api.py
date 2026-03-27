"""
MicroLab Python Engine — Flask API
Wraps microbiology_calc.py for HTTP access
Run: python api.py (port 5001)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import traceback
import sys
import os

# Add parent dir to path if needed
sys.path.insert(0, os.path.dirname(__file__))
from microbiology_calc import (
    growth_rate, growth_curve, fit_growth_curve, logistic_growth,
    cfu_per_ml, serial_dilution_plan, od600_to_cells,
    pcr_efficiency, pcr_amplification_curve,
    mutation_rate_ld, poisson_distribution,
    biofilm_growth_index, contamination_probability,
    confidence_interval_mean, linear_regression
)

app = Flask(__name__)
CORS(app)


def ok(data, **kwargs):
    return jsonify({"success": True, "data": data, **kwargs})

def err(msg, code=400):
    return jsonify({"success": False, "error": msg}), code


@app.errorhandler(Exception)
def handle_error(e):
    return err(str(e), 500)


# ── Growth ────────────────────────────────────────────

@app.route('/py/growth/rate', methods=['POST'])
def api_growth_rate():
    b = request.json or {}
    try:
        r = growth_rate(float(b['n1']), float(b['n2']), float(b['t1']), float(b['t2']))
        return ok({"mu": r.mu, "doubling_time": r.doubling_time, "generation_time_min": r.generation_time_min})
    except (KeyError, TypeError):
        return err("n1, n2, t1, t2 required.")
    except ValueError as e:
        return err(str(e))


@app.route('/py/growth/curve', methods=['POST'])
def api_growth_curve():
    b = request.json or {}
    try:
        arr = growth_curve(float(b['n0']), float(b['mu']),
                           float(b.get('t_start', 0)), float(b['t_end']),
                           int(b.get('steps', 100)))
        points = [{"time": float(row[0]), "count": float(row[1])} for row in arr]
        return ok(points)
    except (KeyError, TypeError):
        return err("n0, mu, t_end required.")


@app.route('/py/growth/fit', methods=['POST'])
def api_fit_growth():
    b = request.json or {}
    try:
        result = fit_growth_curve(b['times'], b['counts'])
        return ok(result)
    except (KeyError, TypeError):
        return err("times and counts arrays required.")
    except ValueError as e:
        return err(str(e))


@app.route('/py/growth/logistic', methods=['POST'])
def api_logistic():
    b = request.json or {}
    try:
        arr = logistic_growth(float(b['n0']), float(b['mu']), float(b['k']),
                              float(b['t_end']), int(b.get('steps', 200)))
        points = [{"time": float(r[0]), "count": float(r[1])} for r in arr]
        return ok(points)
    except (KeyError, TypeError):
        return err("n0, mu, k, t_end required.")


# ── CFU ───────────────────────────────────────────────

@app.route('/py/cfu/calculate', methods=['POST'])
def api_cfu():
    b = request.json or {}
    try:
        r = cfu_per_ml(int(b['colonies']), float(b['dilution_factor']), float(b['volume_plated']))
        return ok({"cfu_per_ml": r.cfu_per_ml, "log_cfu": r.log_cfu,
                   "sci_notation": r.sci_notation, "is_countable": r.is_countable,
                   "count_note": r.count_note})
    except (KeyError, TypeError):
        return err("colonies, dilution_factor, volume_plated required.")
    except ValueError as e:
        return err(str(e))


# ── Serial dilution ───────────────────────────────────

@app.route('/py/dilution/serial', methods=['POST'])
def api_dilution():
    b = request.json or {}
    try:
        steps = serial_dilution_plan(float(b['stock_conc']), float(b['target_conc']),
                                     float(b['total_volume']), int(b.get('steps', 6)))
        return ok(steps)
    except (KeyError, TypeError):
        return err("stock_conc, target_conc, total_volume required.")
    except ValueError as e:
        return err(str(e))


# ── OD600 ─────────────────────────────────────────────

@app.route('/py/od600/convert', methods=['POST'])
def api_od600():
    b = request.json or {}
    try:
        r = od600_to_cells(float(b['od']), b.get('organism', 'e_coli'),
                           float(b.get('dilution', 1.0)))
        return ok(r)
    except (KeyError, TypeError):
        return err("od required; organism and dilution optional.")
    except ValueError as e:
        return err(str(e))


# ── PCR ───────────────────────────────────────────────

@app.route('/py/pcr/efficiency', methods=['POST'])
def api_pcr():
    b = request.json or {}
    try:
        r2 = float(b['r2']) if 'r2' in b else None
        r  = pcr_efficiency(float(b['slope']), r2)
        return ok({"efficiency_pct": r.efficiency_pct, "efficiency_fraction": r.efficiency_fraction,
                   "is_acceptable": r.is_acceptable, "quality_rating": r.quality_rating})
    except (KeyError, TypeError):
        return err("slope required.")
    except ValueError as e:
        return err(str(e))


# ── Mutation ──────────────────────────────────────────

@app.route('/py/mutation/rate', methods=['POST'])
def api_mutation():
    b = request.json or {}
    try:
        r = mutation_rate_ld(int(b['mutants']), float(b['final_pop']), float(b['initial_pop']))
        return ok({"mutation_rate": r.mutation_rate, "generations": r.generations,
                   "expected_mutants": r.expected_mutants,
                   "sci_notation": f"{r.mutation_rate:.4e}"})
    except (KeyError, TypeError):
        return err("mutants, final_pop, initial_pop required.")
    except ValueError as e:
        return err(str(e))


# ── Biofilm ───────────────────────────────────────────

@app.route('/py/biofilm/index', methods=['POST'])
def api_biofilm():
    b = request.json or {}
    try:
        r = biofilm_growth_index(float(b['od_biofilm']), float(b['od_blank']),
                                  float(b['od_planktonic']))
        return ok({"bgi": r.bgi, "classification": r.classification})
    except (KeyError, TypeError):
        return err("od_biofilm, od_blank, od_planktonic required.")
    except ValueError as e:
        return err(str(e))


# ── Contamination ─────────────────────────────────────

@app.route('/py/contamination/assess', methods=['POST'])
def api_contamination():
    b = request.json or {}
    try:
        r = contamination_probability(float(b['particles']), float(b['exposure_min']),
                                       float(b['viable_fraction']), float(b['sample_vol_ml']))
        return ok({"probability_pct": r.probability_pct, "lambda_rate": r.lambda_rate,
                   "risk_level": r.risk_level})
    except (KeyError, TypeError):
        return err("particles, exposure_min, viable_fraction, sample_vol_ml required.")
    except ValueError as e:
        return err(str(e))


# ── Statistics ────────────────────────────────────────

@app.route('/py/stats/ci', methods=['POST'])
def api_ci():
    b = request.json or {}
    try:
        r = confidence_interval_mean(b['data'], float(b.get('confidence', 0.95)))
        return ok(r)
    except (KeyError, TypeError):
        return err("data array required.")


@app.route('/py/stats/regression', methods=['POST'])
def api_regression():
    b = request.json or {}
    try:
        r = linear_regression(b['x'], b['y'])
        return ok(r)
    except (KeyError, TypeError):
        return err("x and y arrays required.")


# ── Health ────────────────────────────────────────────

@app.route('/py/health')
def health():
    return ok({"status": "ok", "engine": "python", "version": "1.0.0"})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=False)
