"""Scenario Planning, Reports & Data Management Routers."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel
from shapely.geometry import shape

from app.services.report_generator import generate_csv_report, generate_pdf_report
from app.services.scenario_engine import build_default_scenarios, evaluate_scenario
from app.services.spatial_store import RAW_DIR, store

scenarios_router = APIRouter(prefix="/api/scenarios", tags=["Scenario Planning"])
reports_router = APIRouter(prefix="/api/reports", tags=["Reports & Exports"])
data_router = APIRouter(prefix="/api/data", tags=["Data Management"])


class ScenarioCreateRequest(BaseModel):
    name: str
    description: str = ""
    allocations: dict[str, str]


@scenarios_router.get("")
def list_scenarios() -> dict[str, Any]:
    spaces = store.get_spaces()
    defaults = build_default_scenarios(spaces)
    custom = store.state.get("scenarios", [])
    return {"scenarios": defaults + custom}


@scenarios_router.post("")
def create_scenario(req: ScenarioCreateRequest) -> dict[str, Any]:
    spaces = store.get_spaces()
    res = evaluate_scenario(req.name, req.description, spaces, req.allocations)
    store.state.setdefault("scenarios", []).append(res)
    store._save_state()
    return res


@reports_router.get("/csv")
def export_csv() -> Response:
    spaces = store.get_spaces()
    data = generate_csv_report(spaces)
    return Response(
        content=data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=forgotten_spaces_new_damietta.csv"},
    )


@reports_router.get("/geojson")
def export_geojson() -> Response:
    gj = store.get_layer_geojson("forgotten_spaces")
    return Response(
        content=json.dumps(gj, indent=2, ensure_ascii=False),
        media_type="application/geo+json",
        headers={"Content-Disposition": "attachment; filename=forgotten_spaces_new_damietta.geojson"},
    )


@reports_router.get("/pdf")
def export_pdf(title: str = "City-Wide Forgotten Spaces Assessment — New Damietta") -> Response:
    spaces = store.get_spaces()
    pdf_bytes = generate_pdf_report(title, spaces, store.state.get("data_sources", []))
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=forgotten_spaces_report.pdf"},
    )


@data_router.get("/sources")
def list_data_sources() -> dict[str, Any]:
    return {
        "data_sources": store.state.get("data_sources", []),
        "processing_history": store.state.get("processing_history", []),
    }


@data_router.post("/upload-geojson")
async def upload_geojson(file: UploadFile = File(...), dataset_name: str = "Uploaded Layer") -> dict[str, Any]:
    raw = await file.read()
    try:
        gj = json.loads(raw.decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid JSON/GeoJSON file: {exc}") from exc

    if gj.get("type") != "FeatureCollection" or not isinstance(gj.get("features"), list):
        raise HTTPException(status_code=400, detail="GeoJSON must be a FeatureCollection with a features array.")

    valid_count = 0
    invalid_reasons: list[str] = []
    for idx, feat in enumerate(gj["features"]):
        try:
            g = shape(feat["geometry"])
            if not g.is_valid:
                invalid_reasons.append(f"Feature {idx}: self-intersection or invalid geometry")
            else:
                valid_count += 1
        except Exception as exc:
            invalid_reasons.append(f"Feature {idx}: {exc}")

    safe_name = (file.filename or "uploaded.geojson").replace("/", "_")
    out_path = RAW_DIR / safe_name
    out_path.write_bytes(raw)

    ds_id = len(store.state.get("data_sources", [])) + 1
    meta = {
        "id": ds_id,
        "name": dataset_name,
        "source_type": "Uploaded GeoJSON",
        "provider": "User Upload",
        "acquisition_date": "2026-12-04",
        "geographic_coverage": "New Damietta / Custom",
        "resolution_or_scale": "Vector",
        "license": "User Provided",
        "crs": "EPSG:4326",
        "limitations": f"{len(invalid_reasons)} invalid features flagged during geometry check." if invalid_reasons else "All geometries valid.",
        "record_count": len(gj["features"]),
    }
    store.state.setdefault("data_sources", []).append(meta)
    store._save_state()

    return {
        "status": "imported",
        "dataset": meta,
        "total_features": len(gj["features"]),
        "valid_features": valid_count,
        "invalid_features": invalid_reasons[:20],
    }
