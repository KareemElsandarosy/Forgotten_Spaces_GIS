"""Forgotten Spaces Inventory, Digitization, Verification & Suitability Router."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.spatial_store import store
from app.services.suitability_engine import evaluate_space_suitability, run_sensitivity_analysis

router = APIRouter(prefix="/api/spaces", tags=["Forgotten Spaces"])


class SpaceCreate(BaseModel):
    name: str
    neighborhood: str = "New Damietta"
    space_type: str = "vacant_land"
    verification_status: str = "unverified"
    notes: str = ""
    geometry: dict[str, Any]


class SpaceUpdate(BaseModel):
    name: str | None = None
    neighborhood: str | None = None
    space_type: str | None = None
    verification_status: str | None = None
    notes: str | None = None
    reviewer_name: str = "GIS Analyst"
    ndvi_mean: float | None = None
    lst_celsius: float | None = None
    geometry: dict[str, Any] | None = None


@router.get("")
def list_spaces(
    space_type: str | None = None,
    priority: str | None = None,
    verification_status: str | None = None,
    search: str | None = None,
) -> dict[str, Any]:
    items = store.get_spaces()
    if space_type:
        items = [s for s in items if s.get("space_type") == space_type]
    if priority:
        items = [s for s in items if (s.get("fspi") or {}).get("priority_class") == priority]
    if verification_status:
        items = [s for s in items if s.get("verification_status") == verification_status]
    if search:
        q = search.lower()
        items = [
            s
            for s in items
            if q in (s.get("name") or "").lower()
            or q in (s.get("space_code") or "").lower()
            or q in (s.get("neighborhood") or "").lower()
        ]
    return {"total": len(items), "spaces": items}


@router.post("")
def create_space(payload: SpaceCreate) -> dict[str, Any]:
    return store.create_space(payload.model_dump())


@router.get("/{space_id}")
def get_space_detail(space_id: int) -> dict[str, Any]:
    space = store.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="Forgotten space not found")
    suitability = evaluate_space_suitability(space)
    verifications = [v for v in store.state.get("verifications", []) if v.get("space_id") == space_id]
    return {
        "space": space,
        "suitability": suitability,
        "verifications": verifications,
    }


@router.patch("/{space_id}")
def update_space_detail(space_id: int, payload: SpaceUpdate) -> dict[str, Any]:
    updated = store.update_space(space_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Forgotten space not found")
    return updated


@router.get("/{space_id}/suitability")
def get_space_suitability(space_id: int) -> dict[str, Any]:
    space = store.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="Forgotten space not found")
    return evaluate_space_suitability(space)


@router.get("/{space_id}/sensitivity")
def get_space_sensitivity(space_id: int, target_option: str = "Public Park") -> dict[str, Any]:
    space = store.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="Forgotten space not found")
    return run_sensitivity_analysis(space, target_option)
