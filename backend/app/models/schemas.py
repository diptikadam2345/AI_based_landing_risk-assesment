"""Pydantic models / schemas for the API."""

from __future__ import annotations

from typing import Any, Optional
from pydantic import BaseModel, Field


class FeatureInput(BaseModel):
    slope: float = Field(..., ge=0, le=45, description="Slope in degrees (0-45)")
    roughness: float = Field(..., ge=0, le=1)
    rock_density: float = Field(..., ge=0, le=1)
    crater_density: float = Field(..., ge=0, le=1)
    surface_variance: float = Field(..., ge=0, le=1)
    elevation_variation: float = Field(..., ge=0, le=100)
    texture_score: float = Field(..., ge=0, le=1)
    surface_stability: float = Field(..., ge=0, le=1)


class RiskPrediction(BaseModel):
    predicted_risk: float
    predicted_class: str
    suitability: float
    confidence: float


class ZoneInfo(BaseModel):
    id: str
    label: str
    risk_score: float
    suitability: float
    slope: float
    roughness: float
    rock_density: float
    crater_density: float
    surface_stability: float
    status: str
    color_status: str
    center_x: int
    center_y: int
    x0: int
    y0: int
    x1: int
    y1: int


class AnalysisResult(BaseModel):
    analysis_id: str
    global_risk_score: float
    global_risk_label: str
    landing_suitability: float
    global_features: dict[str, Any]
    hazard_counts: dict[str, int]
    recommended_zone: dict[str, Any]
    zones: list[dict[str, Any]]
    images: dict[str, str]  # base64-encoded


class HealthResponse(BaseModel):
    status: str
    version: str
    models_loaded: bool
    message: str
