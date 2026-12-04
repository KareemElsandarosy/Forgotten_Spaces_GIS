"""Comprehensive API & GIS Engine Test Suite for Forgotten Spaces."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.services.fspi_engine import compute_fspi_batch
from app.services.suitability_engine import compute_ahp_weights

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_dashboard_overview_real_data():
    r = client.get("/api/dashboard/overview")
    assert r.status_code == 200
    data = r.json()
    assert data["study_area"] == "New Damietta City, Egypt"
    assert data["kpis"]["total_identified_spaces"] > 0
    assert data["data_counts"]["buildings"] == 909
    assert data["data_counts"]["roads"] == 4957
    assert data["data_counts"]["landuse_polygons"] == 128


def test_spaces_and_detail():
    r = client.get("/api/spaces")
    assert r.status_code == 200
    spaces = r.json()["spaces"]
    assert len(spaces) > 0
    first_id = spaces[0]["id"]
    detail = client.get(f"/api/spaces/{first_id}")
    assert detail.status_code == 200
    assert "suitability" in detail.json()
    assert len(detail.json()["suitability"]["alternatives"]) == 6


def test_layers_geojson():
    r = client.get("/api/layers/forgotten_spaces")
    assert r.status_code == 200
    gj = r.json()
    assert gj["type"] == "FeatureCollection"
    assert len(gj["features"]) > 0


def test_buffer_and_hotspot_analysis():
    buf = client.post("/api/analysis/buffer", json={"target_layer": "forgotten_spaces", "distance_m": 300, "dissolve": True})
    assert buf.status_code == 200
    assert buf.json()["stats"]["buffer_area_sqm"] > 0

    hs = client.post("/api/analysis/hotspot", json={"metric": "fspi", "bandwidth_m": 1000})
    assert hs.status_code == 200
    assert hs.json()["status"] in ("success", "insufficient_data")


def test_ahp_consistency_ratio():
    # Consistent matrix
    res_ok = compute_ahp_weights(
        [[1, 3, 5], [1 / 3, 1, 3], [1 / 5, 1 / 3, 1]],
        ["green_deficiency", "pop_density", "accessibility"],
    )
    assert res_ok["is_consistent"] is True
    assert res_ok["consistency_ratio"] <= 0.10

    # Inconsistent matrix
    res_bad = compute_ahp_weights(
        [[1, 9, 1 / 9], [1 / 9, 1, 9], [9, 1 / 9, 1]],
        ["a", "b", "c"],
    )
    assert res_bad["is_consistent"] is False
    assert res_bad["warning"] is not None


def test_fspi_reproducibility():
    r1 = client.get("/api/fspi").json()["rankings"]
    r2 = client.get("/api/fspi").json()["rankings"]
    assert [x["total_score"] for x in r1] == [x["total_score"] for x in r2]


def test_scenarios_and_reports():
    sc = client.get("/api/scenarios")
    assert sc.status_code == 200
    assert len(sc.json()["scenarios"]) >= 3

    csv_r = client.get("/api/reports/csv")
    assert csv_r.status_code == 200
    assert "space_code" in csv_r.text

    pdf_r = client.get("/api/reports/pdf")
    assert pdf_r.status_code == 200
    assert pdf_r.content[:4] == b"%PDF"


def test_qgis_status_endpoint():
    r = client.get("/api/qgis/status")
    assert r.status_code == 200
    assert "connected" in r.json()
