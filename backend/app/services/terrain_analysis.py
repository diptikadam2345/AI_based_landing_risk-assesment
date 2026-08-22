"""
Computer-vision pipeline for planetary terrain analysis.

Pipeline:
  Image → preprocessing → grayscale/blur → edges/contours/thresholding
        → terrain feature extraction → hazard detection
        → risk map → landing zones
"""

from __future__ import annotations

import base64
import uuid
from typing import Any

import cv2
import numpy as np
from PIL import Image


# ─────────────────────────────────────────────────────────────────────────────
# helpers
# ─────────────────────────────────────────────────────────────────────────────

def _to_numpy(image: Any) -> np.ndarray:
    """Accept PIL Image, numpy array, or bytes and return uint8 BGR numpy array."""
    if isinstance(image, np.ndarray):
        if len(image.shape) == 2:
            return cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
        return image
    if isinstance(image, Image.Image):
        return cv2.cvtColor(np.array(image.convert("RGB")), cv2.COLOR_RGB2BGR)
    raise TypeError(f"Unsupported image type: {type(image)}")


def _encode_b64(img: np.ndarray) -> str:
    _, buf = cv2.imencode(".png", img)
    return base64.b64encode(buf).decode()


# ─────────────────────────────────────────────────────────────────────────────
# synthetic terrain generator
# ─────────────────────────────────────────────────────────────────────────────

