"""Forgotten Space Priority Index (FSPI) Scoring Engine.

Transparent, reproducible 0-100 composite index ranking forgotten spaces by urgency
and potential public benefit. Default weights are initial illustrative values
and are fully configurable via API/UI.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


DEFAULT_FSPI_WEIGHTS: dict[str, float] = {
    "green_deficiency": 0.25,
    "pop_density": 0.20,
    "accessibility": 0.15,
    "land_area": 0.15,
    "residential_proximity": 0.15,
    "environmental_condition": 0.10,
}

WEIGHT_RATIONALE = (
    "Initial illustrative weights (not validated clinical/municipal standards): "
    "Green Space Deficiency (25%) and Population Density (20%) carry highest priority "
    "to target underserved high-demand neighborhoods; Accessibility, Land Area, and "
    "Residential Proximity (15% each) ensure feasible public reach; Environmental Condition "
    "(10%) captures vegetation/thermal stress where imagery is available."
)


def _clamp01(val: float) -> float:
    return max(0.0, min(1.0, val))


def _normalize_weights(weights: dict[str, float] | None) -> dict[str, float]:
    w = dict(DEFAULT_FSPI_WEIGHTS)
    if weights:
        for k, v in weights.items():
            if k in w and v >= 0:
                w[k] = float(v)
    total = sum(w.values())
    if total <= 0:
        return dict(DEFAULT_FSPI_WEIGHTS)
    return {k: round(v / total, 6) for k, v in w.items()}


def compute_fspi_batch(
    spaces: list[dict[str, Any]],
    weights: dict[str, float] | None = None,
) -> list[dict[str, Any]]:
    """Compute reproducible FSPI scores (0-100) for a list of forgotten space records."""
    if not spaces:
        return []

    w = _normalize_weights(weights)

    # Extract ranges for min-max normalization across the dataset
    areas = [float(s.get("area_sqm") or 0.0) for s in spaces]
    pops = [float(s.get("pop_density_sqkm") or 0.0) for s in spaces]
    park_dists = [float(s.get("nearest_park_m") or 600.0) for s in spaces]
    road_dists = [float(s.get("nearest_road_m") or 100.0) for s in spaces]
    res_dists = [float(s.get("nearest_residential_m") or 150.0) for s in spaces]

    max_area = max(areas) if max(areas) > 0 else 1.0
    min_area = min(areas)
    max_pop = max(pops) if max(pops) > 0 else 1.0
    min_pop = min(pops)
    max_park = max(park_dists) if max(park_dists) > 0 else 1.0
    min_park = min(park_dists)

    results: list[dict[str, Any]] = []
    for s in spaces:
        warnings: list[str] = []
        available_signals = 0
        total_signals = 6

        # 1. Green Space Deficiency (farther from existing park = higher deficiency = higher urgency)
        park_d = s.get("nearest_park_m")
        if park_d is not None:
            available_signals += 1
            if max_park > min_park:
                green_def = _clamp01((float(park_d) - min_park) / (max_park - min_park))
            else:
                green_def = _clamp01(float(park_d) / 1000.0)
        else:
            green_def = 0.6
            warnings.append("Missing nearest park distance; used conservative 0.60 fallback.")

        # 2. Population Density (higher density = higher public demand)
        pop = s.get("pop_density_sqkm")
        if pop is not None:
            available_signals += 1
            if max_pop > min_pop:
                pop_score = _clamp01((float(pop) - min_pop) / (max_pop - min_pop))
            else:
                pop_score = _clamp01(float(pop) / 15000.0)
        else:
            pop_score = 0.5
            warnings.append("Population density estimated from study-area zone average.")

        # 3. Accessibility (closer to road network = higher accessibility; undesirable-high inverted)
        road_d = s.get("nearest_road_m")
        if road_d is not None:
            available_signals += 1
            acc_score = _clamp01(1.0 - (float(road_d) / 300.0))
        else:
            acc_score = 0.5
            warnings.append("Missing nearest road distance.")

        # 4. Land Area (larger usable parcel up to 25,000 m2 = higher potential, min-max normalized)
        area = float(s.get("area_sqm") or 0.0)
        if area > 0:
            available_signals += 1
            if max_area > min_area:
                area_score = _clamp01((area - min_area) / (max_area - min_area))
            else:
                area_score = _clamp01(area / 10000.0)
        else:
            area_score = 0.0
            warnings.append("Zero or missing parcel area.")

        # 5. Proximity to Residential Areas (closer = higher score; undesirable-high inverted)
        res_d = s.get("nearest_residential_m")
        if res_d is not None:
            available_signals += 1
            res_score = _clamp01(1.0 - (float(res_d) / 500.0))
        else:
            res_score = 0.5
            warnings.append("Missing residential proximity measurement.")

        # 6. Environmental Condition (lower NDVI / higher thermal stress = higher intervention need)
        ndvi = s.get("ndvi_mean")
        lst = s.get("lst_celsius")
        if ndvi is not None:
            available_signals += 1
            # Low vegetation (NDVI near 0 or negative) -> high need for greening
            env_ndvi = _clamp01(1.0 - ((float(ndvi) + 0.1) / 0.7))
            if lst is not None:
                env_lst = _clamp01((float(lst) - 25.0) / 18.0)
                env_score = 0.6 * env_ndvi + 0.4 * env_lst
            else:
                env_score = env_ndvi
                warnings.append("LST thermal raster not loaded; environmental score uses NDVI proxy only.")
        else:
            env_score = 0.55
            warnings.append("Satellite NDVI/LST raster not loaded for this parcel; used baseline 0.55.")

        c_scores = {
            "green_deficiency_score": round(green_def * 100, 2),
            "pop_density_score": round(pop_score * 100, 2),
            "accessibility_score": round(acc_score * 100, 2),
            "land_area_score": round(area_score * 100, 2),
            "residential_proximity_score": round(res_score * 100, 2),
            "environmental_score": round(env_score * 100, 2),
        }

        total = (
            w["green_deficiency"] * c_scores["green_deficiency_score"]
            + w["pop_density"] * c_scores["pop_density_score"]
            + w["accessibility"] * c_scores["accessibility_score"]
            + w["land_area"] * c_scores["land_area_score"]
            + w["residential_proximity"] * c_scores["residential_proximity_score"]
            + w["environmental_condition"] * c_scores["environmental_score"]
        )
        total = round(total, 2)

        if total >= 70.0:
            p_class = "High"
        elif total >= 45.0:
            p_class = "Medium"
        else:
            p_class = "Low"

        confidence = round((available_signals / total_signals) * (0.85 if not warnings else 0.75), 2)

        top_driver = max(
            [
                ("Green Space Deficiency", w["green_deficiency"] * c_scores["green_deficiency_score"]),
                ("Population Density", w["pop_density"] * c_scores["pop_density_score"]),
                ("Accessibility", w["accessibility"] * c_scores["accessibility_score"]),
                ("Land Area", w["land_area"] * c_scores["land_area_score"]),
                ("Residential Proximity", w["residential_proximity"] * c_scores["residential_proximity_score"]),
                ("Environmental Condition", w["environmental_condition"] * c_scores["environmental_score"]),
            ],
            key=lambda x: x[1],
        )[0]

        explanation = (
            f"FSPI {total}/100 ({p_class} Priority). Primary driver: {top_driver}. "
            f"Distance to nearest park: {park_d:.0f}m; road: {road_d:.0f}m; "
            f"residential: {res_d:.0f}m; area: {area:,.0f} m2."
            if park_d is not None and road_d is not None and res_d is not None
            else f"FSPI {total}/100 ({p_class} Priority). Primary driver: {top_driver}."
        )

        results.append(
            {
                "space_id": s["id"],
                "space_code": s["space_code"],
                "name": s["name"],
                "neighborhood": s.get("neighborhood"),
                "total_score": total,
                "priority_class": p_class,
                **c_scores,
                "weights_json": w,
                "data_confidence": confidence,
                "missing_data_warnings": warnings,
                "explanation": explanation,
            }
        )

    results.sort(key=lambda r: r["total_score"], reverse=True)
    for idx, item in enumerate(results, start=1):
        item["rank_order"] = idx
    return results
