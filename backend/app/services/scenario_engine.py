"""What-If Scenario Planning Engine for Forgotten Spaces."""

from __future__ import annotations

from typing import Any


SCENARIO_ASSUMPTIONS = (
    "Scenario metrics are modeled planning estimates based on parcel area, local population density, "
    "and standard urban green-space ratios (WHO 9 m2/person benchmark). They represent hypothetical "
    "redevelopment outcomes, not observed post-construction impacts."
)


def evaluate_scenario(
    name: str,
    description: str,
    spaces: list[dict[str, Any]],
    allocations: dict[str, str],  # space_code -> land_use_option
) -> dict[str, Any]:
    """Compute comparative urban impact metrics for a redevelopment scenario."""
    selected = [s for s in spaces if s["space_code"] in allocations]
    total_area_sqm = sum(float(s.get("area_sqm") or 0.0) for s in selected)
    green_area_sqm = sum(
        float(s.get("area_sqm") or 0.0)
        for s in selected
        if allocations[s["space_code"]] in ("Public Park", "Community Garden", "Children Playground")
    )
    pop_served = sum(int(s.get("estimated_pop_served") or 0) for s in selected)
    avg_fspi = (
        round(sum(float(s["fspi"]["total_score"]) for s in selected if s.get("fspi")) / len(selected), 1)
        if selected
        else 0.0
    )

    # Modeled environmental & social estimates
    estimated_cooling_c = round(min(2.8, (green_area_sqm / 25000.0) * 1.4), 2) if green_area_sqm > 0 else 0.0
    who_residents_benchmark = int(round(green_area_sqm / 9.0))
    underserved_reached = sum(
        int((s.get("estimated_pop_served") or 0) * 0.65)
        for s in selected
        if (s.get("nearest_park_m") or 600) > 400
    )

    use_breakdown: dict[str, int] = {}
    for code, use in allocations.items():
        use_breakdown[use] = use_breakdown.get(use, 0) + 1

    return {
        "name": name,
        "description": description,
        "selected_spaces_count": len(selected),
        "total_developed_area_sqm": round(total_area_sqm, 1),
        "new_green_space_sqm": round(green_area_sqm, 1),
        "potential_population_served": pop_served,
        "underserved_residents_reached": underserved_reached,
        "who_9sqm_capacity_residents": who_residents_benchmark,
        "estimated_microclimate_cooling_c": estimated_cooling_c,
        "average_fspi_addressed": avg_fspi,
        "land_use_breakdown": use_breakdown,
        "assumptions": SCENARIO_ASSUMPTIONS,
    }


def build_default_scenarios(spaces: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not spaces:
        return []
    top_spaces = sorted(spaces, key=lambda s: (s.get("fspi") or {}).get("total_score", 0), reverse=True)[:8]

    scen_a_alloc = {s["space_code"]: "Public Park" for s in top_spaces}
    scen_b_alloc = {s["space_code"]: "Sports Facility" for s in top_spaces}
    scen_c_alloc = {s["space_code"]: s.get("recommended_use") or "Public Park" for s in top_spaces}

    return [
        evaluate_scenario(
            "Scenario A: Green Network Expansion",
            "Convert top 8 priority forgotten spaces into Public Parks to maximize green equity.",
            spaces,
            scen_a_alloc,
        ),
        evaluate_scenario(
            "Scenario B: Youth & Sports Corridors",
            "Convert top 8 priority forgotten spaces into Sports Facilities.",
            spaces,
            scen_b_alloc,
        ),
        evaluate_scenario(
            "Scenario C: Suitability-Optimal Mixed Reuse",
            "Assign each space its highest-scoring suitability alternative (Parks, Gardens, Sports, Playgrounds, Centers).",
            spaces,
            scen_c_alloc,
        ),
    ]
