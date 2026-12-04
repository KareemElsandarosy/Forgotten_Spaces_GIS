"""Overview Dashboard Router - All statistics computed from real spatial store data."""

from __future__ import annotations

from collections import Counter
from typing import Any

from fastapi import APIRouter
from shapely.geometry import shape

from app.services.analysis_engine import to_utm
from app.services.spatial_store import store

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/overview")
def get_dashboard_overview() -> dict[str, Any]:
    spaces = store.get_spaces()
    total_spaces = len(spaces)
    total_area_sqm = round(sum(float(s.get("area_sqm") or 0.0) for s in spaces), 1)

    high_cnt = sum(1 for s in spaces if (s.get("fspi") or {}).get("priority_class") == "High")
    med_cnt = sum(1 for s in spaces if (s.get("fspi") or {}).get("priority_class") == "Medium")
    low_cnt = sum(1 for s in spaces if (s.get("fspi") or {}).get("priority_class") == "Low")
    pop_served = sum(int(s.get("estimated_pop_served") or 0) for s in spaces)

    existing_green_sqm = 0.0
    for pf in store.parks_gj.get("features", []):
        g = shape(pf["geometry"])
        if g.geom_type in ("Polygon", "MultiPolygon"):
            existing_green_sqm += float(to_utm(g).area)

    potential_green_sqm = sum(
        float(s.get("area_sqm") or 0.0)
        for s in spaces
        if s.get("recommended_use") in ("Public Park", "Community Garden", "Children Playground")
    )

    # Land-use distribution from real QGIS landuse layer
    lu_counts = Counter(
        f.get("properties", {}).get("landuse") or "unknown"
        for f in store.landuse_gj.get("features", [])
    )
    landuse_distribution = [{"name": k, "count": v} for k, v in lu_counts.most_common()]

    # Space type & priority distributions
    type_counts = Counter(s.get("space_type", "unknown") for s in spaces)
    space_type_distribution = [{"name": k.replace("_", " ").title(), "count": v} for k, v in type_counts.items()]

    priority_distribution = [
        {"name": "High Priority", "count": high_cnt},
        {"name": "Medium Priority", "count": med_cnt},
        {"name": "Low Priority", "count": low_cnt},
    ]

    # Recommended use distribution
    rec_counts = Counter(s.get("recommended_use") or "Unassigned" for s in spaces)
    recommended_distribution = [{"name": k, "count": v} for k, v in rec_counts.most_common()]

    # Neighborhood comparison
    neigh_map: dict[str, dict[str, Any]] = {}
    for s in spaces:
        nb = s.get("neighborhood") or "New Damietta Urban Zone"
        if nb not in neigh_map:
            neigh_map[nb] = {"neighborhood": nb, "spaces": 0, "area_sqm": 0.0, "avg_fspi": 0.0, "fspi_sum": 0.0}
        neigh_map[nb]["spaces"] += 1
        neigh_map[nb]["area_sqm"] += float(s.get("area_sqm") or 0.0)
        neigh_map[nb]["fspi_sum"] += float((s.get("fspi") or {}).get("total_score") or 0.0)
    neighborhood_comparison = []
    for v in neigh_map.values():
        v["area_sqm"] = round(v["area_sqm"], 1)
        v["avg_fspi"] = round(v["fspi_sum"] / v["spaces"], 1) if v["spaces"] else 0.0
        del v["fspi_sum"]
        neighborhood_comparison.append(v)

    return {
        "study_area": "New Damietta City, Egypt",
        "kpis": {
            "total_identified_spaces": total_spaces,
            "total_vacant_underutilized_area_sqm": total_area_sqm,
            "high_priority_spaces": high_cnt,
            "medium_priority_spaces": med_cnt,
            "low_priority_spaces": low_cnt,
            "population_potentially_served": pop_served,
            "total_existing_green_space_sqm": round(existing_green_sqm, 1),
            "potential_additional_green_space_sqm": round(potential_green_sqm, 1),
        },
        "charts": {
            "landuse_distribution": landuse_distribution,
            "space_type_distribution": space_type_distribution,
            "priority_distribution": priority_distribution,
            "recommended_distribution": recommended_distribution,
            "neighborhood_comparison": neighborhood_comparison,
        },
        "data_counts": {
            "buildings": len(store.buildings_gj.get("features", [])),
            "roads": len(store.roads_gj.get("features", [])),
            "landuse_polygons": len(store.landuse_gj.get("features", [])),
            "schools": len(store.schools_gj.get("features", [])),
            "hospitals": len(store.hospitals_gj.get("features", [])),
            "parks": len(store.parks_gj.get("features", [])),
        },
    }
