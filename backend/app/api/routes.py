"""API router – all endpoints."""

from __future__ import annotations

import io
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image

from app.models.schemas import FeatureInput, HealthResponse
from app.services import ml_service, terrain_analysis

router = APIRouter()

# ── shared in-memory state (last analysis) ───────────────────────────────────
_last_analysis: Optional[dict] = None


# ── health ───────────────────────────────────────────────────────────────────
@router.get("/health", response_model=HealthResponse)
async def health():
    try:
        ml_service.get_models()
        loaded = True
    except Exception:
        loaded = False

    return HealthResponse(
        status="OK",
        version="1.0.0",
        models_loaded=loaded,
        message="AI Landing Risk Assessment System – ONLINE",
    )


# ── demo terrain ─────────────────────────────────────────────────────────────
@router.get("/demo")
async def get_demo():
    """Run full analysis on synthetic terrain (no upload required)."""
    global _last_analysis
    result = terrain_analysis.analyze_terrain(None, is_demo=True)

    # attach ML prediction
    feats = result["global_features"]
    try:
        ml_pred = ml_service.predict_risk(feats)
        result["ml_prediction"] = ml_pred
    except Exception as e:
        result["ml_prediction"] = {"error": str(e)}

    # attach metrics
    now = datetime.now(timezone.utc)
    result["model_metrics"] = ml_service.get_metrics()
    result["timestamp"] = now.isoformat()
    result["mission_id"] = f"SW08-DEMO-{now.strftime('%Y%m%d%H%M%S')}"

    _last_analysis = result
    return result


# ── analyze uploaded image ───────────────────────────────────────────────────
@router.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    """Analyze an uploaded terrain image."""
    global _last_analysis

    if file.content_type not in ("image/png", "image/jpeg", "image/jpg"):
        raise HTTPException(400, "Only PNG/JPG images are accepted")

    contents = await file.read()
    try:
        pil_image = Image.open(io.BytesIO(contents))
    except Exception:
        raise HTTPException(400, "Could not decode image")

    result = terrain_analysis.analyze_terrain(pil_image, is_demo=False)

    # ML prediction
    feats = result["global_features"]
    try:
        ml_pred = ml_service.predict_risk(feats)
        result["ml_prediction"] = ml_pred
    except Exception as e:
        result["ml_prediction"] = {"error": str(e)}

    result["model_metrics"] = ml_service.get_metrics()
    result["timestamp"] = datetime.now(timezone.utc).isoformat()
    result["mission_id"] = f"SW08-{uuid.uuid4().hex[:8].upper()}"
    result["filename"] = file.filename

    _last_analysis = result
    return result


# ── ML risk prediction (direct feature input) ────────────────────────────────
@router.post("/predict-risk")
async def predict_risk(features: FeatureInput):
    """Predict risk from raw feature values."""
    try:
        prediction = ml_service.predict_risk(features.model_dump())
        return {
            "input_features": features.model_dump(),
            "prediction": prediction,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        raise HTTPException(500, f"Prediction failed: {e}")


# ── landing zones (from last analysis) ───────────────────────────────────────
@router.get("/landing-zones")
async def get_landing_zones():
    if _last_analysis is None:
        raise HTTPException(404, "No analysis available – run /demo or /analyze first")
    return {
        "zones": _last_analysis["zones"],
        "recommended_zone": _last_analysis["recommended_zone"],
        "analysis_id": _last_analysis["analysis_id"],
    }


@router.get("/landing-zones/{zone_id}")
async def get_zone_detail(zone_id: str):
    if _last_analysis is None:
        raise HTTPException(404, "No analysis available")
    zones = {z["id"]: z for z in _last_analysis["zones"]}
    if zone_id not in zones:
        raise HTTPException(404, f"Zone '{zone_id}' not found")
    return zones[zone_id]


# ── statistics ───────────────────────────────────────────────────────────────
@router.get("/statistics")
async def get_statistics():
    if _last_analysis is None:
        raise HTTPException(404, "No analysis available")

    zones = _last_analysis["zones"]
    risk_scores = [z["risk_score"] for z in zones]

    return {
        "total_zones": len(zones),
        "safe_zones": sum(1 for z in zones if z["risk_score"] <= 40),
        "moderate_zones": sum(1 for z in zones if 40 < z["risk_score"] <= 60),
        "high_risk_zones": sum(1 for z in zones if z["risk_score"] > 60),
        "average_risk": round(sum(risk_scores) / len(risk_scores), 1) if risk_scores else 0,
        "min_risk": round(min(risk_scores), 1) if risk_scores else 0,
        "max_risk": round(max(risk_scores), 1) if risk_scores else 0,
        "global_risk_score": _last_analysis["global_risk_score"],
        "global_risk_label": _last_analysis["global_risk_label"],
        "hazards": _last_analysis["hazard_counts"],
        "model_metrics": _last_analysis.get("model_metrics", {}),
        "analysis_id": _last_analysis["analysis_id"],
        "mission_id": _last_analysis.get("mission_id", ""),
    }
