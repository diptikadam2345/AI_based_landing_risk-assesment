"""FastAPI application entry-point."""

from __future__ import annotations

import os
import sys

# ensure app package is importable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router

app = FastAPI(
    title="AI Landing Risk Assessment",
    description="SW08 – AI-powered planetary landing decision-support system",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
async def root():
    return {
        "name": "AI Landing Risk Assessment",
        "mission": "SW08",
        "status": "ONLINE",
        "docs": "/docs",
    }