def generate_synthetic_terrain(width: int = 512, height: int = 512, seed: int = 42) -> np.ndarray:
    """
    Generate a realistic synthetic lunar/Mars-like grayscale terrain.
    Returns uint8 BGR image.
    """
    rng = np.random.default_rng(seed)

    # ── base terrain via Perlin-like layered noise ───────────────────────────
    terrain = np.zeros((height, width), dtype=np.float64)
    for octave in [1, 2, 4, 8, 16]:
        h, w = max(1, height // octave), max(1, width // octave)
        layer = rng.uniform(0, 1, (h, w)).astype(np.float32)
        layer = cv2.resize(layer, (width, height), interpolation=cv2.INTER_CUBIC)
        terrain += layer / octave

    # normalise to 0-255
    terrain = (terrain - terrain.min()) / (terrain.max() - terrain.min())
    terrain = (terrain * 200 + 30).astype(np.uint8)  # mars-reddish range

    # ── add craters ──────────────────────────────────────────────────────────
    n_craters = rng.integers(8, 20)
    for _ in range(n_craters):
        cx = rng.integers(20, width - 20)
        cy = rng.integers(20, height - 20)
        r = rng.integers(8, 45)
        # dark floor
        cv2.circle(terrain, (cx, cy), r, int(rng.integers(20, 55)), -1)
        # bright rim
        cv2.circle(terrain, (cx, cy), r, int(rng.integers(160, 220)), 3)
        cv2.circle(terrain, (cx, cy), r + 3, int(rng.integers(100, 150)), 2)

    # ── add rocks (small bright blobs) ───────────────────────────────────────
    n_rocks = rng.integers(30, 80)
    for _ in range(n_rocks):
        rx = rng.integers(5, width - 5)
        ry = rng.integers(5, height - 5)
        rr = rng.integers(2, 8)
        brightness = int(rng.integers(180, 255))
        cv2.circle(terrain, (rx, ry), rr, brightness, -1)
        # shadow
        cv2.circle(terrain, (rx + rr // 2, ry + rr // 2), rr - 1, max(0, brightness - 80), -1)

    # ── smooth regions (safe zones) ──────────────────────────────────────────
    n_smooth = rng.integers(3, 7)
    for _ in range(n_smooth):
        sx = rng.integers(50, width - 50)
        sy = rng.integers(50, height - 50)
        sr = rng.integers(30, 80)
        mask = np.zeros_like(terrain)
        cv2.ellipse(
            mask, (sx, sy),
            (sr, int(sr * rng.uniform(0.5, 1.5))),
            int(rng.integers(0, 180)), 0, 360, 255, -1
        )
        smooth_val = int(rng.integers(100, 160))
        terrain = np.where(mask > 0, smooth_val, terrain).astype(np.uint8)

    # ── slight blur to unify ─────────────────────────────────────────────────
    terrain = cv2.GaussianBlur(terrain, (3, 3), 0)

    # Convert to BGR colour (brownish/reddish tones like Mars)
    bgr = cv2.cvtColor(terrain, cv2.COLOR_GRAY2BGR)
    # tint reddish
    bgr[:, :, 0] = np.clip(bgr[:, :, 0].astype(np.int32) - 30, 0, 255)   # reduce blue
    bgr[:, :, 2] = np.clip(bgr[:, :, 2].astype(np.int32) + 20, 0, 255)   # boost red

    return bgr


# ─────────────────────────────────────────────────────────────────────────────
# feature extraction
# ─────────────────────────────────────────────────────────────────────────────

def extract_terrain_features(gray: np.ndarray) -> dict:
    """Extract global terrain features from a grayscale image."""

    h, w = gray.shape

    # ── slope (approx via Sobel gradients) ───────────────────────────────────
    sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=5)
    sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=5)
    gradient_mag = np.sqrt(sobelx ** 2 + sobely ** 2)
    slope_deg = float(np.mean(gradient_mag) / 255.0 * 45.0)  # normalise to 0-45°

    # ── roughness (variance of Laplacian) ────────────────────────────────────
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    roughness = float(np.clip(np.var(laplacian) / 5000.0, 0, 1))

    # ── rock detection via blob detection ────────────────────────────────────
    # bright, small circular blobs
    _, bright_thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
    bright_contours, _ = cv2.findContours(bright_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    rock_count = sum(
        1 for c in bright_contours
        if 4 < cv2.contourArea(c) < 400
    )
    rock_density = float(np.clip(rock_count / 80.0, 0, 1))

    # ── crater detection via Hough circles ───────────────────────────────────
    blurred = cv2.GaussianBlur(gray, (9, 9), 2)
    circles = cv2.HoughCircles(
        blurred, cv2.HOUGH_GRADIENT, dp=1.2,
        minDist=30, param1=50, param2=30, minRadius=8, maxRadius=60,
    )
    crater_count = len(circles[0]) if circles is not None else 0
    crater_density = float(np.clip(crater_count / 20.0, 0, 1))

    # ── surface variance ─────────────────────────────────────────────────────
    surface_variance = float(np.clip(np.std(gray.astype(np.float64)) / 128.0, 0, 1))

    # ── elevation variation (peak-to-valley in intensity blocks) ─────────────
    block_means = []
    bsize = 32
    for y in range(0, h - bsize, bsize):
        for x in range(0, w - bsize, bsize):
            block_means.append(float(np.mean(gray[y:y + bsize, x:x + bsize])))
    elev_var = float(np.clip((max(block_means) - min(block_means)) / 255.0 * 100, 0, 100)) if block_means else 50.0

    # ── texture score (GLCM-like via local variance) ──────────────────────────
    local_var = cv2.blur((gray.astype(np.float64) ** 2), (8, 8)) - cv2.blur(gray.astype(np.float64), (8, 8)) ** 2
    texture_score = float(np.clip(np.mean(local_var) / 2000.0, 0, 1))

    # ── surface stability ─────────────────────────────────────────────────────
    surface_stability = float(np.clip(1.0 - rock_density * 0.6 - roughness * 0.4, 0, 1))

    return {
        "slope": round(slope_deg, 3),
        "roughness": round(roughness, 3),
        "rock_density": round(rock_density, 3),
        "crater_density": round(crater_density, 3),
        "surface_variance": round(surface_variance, 3),
        "elevation_variation": round(elev_var, 3),
        "texture_score": round(texture_score, 3),
        "surface_stability": round(surface_stability, 3),
        "rock_count": rock_count,
        "crater_count": crater_count,
    }


# ─────────────────────────────────────────────────────────────────────────────
# hazard overlay
# ─────────────────────────────────────────────────────────────────────────────

def draw_hazard_overlay(bgr: np.ndarray, gray: np.ndarray, features: dict) -> np.ndarray:
    """Draw hazard markers on a copy of the BGR image."""
    overlay = bgr.copy()

    # craters – red circles
    blurred = cv2.GaussianBlur(gray, (9, 9), 2)
    circles = cv2.HoughCircles(
        blurred, cv2.HOUGH_GRADIENT, dp=1.2,
        minDist=30, param1=50, param2=30, minRadius=8, maxRadius=60,
    )
    if circles is not None:
        for (x, y, r) in circles[0]:
            cv2.circle(overlay, (int(x), int(y)), int(r), (0, 0, 255), 2)
            cv2.circle(overlay, (int(x), int(y)), 3, (0, 0, 255), -1)

    # rocks – orange dots
    _, bright_thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
    rock_contours, _ = cv2.findContours(bright_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in rock_contours:
        area = cv2.contourArea(c)
        if 4 < area < 400:
            (rx, ry), _ = cv2.minEnclosingCircle(c)
            cv2.circle(overlay, (int(rx), int(ry)), 4, (0, 128, 255), -1)

    # steep areas – yellow contours
    sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=5)
    sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=5)
    steep_mask = (np.sqrt(sobelx ** 2 + sobely ** 2) > 80).astype(np.uint8) * 255
    steep_contours, _ = cv2.findContours(steep_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in steep_contours:
        if cv2.contourArea(c) > 200:
            cv2.drawContours(overlay, [c], -1, (0, 255, 255), 1)

    return overlay


# ─────────────────────────────────────────────────────────────────────────────
# risk heat-map
# ─────────────────────────────────────────────────────────────────────────────

def build_risk_heatmap(bgr: np.ndarray, gray: np.ndarray) -> np.ndarray:
    """Generate a risk heatmap blended over the terrain."""
    h, w = gray.shape

    # gradient magnitude as proxy for local risk
    sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=5)
    sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=5)
    risk_map = np.sqrt(sobelx ** 2 + sobely ** 2)

    # add crater contribution
    blurred = cv2.GaussianBlur(gray, (9, 9), 2)
    circles = cv2.HoughCircles(
        blurred, cv2.HOUGH_GRADIENT, dp=1.2,
        minDist=30, param1=50, param2=30, minRadius=8, maxRadius=60,
    )
    if circles is not None:
        for (x, y, r) in circles[0]:
            cv2.circle(
                risk_map, (int(x), int(y)), int(r * 1.5),
                float(risk_map.max() * 0.9), -1
            )

    # normalise and apply colour map
    risk_norm = cv2.normalize(risk_map, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    risk_norm = cv2.GaussianBlur(risk_norm, (21, 21), 8)
    heatmap = cv2.applyColorMap(risk_norm, cv2.COLORMAP_JET)

    # blend with original
    blended = cv2.addWeighted(bgr, 0.55, heatmap, 0.45, 0)
    return blended


# ─────────────────────────────────────────────────────────────────────────────
# landing-zone analysis
# ─────────────────────────────────────────────────────────────────────────────

def analyze_landing_zones(
    bgr: np.ndarray,
    gray: np.ndarray,
    n_cols: int = 4,
    n_rows: int = 4,
) -> list[dict]:
    """
    Divide image into a grid, compute per-zone features + risk score.
    Returns list of zone dicts sorted by risk_score ascending.
    """
    h, w = gray.shape
    zone_h, zone_w = h // n_rows, w // n_cols

    zones = []
    labels = []
    for i, letter in enumerate("ABCDEFGHIJKLMNOP"):
        if i >= n_rows * n_cols:
            break
        labels.append(letter)

    zone_idx = 0
    for row in range(n_rows):
        for col in range(n_cols):
            y0, y1 = row * zone_h, (row + 1) * zone_h
            x0, x1 = col * zone_w, (col + 1) * zone_w

            zone_gray = gray[y0:y1, x0:x1]
            feats = extract_terrain_features(zone_gray)

            slope = feats["slope"]
            roughness = feats["roughness"]
            rock_density = feats["rock_density"]
            crater_density = feats["crater_density"]
            surface_stability = feats["surface_stability"]

            # risk score
            risk = (
                (slope / 45.0) * 30
                + roughness * 25
                + rock_density * 20
                + crater_density * 15
                + (1 - surface_stability) * 10
            )
            risk = float(np.clip(risk, 0, 100))
            suitability = round(100 - risk, 1)

            if risk <= 20:
                status = "HIGHLY RECOMMENDED"
                color_status = "safe"
            elif risk <= 40:
                status = "RECOMMENDED"
                color_status = "low"
            elif risk <= 60:
                status = "MODERATE RISK"
                color_status = "moderate"
            elif risk <= 80:
                status = "HIGH RISK"
                color_status = "high"
            else:
                status = "CRITICAL – AVOID"
                color_status = "critical"

            zones.append({
                "id": f"zone_{labels[zone_idx]}",
                "label": f"ZONE {labels[zone_idx]}",
                "row": row,
                "col": col,
                "x0": x0, "y0": y0, "x1": x1, "y1": y1,
                "center_x": int((x0 + x1) / 2),
                "center_y": int((y0 + y1) / 2),
                "risk_score": round(risk, 1),
                "suitability": suitability,
                "slope": round(slope, 2),
                "roughness": round(roughness, 3),
                "rock_density": round(rock_density, 3),
                "crater_density": round(crater_density, 3),
                "surface_stability": round(surface_stability, 3),
                "status": status,
                "color_status": color_status,
                "features": feats,
            })
            zone_idx += 1

    zones.sort(key=lambda z: z["risk_score"])
    return zones


# ─────────────────────────────────────────────────────────────────────────────
# zone overlay
# ─────────────────────────────────────────────────────────────────────────────

ZONE_COLORS = {
    "safe":     (0, 200, 80),
    "low":      (0, 220, 180),
    "moderate": (0, 200, 255),
    "high":     (0, 140, 255),
    "critical": (0, 0, 255),
}


def draw_zones_overlay(bgr: np.ndarray, zones: list[dict], recommended_id: str) -> np.ndarray:
    overlay = bgr.copy()
    alpha_layer = np.zeros_like(bgr)

    for zone in zones:
        color = ZONE_COLORS.get(zone["color_status"], (128, 128, 128))
        x0, y0, x1, y1 = zone["x0"], zone["y0"], zone["x1"], zone["y1"]
        cx, cy = zone["center_x"], zone["center_y"]

        # semi-transparent fill
        cv2.rectangle(alpha_layer, (x0, y0), (x1, y1), color, -1)
        cv2.rectangle(overlay, (x0, y0), (x1, y1), color, 2)

        # label
        cv2.putText(
            overlay, zone["label"],
            (x0 + 4, y0 + 16),
            cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1, cv2.LINE_AA
        )

        # recommended marker – glowing cross
        if zone["id"] == recommended_id:
            cv2.circle(overlay, (cx, cy), 16, (0, 255, 80), 3)
            cv2.circle(overlay, (cx, cy), 6, (0, 255, 80), -1)
            cv2.drawMarker(overlay, (cx, cy), (0, 255, 80), cv2.MARKER_CROSS, 28, 2)

    overlay = cv2.addWeighted(overlay, 0.85, alpha_layer, 0.15, 0)
    return overlay


# ─────────────────────────────────────────────────────────────────────────────
# main analysis entry-point
# ─────────────────────────────────────────────────────────────────────────────

def analyze_terrain(image: Any, is_demo: bool = False, seed: int = 42) -> dict:
    """
    Full terrain analysis pipeline.

    Parameters
    ----------
    image : PIL Image, numpy array, or None
    is_demo : if True, generate synthetic terrain
    seed : random seed for demo generation

    Returns
    -------
    dict with all analysis results and base64-encoded images
    """
    if is_demo or image is None:
        bgr = generate_synthetic_terrain(seed=seed)
    else:
        bgr = _to_numpy(image)
        bgr = cv2.resize(bgr, (512, 512))

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # global features
    global_feats = extract_terrain_features(gray)

    # hazard overlay
    hazard_img = draw_hazard_overlay(bgr, gray, global_feats)

    # risk heatmap
    heatmap_img = build_risk_heatmap(bgr, gray)

    # landing zones
    zones = analyze_landing_zones(bgr, gray)
    recommended = zones[0]  # lowest risk = best

    # zone overlay
    zones_img = draw_zones_overlay(bgr, zones, recommended["id"])

    # combined: zones + hazards
    combined = draw_hazard_overlay(zones_img, gray, global_feats)

    # global risk score
    slope = global_feats["slope"]
    roughness = global_feats["roughness"]
    rock_density = global_feats["rock_density"]
    crater_density = global_feats["crater_density"]
    surface_stability = global_feats["surface_stability"]

    global_risk = float(np.clip(
        (slope / 45.0) * 30
        + roughness * 25
        + rock_density * 20
        + crater_density * 15
        + (1 - surface_stability) * 10,
        0, 100,
    ))

    def risk_label(score: float) -> str:
        if score <= 20: return "VERY LOW"
        elif score <= 40: return "LOW"
        elif score <= 60: return "MODERATE"
        elif score <= 80: return "HIGH"
        else: return "CRITICAL"

    # encode images
    return {
        "analysis_id": str(uuid.uuid4()),
        "global_features": global_feats,
        "global_risk_score": round(global_risk, 1),
        "global_risk_label": risk_label(global_risk),
        "landing_suitability": round(100 - global_risk, 1),
        "zones": zones,
        "recommended_zone": recommended,
        "hazard_counts": {
            "rocks": global_feats["rock_count"],
            "craters": global_feats["crater_count"],
        },
        "images": {
            "original": _encode_b64(bgr),
            "hazard_overlay": _encode_b64(hazard_img),
            "risk_heatmap": _encode_b64(heatmap_img),
            "zones_overlay": _encode_b64(zones_img),
            "combined": _encode_b64(combined),
        },
    }
