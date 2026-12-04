"""Interactive Web GIS Map Layers Router."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter

from app.services.spatial_store import store

router = APIRouter(prefix="/api/layers", tags=["GIS Layers"])

LAYER_CATALOG = [
    {"id": "forgotten_spaces", "name": "Forgotten Spaces", "group": "Core", "geometry": "Polygon", "color": "#ef4444"},
    {"id": "boundary", "name": "Study Area Boundary", "group": "Core", "geometry": "Polygon", "color": "#38bdf8"},
    {"id": "residential", "name": "Residential Areas", "group": "Land Use", "geometry": "Polygon", "color": "#f59e0b"},
    {"id": "commercial", "name": "Commercial Areas", "group": "Land Use", "geometry": "Polygon", "color": "#a855f7"},
    {"id": "industrial", "name": "Industrial Areas", "group": "Land Use", "geometry": "Polygon", "color": "#64748b"},
    {"id": "buildings", "name": "Buildings (OSM)", "group": "Built Environment", "geometry": "Polygon", "color": "#94a3b8"},
    {"id": "roads", "name": "Road Network (OSM)", "group": "Infrastructure", "geometry": "LineString", "color": "#475569"},
    {"id": "schools", "name": "Schools & Education", "group": "Facilities", "geometry": "Point/Polygon", "color": "#3b82f6"},
    {"id": "hospitals", "name": "Hospitals & Clinics", "group": "Facilities", "geometry": "Point/Polygon", "color": "#ec4899"},
    {"id": "parks", "name": "Existing Parks & Green", "group": "Green Space", "geometry": "Point/Polygon", "color": "#22c55e"},
    {"id": "facilities", "name": "Public Facilities", "group": "Facilities", "geometry": "Point/Polygon", "color": "#14b8a6"},
]


@router.get("")
def list_layers() -> dict[str, Any]:
    out = []
    for item in LAYER_CATALOG:
        gj = store.get_layer_geojson(item["id"])
        out.append({**item, "feature_count": len(gj.get("features", []))})
    return {"layers": out}


@router.get("/{layer_name}")
def get_layer(layer_name: str) -> dict[str, Any]:
    return store.get_layer_geojson(layer_name)
