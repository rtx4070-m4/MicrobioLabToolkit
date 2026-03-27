"""
MicroLab Python Engine — Unit Tests
Run: pytest tests/ -v
"""

import pytest
import math
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from microbiology_calc import (
    growth_rate, cfu_per_ml, pcr_efficiency,
    mutation_rate_ld, biofilm_growth_index,
    contamination_probability, od600_to_cells,
    serial_dilution_plan, fit_growth_curve
)


# ── Growth Rate ───────────────────────────────────────

class TestGrowthRate:
    def test_basic(self):
        r = growth_rate(1000, 8000, 0, 3)
        assert abs(r.mu - math.log(8)) / 3 < 1e-6
        assert r.doubling_time == pytest.approx(math.log(2) / r.mu, rel=1e-5)

    def test_doubling_time_e_coli(self):
        # E. coli doubles ~20 min; μ ≈ 2.08 h⁻¹
        r = growth_rate(1e6, 2e6, 0, 0.333)
        assert r.doubling_time == pytest.approx(0.333, rel=0.02)

    def test_invalid_negative_count(self):
        with pytest.raises(ValueError):
            growth_rate(-1000, 8000, 0, 3)

    def test_invalid_t2_le_t1(self):
        with pytest.raises(ValueError):
            growth_rate(1000, 8000, 5, 3)

    def test_generation_time_minutes(self):
        r = growth_rate(1000, 8000, 0, 3)
        assert r.generation_time_min == pytest.approx(r.doubling_time * 60, rel=1e-6)


# ── CFU ───────────────────────────────────────────────

class TestCFU:
    def test_basic(self):
        r = cfu_per_ml(156, 10000, 0.1)
        assert r.cfu_per_ml == pytest.approx(15_600_000, rel=1e-6)

    def test_countable_range(self):
        r = cfu_per_ml(150, 1000, 0.1)
        assert r.is_countable is True

    def test_tftc(self):
        r = cfu_per_ml(10, 1000, 0.1)
        assert r.is_countable is False
        assert "TFTC" in r.count_note

    def test_tntc(self):
        r = cfu_per_ml(500, 1000, 0.1)
        assert r.is_countable is False
        assert "TNTC" in r.count_note

    def test_log_cfu(self):
        r = cfu_per_ml(100, 1000, 1.0)
        assert r.log_cfu == pytest.approx(5.0, rel=1e-4)

    def test_invalid_volume(self):
        with pytest.raises(ValueError):
            cfu_per_ml(100, 1000, 0)


# ── PCR Efficiency ────────────────────────────────────

class TestPCREfficiency:
    def test_ideal_slope(self):
        r = pcr_efficiency(-3.322)
        assert r.efficiency_pct == pytest.approx(100.0, abs=0.5)

    def test_acceptable_range(self):
        r = pcr_efficiency(-3.322, r_squared=0.999)
        assert r.is_acceptable is True
        assert r.quality_rating == "excellent"

    def test_poor_efficiency(self):
        r = pcr_efficiency(-2.0)
        assert r.is_acceptable is False

    def test_r2_good(self):
        r = pcr_efficiency(-3.322, r_squared=0.985)
        assert r.quality_rating == "good"

    def test_r2_poor(self):
        r = pcr_efficiency(-3.322, r_squared=0.95)
        assert r.quality_rating == "poor"


# ── Mutation Rate ─────────────────────────────────────

class TestMutationRate:
    def test_basic(self):
        r = mutation_rate_ld(5, 1e8, 100)
        assert r.mutation_rate > 0
        assert r.generations == pytest.approx(math.log2(1e8 / 100), rel=1e-4)

    def test_zero_mutants(self):
        r = mutation_rate_ld(0, 1e8, 100)
        assert r.mutation_rate == 0.0

    def test_invalid_pop(self):
        with pytest.raises(ValueError):
            mutation_rate_ld(5, 100, 1e8)

    def test_negative_mutants(self):
        with pytest.raises(ValueError):
            mutation_rate_ld(-1, 1e8, 100)


# ── Biofilm ───────────────────────────────────────────

class TestBiofilm:
    def test_non_producer(self):
        r = biofilm_growth_index(0.1, 0.05, 0.6)
        assert r.classification == "non_producer"
        assert r.bgi == pytest.approx(0.0833, abs=0.001)

    def test_strong(self):
        r = biofilm_growth_index(1.5, 0.05, 0.6)
        assert r.classification == "strong"

    def test_weak(self):
        r = biofilm_growth_index(0.35, 0.05, 0.6)
        assert r.classification == "weak"

    def test_moderate(self):
        r = biofilm_growth_index(0.65, 0.05, 0.6)
        assert r.classification == "moderate"

    def test_zero_planktonic(self):
        with pytest.raises(ValueError):
            biofilm_growth_index(0.5, 0.05, 0)


# ── OD600 ─────────────────────────────────────────────

class TestOD600:
    def test_e_coli(self):
        r = od600_to_cells(0.5, "e_coli")
        assert r["cells_per_ml"] == pytest.approx(4e8, rel=1e-3)

    def test_dilution_factor(self):
        r1 = od600_to_cells(0.5, "e_coli", dilution=1.0)
        r2 = od600_to_cells(0.5, "e_coli", dilution=2.0)
        assert r2["cells_per_ml"] == pytest.approx(r1["cells_per_ml"] * 2, rel=1e-6)

    def test_growth_phase_lag(self):
        r = od600_to_cells(0.05, "e_coli")
        assert r["growth_phase"] == "lag"

    def test_growth_phase_stationary(self):
        r = od600_to_cells(2.0, "e_coli")
        assert r["growth_phase"] == "stationary"

    def test_custom_factor(self):
        r = od600_to_cells(1.0, 5e8)
        assert r["cells_per_ml"] == pytest.approx(5e8, rel=1e-6)


# ── Contamination ─────────────────────────────────────

class TestContamination:
    def test_low_risk(self):
        r = contamination_probability(100, 5, 0.001, 100)
        assert r.risk_level == "very_low"

    def test_high_risk(self):
        r = contamination_probability(100000, 60, 0.1, 1)
        assert r.risk_level in ("high", "very_high")

    def test_probability_bounds(self):
        r = contamination_probability(1000, 30, 0.01, 10)
        assert 0 <= r.probability_pct <= 100


# ── Serial Dilution ───────────────────────────────────

class TestSerialDilution:
    def test_basic(self):
        steps = serial_dilution_plan(1e6, 1e2, 1.0, 4)
        assert len(steps) == 4
        assert steps[-1]["concentration"] == pytest.approx(1e2, rel=0.01)

    def test_invalid_target_gt_stock(self):
        with pytest.raises(ValueError):
            serial_dilution_plan(100, 1e6, 1.0)
