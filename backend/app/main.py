"""Forgotten Spaces - FastAPI Application Entry Point."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers.analysis import router as analysis_router
from app.routers.dashboard import router as dashboard_router
from app.routers.layers import router as layers_router
from app.routers.other_routers import data_router, reports_router, scenarios_router
from app.routers.qgis_status import router as qgis_router
from app.routers.spaces import router as spaces_router
from app.routers.suitability import fspi_router, suitability_router

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-Powered Identification, Spatial Analysis, and Sustainable Redevelopment of Forgotten Urban Spaces",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard_router)
app.include_router(spaces_router)
app.include_router(layers_router)
app.include_router(analysis_router)
app.include_router(suitability_router)
app.include_router(fspi_router)
app.include_router(scenarios_router)
app.include_router(reports_router)
app.include_router(data_router)
app.include_router(qgis_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": settings.APP_NAME, "study_area": "New Damietta City"}
