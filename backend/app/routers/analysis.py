"""Advanced Geospatial Analysis Center Router (Buffer, Proximity, Accessibility, Network, Hotspot Gi*, Equity)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel
from shapely.geometry import shape

from app.services.analysis_engine import (
    compute_getis_ord_gi_star,
    run_buffer_analysis,
)
from app.services.spatial_store import store

router = APIRouter(prefix="/api/analysis", tags=["Spatial Analysis"])


class BufferRequest(BaseModel):
    target_layer: str = "parks"  # parks, schools, hospitals, roads, forgotten_spaces
    distance_m: float = 400.0
    dissolve: bool = True


class HotspotRequest(BaseModel):
    metric: str = "fspi"  # fspi, area_sqm, nearest_park_m
    bandwidth_m: float = 900.0


@router.post("/buffer")
def execute_buffer(req: BufferRequest) -> dict[str, Any]:
    gj = store.get_layer_geojson(req.target_layer)
    boundary = None
    if store.boundary_gj.get("features"):
        boundary = shape(store.boundary_gj["features"][0]["geometry"])
    res = run_buffer_analysis(gj.get("features", []), req.distance_m, req.dissolve, boundary)
    store.log_processing(
        job_name=f"Buffer Analysis ({req.target_layer}, {req.distance_m}m)",
        engine="shapely_pyproj_utm36n",
        status="success",
        params=req.model_dump(),
        summary=res["stats"],
    )
    return res


@router.get("/accessibility")
def green_space_accessibility(threshold_m: float = 400.0) -> dict[str, Any]:
    """Compare Euclidean distance vs. Road-Network walking distance to existing parks."""
    spaces = store.get_spaces()
    served = []
    underserved = []
    for s in spaces:
        euc = s.get("nearest_park_m")
        net = s.get("network_walk_park_m")
        effective = net if net is not None else euc
        row = {
            "space_code": s["space_code"],
            "name": s["name"],
            "neighborhood": s.get("neighborhood"),
            "euclidean_park_m": euc,
            "network_walk_park_m": net,
            "pop_density_sqkm": s.get("pop_density_sqkm"),
            "estimated_pop_served": s.get("estimated_pop_served"),
            "status": "Served" if (effective is not None and effective <= threshold_m) else "Underserved",
        }
        if row["status"] == "Served":
            served.append(row)
        else:
            underserved.append(row)

    return {
        "threshold_m": threshold_m,
        "methodology_note": (
            "Euclidean (straight-line) distance and NetworkX shortest-path walking distance "
            "along OSM roads (EPSG:32636) are reported separately and never conflated."
        ),
        "served_count": len(served),
        "underserved_count": len(underserved),
        "items": served + underserved,
    }


@router.post("/hotspot")
def execute_hotspot(req: HotspotRequest) -> dict[str, Any]:
    spaces = store.get_spaces()
    pts = []
    for s in spaces:
        if req.metric == "fspi":
            val = float((s.get("fspi") or {}).get("total_score") or 0.0)
        elif req.metric == "area_sqm":
            val = float(s.get("area_sqm") or 0.0)
        else:
            val = float(s.get("nearest_park_m") or 0.0)
        pts.append(
            {
                "space_code": s["space_code"],
                "name": s["name"],
                "lon": s["centroid_lon"],
                "lat": s["centroid_lat"],
                "value": val,
            }
        )
    return compute_getis_ord_gi_star(pts, bandwidth_m=req.bandwidth_m)


@router.get("/environmental-equity")
def environmental_equity() -> dict[str, Any]:
    """Compare green-space access and population demand across neighborhoods."""
    spaces = store.get_spaces()
    by_nb: dict[str, list[dict[str, Any]]] = {}
    for s in spaces:
        nb = s.get("neighborhood") or "New Damietta Urban Zone"
        by_nb.setdefault(nb, []).append(s)

    summary = []
    for nb, items in by_nb.items():
        avg_pop = round(sum(float(x.get("pop_density_sqkm") or 0) for x in items) / len(items), 0)
        park_dists = [float(x["nearest_park_m"]) for x in items if x.get("nearest_park_m") is not None]
        avg_park_d = round(sum(park_dists) / len(park_dists), 1) if park_dists else None
        avg_fspi = round(sum(float((x.get("fspi") or {}).get("total_score") or 0) for x in items) / len(items), 1)
        summary.append(
            {
                "neighborhood": nb,
                "candidate_spaces": len(items),
                "total_area_sqm": round(sum(float(x.get("area_sqm") or 0) for x in items), 1),
                "avg_pop_density_sqkm": avg_pop,
                "avg_nearest_park_m": avg_park_d,
                "avg_fspi": avg_fspi,
            }
        )
    return {
        "denominator_documentation": (
            "Population density is estimated per 400m building-footprint buffer around each space "
            "(OSM buildings proxy, pending official CAPMAS census block microdata)."
        ),
        "neighborhoods": summary,
    }
