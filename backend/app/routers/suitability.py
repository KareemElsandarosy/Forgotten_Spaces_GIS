"""Multi-Criteria Suitability, AHP Consistency & FSPI Priority Routers."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from app.services.fspi_engine import DEFAULT_FSPI_WEIGHTS, WEIGHT_RATIONALE, compute_fspi_batch
from app.services.spatial_store import store
from app.services.suitability_engine import (
    DEFAULT_SUITABILITY_WEIGHTS,
    LAND_USE_OPTIONS,
    compute_ahp_weights,
    evaluate_space_suitability,
)

suitability_router = APIRouter(prefix="/api/suitability", tags=["Suitability Analysis"])
fspi_router = APIRouter(prefix="/api/fspi", tags=["FSPI Priority"])


class AhpRequest(BaseModel):
    criteria_names: list[str]
    pairwise_matrix: list[list[float]]


class SuitabilityBatchRequest(BaseModel):
    custom_weights: dict[str, dict[str, float]] | None = None


class FspiWeightsRequest(BaseModel):
    weights: dict[str, float]


@suitability_router.get("/config")
def get_suitability_config() -> dict[str, Any]:
    return {
        "land_use_options": LAND_USE_OPTIONS,
        "default_weights": DEFAULT_SUITABILITY_WEIGHTS,
    }


@suitability_router.post("/evaluate")
def evaluate_all_spaces(req: SuitabilityBatchRequest) -> dict[str, Any]:
    spaces = store.get_spaces()
    results = [evaluate_space_suitability(s, req.custom_weights) for s in spaces]
    return {"total": len(results), "results": results}


@suitability_router.post("/ahp")
def calculate_ahp(req: AhpRequest) -> dict[str, Any]:
    return compute_ahp_weights(req.pairwise_matrix, req.criteria_names)


@fspi_router.get("")
def get_fspi_ranking() -> dict[str, Any]:
    spaces = store.state.get("spaces", [])
    weights = store.state.get("fspi_weights") or DEFAULT_FSPI_WEIGHTS
    ranked = compute_fspi_batch(spaces, weights)
    return {
        "weights": weights,
        "default_weights": DEFAULT_FSPI_WEIGHTS,
        "rationale": WEIGHT_RATIONALE,
        "total": len(ranked),
        "rankings": ranked,
    }


@fspi_router.post("/weights")
def update_fspi_weights(req: FspiWeightsRequest) -> dict[str, Any]:
    store.state["fspi_weights"] = req.weights
    store._save_state()
    ranked = compute_fspi_batch(store.state.get("spaces", []), req.weights)
    return {"weights": ranked[0]["weights_json"] if ranked else req.weights, "rankings": ranked}
