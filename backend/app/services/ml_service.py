"""
ML prediction service – loads trained models and makes risk predictions.
"""

from __future__ import annotations

import json
import os
from typing import Any

import joblib
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
MODEL_DIR = os.path.join(BASE_DIR, "models")

FEATURES = [
    "slope", "roughness", "rock_density", "crater_density",
    "surface_variance", "elevation_variation", "texture_score", "surface_stability",
]

_regressor = None
_classifier = None
_scaler = None
_metrics = None


def _load_models():
    global _regressor, _classifier, _scaler, _metrics

    reg_path = os.path.join(MODEL_DIR, "risk_regressor.joblib")
    cls_path = os.path.join(MODEL_DIR, "risk_classifier.joblib")
    scl_path = os.path.join(MODEL_DIR, "scaler.joblib")
    met_path = os.path.join(MODEL_DIR, "metrics.json")

    if not all(os.path.exists(p) for p in [reg_path, cls_path, scl_path]):
        _train_models()

    _regressor = joblib.load(reg_path)
    _classifier = joblib.load(cls_path)
    _scaler = joblib.load(scl_path)

    if os.path.exists(met_path):
        with open(met_path) as f:
            _metrics = json.load(f)
    else:
        _metrics = {}


def _train_models():
    """Auto-train models if not found."""
    import sys
    ml_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "ml")
    sys.path.insert(0, ml_dir)
    from train_model import train
    train()


def get_models():
    global _regressor, _classifier, _scaler
    if _regressor is None:
        _load_models()
    return _regressor, _classifier, _scaler


def get_metrics() -> dict:
    global _metrics
    if _metrics is None:
        _load_models()
    return _metrics or {}


def predict_risk(features: dict[str, float]) -> dict:
    """
    Predict risk score and class for a given feature dict.
    Returns: {predicted_risk, predicted_class, suitability, confidence}
    """
    reg, cls, scaler = get_models()

    x = np.array([[features.get(f, 0.0) for f in FEATURES]])
    x_scaled = scaler.transform(x)

    risk_score = float(np.clip(reg.predict(x_scaled)[0], 0, 100))
    risk_class = cls.predict(x_scaled)[0]
    proba = cls.predict_proba(x_scaled)[0]
    confidence = float(np.max(proba))

    suitability = round(100 - risk_score, 1)

    return {
        "predicted_risk": round(risk_score, 1),
        "predicted_class": risk_class,
        "suitability": suitability,
        "confidence": round(confidence, 3),
    }
