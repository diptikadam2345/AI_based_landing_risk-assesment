"""
Backend tests for the AI Landing Risk Assessment system.
Run with: pytest tests/ -v
"""

import os
import sys

import pytest

# ensure the backend package is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


# ─────────────────────────────────────────────────────────────────────────────
# helpers / imports (deferred to avoid heavy import at collection time)
# ─────────────────────────────────────────────────────────────────────────────

def _get_client():
    from fastapi.testclient import TestClient
    from app.main import app
    return TestClient(app)


# ─────────────────────────────────────────────────────────────────────────────
# risk engine unit tests (pure python, no HTTP)
# ─────────────────────────────────────────────────────────────────────────────

def _compute_risk(slope, roughness, rock_density, crater_density, surface_stability):
    """Replicate the risk formula from the services."""
    import numpy as np
    risk = (
        (slope / 45.0) * 30
        + roughness * 25
        + rock_density * 20
        + crater_density * 15
        + (1 - surface_stability) * 10
    )
    return float(np.clip(risk, 0, 100))


def _classify_risk(score: float) -> str:
    if score <= 20:   return "VERY LOW"
    elif score <= 40: return "LOW"
    elif score <= 60: return "MODERATE"
    elif score <= 80: return "HIGH"
    else:             return "CRITICAL"


class TestRiskCalculation:
    def test_zero_risk(self):
        score = _compute_risk(0, 0, 0, 0, 1)
        assert score == 0.0

    def test_max_risk(self):
        score = _compute_risk(45, 1, 1, 1, 0)
        assert score == 100.0

    def test_typical_safe(self):
        score = _compute_risk(2, 0.1, 0.05, 0.02, 0.95)
        assert score < 20

    def test_typical_high(self):
        score = _compute_risk(35, 0.8, 0.7, 0.5, 0.1)
        assert score > 60

    def test_clamped_above_100(self):
        score = _compute_risk(50, 2, 2, 2, -1)  # out-of-range inputs
        assert score <= 100.0

    def test_risk_classification_very_low(self):
        assert _classify_risk(10) == "VERY LOW"

    def test_risk_classification_low(self):
        assert _classify_risk(30) == "LOW"

    def test_risk_classification_moderate(self):
        assert _classify_risk(50) == "MODERATE"

    def test_risk_classification_high(self):
        assert _classify_risk(70) == "HIGH"

    def test_risk_classification_critical(self):
        assert _classify_risk(90) == "CRITICAL"

    def test_boundary_20(self):
        assert _classify_risk(20) == "VERY LOW"

    def test_boundary_21(self):
        assert _classify_risk(21) == "LOW"


# ─────────────────────────────────────────────────────────────────────────────
# landing-zone ranking tests (unit)
# ─────────────────────────────────────────────────────────────────────────────

class TestLandingZoneRanking:
    def test_safest_zone_first(self):
        zones = [
            {"id": "zone_A", "risk_score": 45.0},
            {"id": "zone_B", "risk_score": 12.0},
            {"id": "zone_C", "risk_score": 78.0},
        ]
        sorted_zones = sorted(zones, key=lambda z: z["risk_score"])
        assert sorted_zones[0]["id"] == "zone_B"

    def test_ranking_is_stable(self):
        zones = [{"id": f"zone_{i}", "risk_score": float(i * 10)} for i in range(5)]
        sorted_zones = sorted(zones, key=lambda z: z["risk_score"])
        scores = [z["risk_score"] for z in sorted_zones]
        assert scores == sorted(scores)

    def test_suitability_is_complement(self):
        risk = 35.7
        suitability = round(100 - risk, 1)
        assert suitability == 64.3


# ─────────────────────────────────────────────────────────────────────────────
# API integration tests
# ─────────────────────────────────────────────────────────────────────────────

class TestHealthAPI:
    def test_health_ok(self):
        client = _get_client()
        resp = client.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "OK"
        assert "version" in data

    def test_root(self):
        client = _get_client()
        resp = client.get("/")
        assert resp.status_code == 200
        assert "mission" in resp.json()


class TestDemoAPI:
    def test_demo_returns_200(self):
        client = _get_client()
        resp = client.get("/api/demo")
        assert resp.status_code == 200

    def test_demo_has_required_fields(self):
        client = _get_client()
        data = client.get("/api/demo").json()
        required = [
            "analysis_id", "global_risk_score", "global_risk_label",
            "landing_suitability", "zones", "recommended_zone", "images",
        ]
        for field in required:
            assert field in data, f"Missing field: {field}"

    def test_demo_zones_sorted_by_risk(self):
        client = _get_client()
        zones = client.get("/api/demo").json()["zones"]
        risks = [z["risk_score"] for z in zones]
        assert risks == sorted(risks)

    def test_demo_recommended_is_safest(self):
        client = _get_client()
        data = client.get("/api/demo").json()
        zones = data["zones"]
        recommended = data["recommended_zone"]
        min_risk = min(z["risk_score"] for z in zones)
        assert recommended["risk_score"] == min_risk

    def test_demo_images_present(self):
        client = _get_client()
        images = client.get("/api/demo").json()["images"]
        for key in ["original", "hazard_overlay", "risk_heatmap", "zones_overlay"]:
            assert key in images
            assert len(images[key]) > 100  # non-empty base64

    def test_statistics_after_demo(self):
        client = _get_client()
        client.get("/api/demo")
        stats = client.get("/api/statistics").json()
        assert "total_zones" in stats
        assert "average_risk" in stats


class TestPredictRisk:
    def test_predict_valid_input(self):
        client = _get_client()
        payload = {
            "slope": 5.0,
            "roughness": 0.2,
            "rock_density": 0.1,
            "crater_density": 0.05,
            "surface_variance": 0.15,
            "elevation_variation": 10.0,
            "texture_score": 0.2,
            "surface_stability": 0.85,
        }
        resp = client.post("/api/predict-risk", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert "prediction" in data
        assert 0 <= data["prediction"]["predicted_risk"] <= 100

    def test_predict_invalid_slope(self):
        client = _get_client()
        payload = {
            "slope": 999,  # invalid
            "roughness": 0.2,
            "rock_density": 0.1,
            "crater_density": 0.05,
            "surface_variance": 0.15,
            "elevation_variation": 10.0,
            "texture_score": 0.2,
            "surface_stability": 0.85,
        }
        resp = client.post("/api/predict-risk", json=payload)
        assert resp.status_code == 422  # validation error
