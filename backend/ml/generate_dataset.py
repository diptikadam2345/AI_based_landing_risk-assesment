"""
Generate a synthetic dataset for AI-based landing risk assessment.
Creates realistic planetary terrain features and computes risk scores.
"""

import numpy as np
import pandas as pd
import os

# ── reproducibility ──────────────────────────────────────────────────────────
SEED = 42
np.random.seed(SEED)

N_SAMPLES = 2000


def compute_risk_score(
    slope: float,
    roughness: float,
    rock_density: float,
    crater_density: float,
    surface_variance: float,
    elevation_variation: float,
    texture_score: float,
    surface_stability: float,
) -> float:
    """
    Weighted risk formula (0-100).

    Weights:
      slope               30 %
      roughness           25 %
      rock_density        20 %
      crater_density      15 %
      surface_stability   10 %  (inverted – higher stability → lower risk)
    """
    slope_risk = (slope / 45.0) * 30          # max slope ~45 deg
    roughness_risk = roughness * 25
    rock_risk = rock_density * 20
    crater_risk = crater_density * 15
    stability_risk = (1 - surface_stability) * 10

    risk = slope_risk + roughness_risk + rock_risk + crater_risk + stability_risk
    return float(np.clip(risk, 0, 100))


def classify_risk(score: float) -> str:
    if score <= 20:
        return "VERY_LOW"
    elif score <= 40:
        return "LOW"
    elif score <= 60:
        return "MODERATE"
    elif score <= 80:
        return "HIGH"
    else:
        return "CRITICAL"


def generate_dataset() -> pd.DataFrame:
    # ── feature generation ───────────────────────────────────────────────────
    # slope: 0-45 degrees  (beta distribution → realistic skew toward low slopes)
    slope = np.random.beta(2, 5, N_SAMPLES) * 45

    # roughness: 0-1
    roughness = np.random.beta(2, 4, N_SAMPLES)

    # rock_density: 0-1  (correlated with roughness)
    rock_density = np.clip(roughness * 0.7 + np.random.beta(1, 5, N_SAMPLES) * 0.5, 0, 1)

    # crater_density: 0-1
    crater_density = np.random.beta(1.5, 6, N_SAMPLES)

    # surface_variance: 0-1  (correlated with roughness)
    surface_variance = np.clip(roughness * 0.6 + np.random.uniform(0, 0.4, N_SAMPLES), 0, 1)

    # elevation_variation: 0-100 metres
    elevation_variation = np.random.exponential(15, N_SAMPLES)
    elevation_variation = np.clip(elevation_variation, 0, 100)

    # texture_score: 0-1  (higher = coarser)
    texture_score = np.random.beta(2, 3, N_SAMPLES)

    # surface_stability: 0-1  (negatively correlated with rock density)
    surface_stability = np.clip(1.0 - rock_density * 0.7 + np.random.uniform(-0.1, 0.1, N_SAMPLES), 0, 1)

    # ── compute labels ───────────────────────────────────────────────────────
    risk_scores = np.array([
        compute_risk_score(
            slope[i], roughness[i], rock_density[i], crater_density[i],
            surface_variance[i], elevation_variation[i], texture_score[i],
            surface_stability[i],
        )
        for i in range(N_SAMPLES)
    ])

    risk_classes = [classify_risk(s) for s in risk_scores]

    df = pd.DataFrame({
        "slope": slope,
        "roughness": roughness,
        "rock_density": rock_density,
        "crater_density": crater_density,
        "surface_variance": surface_variance,
        "elevation_variation": elevation_variation,
        "texture_score": texture_score,
        "surface_stability": surface_stability,
        "risk_score": risk_scores,
        "risk_class": risk_classes,
    })

    return df


if __name__ == "__main__":
    os.makedirs("../../data", exist_ok=True)
    df = generate_dataset()
    out_path = "../../data/terrain_dataset.csv"
    df.to_csv(out_path, index=False)
    print(f"Dataset saved: {out_path}  ({len(df)} samples)")
    print(df["risk_class"].value_counts())
    print(df.describe())
