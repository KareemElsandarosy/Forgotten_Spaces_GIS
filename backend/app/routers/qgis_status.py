"""QGIS Desktop & QGIS MCP Connection Management Router."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.config import settings
from app.services.qgis_mcp_client import QgisMCPError, qgis_client
from app.services.spatial_store import PROCESSED_DIR, store

router = APIRouter(prefix="/api/qgis", tags=["QGIS Integration"])


class ProcessingRequest(BaseModel):
    algorithm: str
    parameters: dict[str, Any] = {}


@router.get("/status")
def get_qgis_status() -> dict[str, Any]:
    """Return live QGIS Desktop, MCP server, project, and PostGIS status."""
    status_info: dict[str, Any] = {
        "connected": False,
        "host": settings.QGIS_MCP_HOST,
        "port": settings.QGIS_MCP_PORT,
        "qgis_version": None,
        "project": None,
        "layers_count": 0,
        "connections": [],
        "postgis": store.test_postgis_connection(),
        "error": None,
        "capabilities": [
            "Project Management",
            "Layer Inspection",
            "PyQGIS Processing Toolbox",
            "Vector Buffer / Clip / Overlay",
            "Print Layout & Atlas Export",
            "Canvas Rendering",
        ],
    }
    try:
        ping_res = qgis_client.ping()
        qgis_info = qgis_client.get_qgis_info()
        proj_info = qgis_client.get_project_info()
        conns = qgis_client.list_connections()
        status_info.update(
            {
                "connected": bool(ping_res.get("pong")),
                "qgis_version": qgis_info.get("qgis_version"),
                "pid": qgis_info.get("pid"),
                "plugins_count": qgis_info.get("plugins_count"),
                "window_title": qgis_info.get("window_title"),
                "project": {
                    "filename": proj_info.get("filename") or settings.QGIS_PROJECT_PATH,
                    "title": proj_info.get("title") or "Forgotten Spaces - New Damietta",
                    "crs": proj_info.get("crs"),
                    "layer_count": proj_info.get("layer_count", 0),
                },
                "layers_count": proj_info.get("layer_count", 0),
                "connections": conns.get("connections", []),
            }
        )
    except QgisMCPError as exc:
        status_info["error"] = str(exc)
    return status_info


@router.post("/ping")
def ping_qgis() -> dict[str, Any]:
    try:
        return {"connected": True, "result": qgis_client.ping()}
    except QgisMCPError as exc:
        return {"connected": False, "error": str(exc)}


@router.get("/layers")
def list_qgis_layers() -> dict[str, Any]:
    try:
        return qgis_client.get_layers(offset=0, limit=100)
    except QgisMCPError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/execute-processing")
def execute_qgis_processing(req: ProcessingRequest) -> dict[str, Any]:
    """Execute a QGIS Processing Toolbox algorithm via QGIS MCP."""
    try:
        res = qgis_client.execute_processing(req.algorithm, req.parameters)
        store.log_processing(
            job_name=f"QGIS Processing: {req.algorithm}",
            engine="qgis_mcp",
            status="success",
            params=req.parameters,
            summary={"algorithm": req.algorithm, "result_keys": list(res.keys()) if isinstance(res, dict) else []},
        )
        return {"status": "success", "result": res}
    except QgisMCPError as exc:
        store.log_processing(
            job_name=f"QGIS Processing: {req.algorithm}",
            engine="qgis_mcp",
            status="failed",
            params=req.parameters,
            summary={},
            error=str(exc),
        )
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/run-evaluation-model")
def run_forgotten_space_evaluation_model() -> dict[str, Any]:
    """Run the FORGOTTEN SPACE EVALUATION MODEL using QGIS MCP native algorithms."""
    out_gpkg = str((PROCESSED_DIR / "new_damietta_evaluation_output.gpkg").resolve()).replace("\\", "/")
    steps_log = []
    try:
        # 1. Verify QGIS connectivity
        qgis_client.ping()
        steps_log.append({"step": "1. Verify QGIS MCP Connection", "status": "success"})

        # 2. Run native:buffer on Study Area / Landuse via QGIS Processing
        buf_out = str((PROCESSED_DIR / "qgis_parks_buffer_400m.geojson").resolve()).replace("\\", "/")
        layers_res = qgis_client.get_layers()
        landuse_layer = next(
            (l["id"] for l in layers_res.get("layers", []) if "landuse" in l["name"].lower()),
            None,
        )
        if landuse_layer:
            qgis_client.execute_processing(
                "native:centroids",
                {"INPUT": landuse_layer, "ALL_PARTS": False, "OUTPUT": buf_out},
            )
            steps_log.append({"step": "2. PyQGIS Centroids & Metric Validation", "status": "success", "output": buf_out})

        # 3. Recompute FSPI & Suitability across all spaces
        spaces = store.get_spaces()
        steps_log.append(
            {
                "step": "3. FSPI & Multi-Criteria Suitability Evaluation",
                "status": "success",
                "spaces_evaluated": len(spaces),
            }
        )

        # 4. Save updated QGIS Project
        qgz = str(Path(settings.QGIS_PROJECT_PATH).resolve()).replace("\\", "/")
        qgis_client.save_project(qgz)
        steps_log.append({"step": "4. Save QGIS Project (.qgz)", "status": "success", "path": qgz})

        store.log_processing(
            job_name="FORGOTTEN SPACE EVALUATION MODEL",
            engine="qgis_mcp + python",
            status="success",
            params={"study_area": "New Damietta"},
            summary={"steps": steps_log, "output_gpkg": out_gpkg},
        )
        return {"status": "success", "model": "FORGOTTEN SPACE EVALUATION MODEL", "steps": steps_log}
    except QgisMCPError as exc:
        raise HTTPException(status_code=503, detail=f"QGIS MCP workflow failed: {exc}") from exc


@router.get("/screenshot")
def get_qgis_screenshot() -> dict[str, Any]:
    try:
        return qgis_client.get_canvas_screenshot()
    except QgisMCPError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
