"""Multi-Criteria Suitability Analysis Engine (WLC, AHP + Consistency Ratio, Sensitivity).

Evaluates each forgotten space for 6 alternative urban reuses:
- Public Park
- Community Garden
- Sports Facility
- Children Playground
- Community Center
- Public Parking
"""

from __future__ import annotations

import math
from typing import Any

import numpy as np


LAND_USE_OPTIONS = [
    "Public Park",
    "Community Garden",
    "Sports Facility",
    "Children Playground",
    "Community Center",
    "Public Parking",
]

# Criteria weights per land use (documented urban-planning rationale; editable by analyst)
DEFAULT_SUITABILITY_WEIGHTS: dict[str, dict[str, float]] = {
    "Public Park": {
        "green_deficiency": 0.28,
        "pop_density": 0.22,
        "residential_proximity": 0.18,
        "land_area": 0.14,
        "accessibility": 0.10,
        "environmental_need": 0.08,
    },
    "Community Garden": {
        "green_deficiency": 0.24,
        "pop_density": 0.20,
        "residential_proximity": 0.24,
        "land_area": 0.10,
        "accessibility": 0.10,
        "environmental_need": 0.12,
    },
    "Sports Facility": {
        "green_deficiency": 0.14,
        "pop_density": 0.22,
        "residential_proximity": 0.14,
        "land_area": 0.26,
        "accessibility": 0.18,
        "school_proximity": 0.06,
    },
    "Children Playground": {
        "green_deficiency": 0.22,
        "pop_density": 0.20,
        "residential_proximity": 0.26,
        "land_area": 0.08,
        "accessibility": 0.10,
        "school_proximity": 0.14,
    },
    "Community Center": {
        "green_deficiency": 0.08,
        "pop_density": 0.26,
        "residential_proximity": 0.22,
        "land_area": 0.14,
        "accessibility": 0.22,
        "school_proximity": 0.08,
    },
    "Public Parking": {
        "green_deficiency": 0.04,
        "pop_density": 0.22,
        "residential_proximity": 0.14,
        "land_area": 0.18,
        "accessibility": 0.34,
        "environmental_need": 0.08,
    },
}

# Saaty Random Consistency Index (RI) for n = 1..10
SAATY_RI = {1: 0.0, 2: 0.0, 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45, 10: 1.49}


def compute_ahp_weights(pairwise_matrix: list[list[float]], criteria_names: list[str]) -> dict[str, Any]:
    """Compute AHP priority weights, lambda_max, CI, and Consistency Ratio (CR)."""
    mat = np.array(pairwise_matrix, dtype=float)
    n = mat.shape[0]
    if n != mat.shape[1] or n != len(criteria_names):
        raise ValueError("Pairwise matrix dimensions must match criteria_names length.")
    if n < 2:
        raise ValueError("AHP requires at least 2 criteria.")

    col_sums = mat.sum(axis=0)
    norm_mat = mat / col_sums
    weights = norm_mat.mean(axis=1)

    weighted_sum = mat @ weights
    lambda_max = float(np.mean(weighted_sum / weights))
    ci = (lambda_max - n) / (n - 1) if n > 1 else 0.0
    ri = SAATY_RI.get(n, 1.49)
    cr = ci / ri if ri > 0 else 0.0

    return {
        "weights": {name: round(float(w), 4) for name, w in zip(criteria_names, weights)},
        "lambda_max": round(lambda_max, 4),
        "consistency_index": round(ci, 4),
        "consistency_ratio": round(cr, 4),
        "is_consistent": cr <= 0.10,
        "warning": None if cr <= 0.10 else f"Inconsistent AHP judgments: CR={cr:.3f} > 0.10 threshold. Please revise pairwise comparisons.",
    }


def _clamp01(v: float) -> float:
    return max(0.0, min(1.0, v))


def _criterion_scores(space: dict[str, Any]) -> dict[str, float]:
    area = float(space.get("area_sqm") or 0.0)
    compactness = float(space.get("compactness_index") or 0.55)
    park_d = float(space.get("nearest_park_m") or 500.0)
    road_d = float(space.get("nearest_road_m") or 80.0)
    res_d = float(space.get("nearest_residential_m") or 120.0)
    school_d = float(space.get("nearest_school_m") or 600.0)
    pop = float(space.get("pop_density_sqkm") or 8500.0)
    ndvi = float(space.get("ndvi_mean") if space.get("ndvi_mean") is not None else 0.12)

    return {
        "green_deficiency": _clamp01(park_d / 900.0) * 100.0,
        "pop_density": _clamp01(pop / 18000.0) * 100.0,
        "residential_proximity": _clamp01(1.0 - res_d / 500.0) * 100.0,
        "land_area": (_clamp01(area / 12000.0) * 0.75 + _clamp01(compactness) * 0.25) * 100.0,
        "accessibility": _clamp01(1.0 - road_d / 250.0) * 100.0,
        "school_proximity": _clamp01(1.0 - school_d / 1000.0) * 100.0,
        "environmental_need": _clamp01(1.0 - (ndvi + 0.1) / 0.7) * 100.0,
    }


