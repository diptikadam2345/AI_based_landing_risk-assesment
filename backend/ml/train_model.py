"""
Train a Random Forest model on the synthetic terrain dataset.
Saves model + scaler + metrics to the models/ directory.
"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    mean_absolute_error, r2_score, mean_squared_error,
    accuracy_score, classification_report,
)

# ── paths ────────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_PATH = os.path.join(BASE_DIR, "data", "terrain_dataset.csv")
MODEL_DIR = os.path.join(BASE_DIR, "models")

FEATURES = [
    "slope", "roughness", "rock_density", "crater_density",
    "surface_variance", "elevation_variation", "texture_score", "surface_stability",
]


def train() -> dict:
    os.makedirs(MODEL_DIR, exist_ok=True)

    # ── load / generate data ─────────────────────────────────────────────────
    if not os.path.exists(DATA_PATH):
        print("Dataset not found – generating …")
        sys.path.insert(0, os.path.dirname(__file__))
        from generate_dataset import generate_dataset
        df = generate_dataset()
        os.makedirs(os.path.dirname(DATA_PATH), exist_ok=True)
        df.to_csv(DATA_PATH, index=False)
    else:
        df = pd.read_csv(DATA_PATH)

    X = df[FEATURES].values
    y_reg = df["risk_score"].values
    y_cls = df["risk_class"].values

    # ── split ────────────────────────────────────────────────────────────────
    X_train, X_test, yr_train, yr_test, yc_train, yc_test = train_test_split(
        X, y_reg, y_cls, test_size=0.2, random_state=42
    )

    # ── scale ────────────────────────────────────────────────────────────────
    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s = scaler.transform(X_test)

    # ── regressor ────────────────────────────────────────────────────────────
    regressor = RandomForestRegressor(
        n_estimators=100, max_depth=10, random_state=42, n_jobs=-1
    )
    regressor.fit(X_train_s, yr_train)
    yr_pred = regressor.predict(X_test_s)

    mae = mean_absolute_error(yr_test, yr_pred)
    rmse = float(np.sqrt(mean_squared_error(yr_test, yr_pred)))
    r2 = r2_score(yr_test, yr_pred)
    cv_scores = cross_val_score(regressor, X_train_s, yr_train, cv=5, scoring="r2")

    # ── classifier ───────────────────────────────────────────────────────────
    classifier = RandomForestClassifier(
        n_estimators=100, max_depth=10, random_state=42, n_jobs=-1
    )
    classifier.fit(X_train_s, yc_train)
    yc_pred = classifier.predict(X_test_s)
    cls_acc = accuracy_score(yc_test, yc_pred)

    # ── feature importance ───────────────────────────────────────────────────
    importances = dict(zip(FEATURES, regressor.feature_importances_.tolist()))

    # ── save artefacts ───────────────────────────────────────────────────────
    joblib.dump(regressor, os.path.join(MODEL_DIR, "risk_regressor.joblib"))
    joblib.dump(classifier, os.path.join(MODEL_DIR, "risk_classifier.joblib"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.joblib"))

    metrics = {
        "regressor": {
            "mae": round(float(mae), 4),
            "rmse": round(float(rmse), 4),
            "r2": round(float(r2), 4),
            "cv_r2_mean": round(float(cv_scores.mean()), 4),
            "cv_r2_std": round(float(cv_scores.std()), 4),
        },
        "classifier": {
            "accuracy": round(float(cls_acc), 4),
        },
        "feature_importance": importances,
        "training_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "note": "Prototype evaluation on synthetic data",
    }

    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)

    print("\n=== MODEL METRICS ===")
    print(f"  Regressor  MAE : {mae:.3f}")
    print(f"  Regressor  RMSE: {rmse:.3f}")
    print(f"  Regressor  R²  : {r2:.4f}")
    print(f"  CV R² (5-fold) : {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
    print(f"  Classifier Acc : {cls_acc:.4f}")
    print(f"\nModels saved to: {MODEL_DIR}")

    return metrics


if __name__ == "__main__":
    train()
