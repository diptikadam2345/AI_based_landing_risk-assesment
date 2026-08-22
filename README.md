# AI-Based Landing Risk Assessment — SW08

> **Planetary Landing Decision-Support System powered by Computer Vision and Machine Learning**

[![Python](https://img.shields.io/badge/Python-3.10+-blue)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61dafb)](https://react.dev)

---

> ⚠️ **DISCLAIMER**: This is a research/academic prototype for landing decision support and is not intended for real spacecraft navigation or mission-critical autonomous landing.

---

## Overview

SW08 is a full-stack AI system that simulates planetary landing site analysis. It ingests a terrain image (or generates synthetic terrain), runs a computer-vision pipeline to detect hazards, calculates a transparent 0–100 risk score, divides the terrain into candidate landing zones, ranks them, and presents the safest zone with an AI explanation — all running entirely locally without any paid APIs.

---

## Features

| Feature | Description |
|---|---|
| **Synthetic Terrain** | Realistic lunar/Mars terrain generation (craters, rocks, smooth zones) |
| **Computer Vision** | OpenCV pipeline: preprocessing → edge/contour detection → hazard detection |
| **Risk Engine** | Weighted 0–100 risk score with 5 factors |
| **ML Model** | Random Forest trained on 2000 synthetic samples |
| **Landing Zones** | 4×4 grid analysis, ranked by safety |
| **Mission UI** | Futuristic aerospace dashboard (React + Tailwind) |
| **Interactive Viewer** | Toggle heatmap/hazards/zones, click zones for details |
| **AI Recommendation** | Explainable best-zone recommendation |
| **Mission Report** | Downloadable JSON report |

---

## Architecture

```
Browser (React + Vite)
        │
        │ REST API (axios proxy)
        ▼
FastAPI Backend (Python)
   ├── CV Pipeline (OpenCV + NumPy)
   ├── Risk Engine (formula-based)
   ├── ML Service (Random Forest, joblib)
   └── Terrain Generator (synthetic data)
```

---

## ML Pipeline

1. **Dataset Generation** (`backend/ml/generate_dataset.py`)  
   - 2000 synthetic samples with 8 terrain features  
   - Risk scores computed via weighted formula  

2. **Model Training** (`backend/ml/train_model.py`)  
   - Random Forest Regressor → risk score (0–100)  
   - Random Forest Classifier → risk class  
   - StandardScaler normalisation  
   - 5-fold cross-validation  
   - Saved via joblib  

3. **Features**
   ```
   slope · roughness · rock_density · crater_density
   surface_variance · elevation_variation · texture_score · surface_stability
   ```

---

## Computer Vision Pipeline

```
Input Image
    → Resize to 512×512
    → Grayscale conversion
    → Gaussian blur
    → Sobel gradients → slope estimation
    → Laplacian variance → roughness
    → Hough Circles → crater detection
    → Blob detection → rock detection
    → Local variance → texture score
    → Risk heatmap (JET colormap)
    → Zone grid analysis (4×4)
    → Hazard overlay rendering
```

---

## Risk Formula

```
Risk Score (0–100) =
    (slope / 45°) × 30   [slope: 30%]
  + roughness     × 25   [roughness: 25%]
  + rock_density  × 20   [rocks: 20%]
  + crater_density × 15  [craters: 15%]
  + (1 - stability) × 10 [stability: 10%]
```

| Score | Level |
|---|---|
| 0–20   | VERY LOW |
| 21–40  | LOW |
| 41–60  | MODERATE |
| 61–80  | HIGH |
| 81–100 | CRITICAL |

**Landing Suitability = 100 − Risk Score**

---

## Installation

### Prerequisites
- Python ≥ 3.10
- Node.js ≥ 18

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Train the model (auto-runs on first API call, or manually):
```bash
python ml/train_model.py
```

Start the server:
```bash
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open: http://localhost:5173

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET  | `/api/health`              | System health check |
| GET  | `/api/demo`                | Analyze synthetic terrain |
| POST | `/api/analyze`             | Analyze uploaded image |
| POST | `/api/predict-risk`        | ML risk prediction from features |
| GET  | `/api/landing-zones`       | Get zones from last analysis |
| GET  | `/api/landing-zones/{id}`  | Get single zone detail |
| GET  | `/api/statistics`          | Statistics from last analysis |

API docs: http://localhost:8000/docs

---

## Testing

```bash
cd backend
pytest tests/ -v
```

Tests cover:
- Risk calculation formula
- Risk classification boundaries
- Landing zone ranking
- Health API
- Demo terrain API
- Statistics endpoint
- ML prediction API

---

## Project Structure

```
backend/
  app/
    main.py              FastAPI app
    api/routes.py        All API endpoints
    services/
      terrain_analysis.py  CV pipeline
      ml_service.py        ML inference
    models/schemas.py    Pydantic schemas
  ml/
    generate_dataset.py  Synthetic data
    train_model.py       Model training
  tests/test_api.py      Test suite
  requirements.txt

frontend/
  src/
    components/
      Header.jsx          Navigation header
      StarField.jsx       Canvas star background
      TerrainViewer.jsx   Interactive terrain viewer
      RiskGauge.jsx       Circular risk indicator
      AIRecommendation.jsx  AI recommendation card
      Charts.jsx          Recharts visualizations
    pages/
      Dashboard.jsx       Main dashboard
      AnalyzePage.jsx     Upload + analysis page
      ZonesPage.jsx       Zone ranking page
      ReportPage.jsx      Mission report + download
    services/api.js       Axios API service
    App.jsx               Router + global state
    index.css             Tailwind + custom styles
  package.json
  vite.config.js
  tailwind.config.js

data/                    Generated dataset (CSV)
models/                  Trained models (joblib)
README.md
```

---

## Limitations

- Terrain analysis uses simplified CV heuristics (not true photogrammetry)
- ML model trained entirely on synthetic data
- No real satellite/LiDAR data integration
- Single-image analysis only (no stereo/3D reconstruction)
- Risk scores are estimates, not calibrated against real missions

## Future Improvements

- Real DEM (Digital Elevation Model) integration
- Stereo-vision 3D reconstruction
- Semantic segmentation model (rock/crater/regolith classification)
- Time-series analysis for wind/environmental factors
- PDF report generation
- Multi-site comparison
- Integration with NASA planetary datasets

---

*SW08 · Academic Research Prototype*