def evaluate_space_suitability(
    space: dict[str, Any],
    custom_weights: dict[str, dict[str, float]] | None = None,
) -> dict[str, Any]:
    """Evaluate all 6 alternative land uses for a single forgotten space using WLC."""
    c_scores = _criterion_scores(space)
    area = float(space.get("area_sqm") or 0.0)

    options_out: list[dict[str, Any]] = []
    for option in LAND_USE_OPTIONS:
        w_map = dict(DEFAULT_SUITABILITY_WEIGHTS[option])
        if custom_weights and option in custom_weights:
            for k, v in custom_weights[option].items():
                if k in w_map and v >= 0:
                    w_map[k] = float(v)
        w_sum = sum(w_map.values()) or 1.0
        w_norm = {k: v / w_sum for k, v in w_map.items()}

        raw_score = sum(w_norm[k] * c_scores.get(k, 50.0) for k in w_norm)

        # Realistic physical area feasibility adjustment
        if option == "Sports Facility" and area < 1500:
            raw_score *= 0.65
        elif option == "Public Park" and area < 600:
            raw_score *= 0.75
        elif option == "Children Playground" and 350 <= area <= 4500:
            raw_score = min(100.0, raw_score * 1.06)

        score = round(min(100.0, max(0.0, raw_score)), 1)
        if score >= 75:
            suit_class = "Highly Suitable"
        elif score >= 55:
            suit_class = "Moderately Suitable"
        else:
            suit_class = "Low Suitability"

        breakdown = {
            k: {
                "criterion_score": round(c_scores.get(k, 50.0), 1),
                "weight": round(w_norm[k], 3),
                "weighted_contribution": round(w_norm[k] * c_scores.get(k, 50.0), 2),
            }
            for k in w_norm
        }

        top_factor = max(breakdown.items(), key=lambda kv: kv[1]["weighted_contribution"])[0]
        options_out.append(
            {
                "land_use_option": option,
                "score": score,
                "suitability_class": suit_class,
                "method": "WLC",
                "weights": {k: round(v, 3) for k, v in w_norm.items()},
                "criterion_breakdown": breakdown,
                "explanation": f"{option} scored {score}/100 ({suit_class}), driven primarily by {top_factor.replace('_', ' ')}.",
            }
        )

    options_out.sort(key=lambda x: x["score"], reverse=True)
    best = options_out[0]
    runner_up = options_out[1]
    margin = round(best["score"] - runner_up["score"], 1)

    return {
        "space_id": space["id"],
        "space_code": space["space_code"],
        "name": space["name"],
        "recommended_use": best["land_use_option"],
        "recommendation_rationale": (
            f"{best['land_use_option']} ({best['score']}/100) is preferred over "
            f"{runner_up['land_use_option']} ({runner_up['score']}/100) by +{margin} points "
            f"given parcel area ({area:,.0f} m2), residential proximity, and green-space gap."
        ),
        "alternatives": options_out,
    }


def run_sensitivity_analysis(space: dict[str, Any], target_option: str = "Public Park") -> dict[str, Any]:
    """One-at-a-time +/-20% weight perturbation sensitivity analysis."""
    base = evaluate_space_suitability(space)
    base_score = next(a["score"] for a in base["alternatives"] if a["land_use_option"] == target_option)
    base_weights = DEFAULT_SUITABILITY_WEIGHTS[target_option]

    sensitivities: list[dict[str, Any]] = []
    for crit, w in base_weights.items():
        low_w = dict(base_weights)
        low_w[crit] = w * 0.8
        high_w = dict(base_weights)
        high_w[crit] = w * 1.2

        low_res = evaluate_space_suitability(space, {target_option: low_w})
        high_res = evaluate_space_suitability(space, {target_option: high_w})

        low_s = next(a["score"] for a in low_res["alternatives"] if a["land_use_option"] == target_option)
        high_s = next(a["score"] for a in high_res["alternatives"] if a["land_use_option"] == target_option)

        sensitivities.append(
            {
                "criterion": crit,
                "base_weight": w,
                "score_minus_20pct": low_s,
                "score_plus_20pct": high_s,
                "swing": round(abs(high_s - low_s), 2),
                "rank_changed": (low_res["recommended_use"] != base["recommended_use"])
                or (high_res["recommended_use"] != base["recommended_use"]),
            }
        )

    sensitivities.sort(key=lambda x: x["swing"], reverse=True)
    return {
        "space_code": space["space_code"],
        "target_option": target_option,
        "base_score": base_score,
        "base_recommended_use": base["recommended_use"],
        "criteria_sensitivity": sensitivities,
    }
