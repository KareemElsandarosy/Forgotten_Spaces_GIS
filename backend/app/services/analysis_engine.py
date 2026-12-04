"""Spatial Analysis Engine for Forgotten Spaces.

Performs real metric geospatial calculations using Shapely + PyProj (EPSG:32636 UTM Zone 36N
for New Damietta, Egypt), NetworkX (real road network shortest-path walking distance),
and SciPy/NumPy (Getis-Ord Gi* spatial hotspot statistics).
"""

from __future__ import annotations

import math
from typing import Any

import networkx as nx
import numpy as np
from pyproj import Transformer
from scipy import stats
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, mapping, shape
from shapely.ops import unary_union


# Metric CRS for New Damietta (31.68°E, 31.44°N -> UTM Zone 36N)
WGS84_TO_UTM = Transformer.from_crs("EPSG:4326", "EPSG:32636", always_xy=True)
UTM_TO_WGS84 = Transformer.from_crs("EPSG:32636", "EPSG:4326", always_xy=True)


def to_utm(geom):
    from shapely.ops import transform
    return transform(WGS84_TO_UTM.transform, geom)


def to_wgs84(geom):
    from shapely.ops import transform
    return transform(UTM_TO_WGS84.transform, geom)


def run_buffer_analysis(
    features_geojson: list[dict[str, Any]],
    distance_m: float,
    dissolve: bool = True,
    boundary_geom_wgs84=None,
) -> dict[str, Any]:
    """Create metric buffers (EPSG:32636) around features and compute coverage statistics."""
    if not features_geojson:
        return {"geojson": {"type": "FeatureCollection", "features": []}, "stats": {"feature_count": 0, "buffer_area_sqm": 0.0}}

    utm_buffers = []
    for feat in features_geojson:
        g = shape(feat["geometry"])
        g_utm = to_utm(g)
        utm_buffers.append(g_utm.buffer(distance_m))

    if dissolve:
        merged = unary_union(utm_buffers)
        total_area = float(merged.area)
        out_geoms = [merged]
    else:
        total_area = float(sum(b.area for b in utm_buffers))
        out_geoms = utm_buffers

    coverage_pct = None
    if boundary_geom_wgs84 is not None:
        b_utm = to_utm(boundary_geom_wgs84)
        b_area = float(b_utm.area) or 1.0
        clipped = unary_union(out_geoms).intersection(b_utm)
        coverage_pct = round((float(clipped.area) / b_area) * 100.0, 2)

    out_features = []
    for idx, g_utm in enumerate(out_geoms):
        g_wgs = to_wgs84(g_utm)
        out_features.append(
            {
                "type": "Feature",
                "properties": {"buffer_id": idx + 1, "distance_m": distance_m, "area_sqm": round(float(g_utm.area), 1)},
                "geometry": mapping(g_wgs),
            }
        )

    return {
        "geojson": {"type": "FeatureCollection", "features": out_features},
        "stats": {
            "input_features": len(features_geojson),
            "distance_m": distance_m,
            "buffer_area_sqm": round(total_area, 1),
            "study_area_coverage_pct": coverage_pct,
            "crs_used": "EPSG:32636 (metric)",
        },
    }


def build_road_graph(roads_geojson: list[dict[str, Any]]) -> nx.Graph:
    """Build a metric NetworkX graph from real OSM road LineStrings."""
    G = nx.Graph()
    for feat in roads_geojson:
        geom = shape(feat["geometry"])
        lines = list(geom.geoms) if geom.geom_type == "MultiLineString" else [geom]
        for line in lines:
            coords = list(line.coords)
            for i in range(len(coords) - 1):
                p1_wgs = coords[i][:2]
                p2_wgs = coords[i + 1][:2]
                x1, y1 = WGS84_TO_UTM.transform(p1_wgs[0], p1_wgs[1])
                x2, y2 = WGS84_TO_UTM.transform(p2_wgs[0], p2_wgs[1])
                dist = math.hypot(x2 - x1, y2 - y1)
                if dist > 0:
                    n1 = (round(x1, 1), round(y1, 1))
                    n2 = (round(x2, 1), round(y2, 1))
                    G.add_edge(n1, n2, weight=dist)
    return G


def nearest_graph_node(G: nx.Graph, lon: float, lat: float) -> tuple[float, float] | None:
    if G.number_of_nodes() == 0:
        return None
    x, y = WGS84_TO_UTM.transform(lon, lat)
    nodes = np.array(list(G.nodes))
    dists = np.hypot(nodes[:, 0] - x, nodes[:, 1] - y)
    idx = int(np.argmin(dists))
    return tuple(nodes[idx])


def compute_network_walking_distance(
    G: nx.Graph,
    origin_lon: float,
    origin_lat: float,
    targets_lonlat: list[tuple[float, float]],
) -> float | None:
    """Compute true shortest-path distance along road network (meters), distinct from Euclidean."""
    if not targets_lonlat or G.number_of_nodes() == 0:
        return None
    src = nearest_graph_node(G, origin_lon, origin_lat)
    if src is None:
        return None
    try:
        lengths = nx.single_source_dijkstra_path_length(G, src, cutoff=5000.0, weight="weight")
    except Exception:
        return None

    best = None
    for t_lon, t_lat in targets_lonlat:
        dst = nearest_graph_node(G, t_lon, t_lat)
        if dst and dst in lengths:
            d = float(lengths[dst])
            if best is None or d < best:
                best = d
    return round(best, 1) if best is not None else None


def compute_getis_ord_gi_star(
    points_with_values: list[dict[str, Any]],
    bandwidth_m: float = 800.0,
) -> dict[str, Any]:
    """Compute Getis-Ord Gi* spatial hotspot statistics (z-scores and p-values).

    Does NOT label visual clusters as hotspots; only features with |z| >= 1.96 (p < 0.05)
    are classified as statistically significant Hot Spots or Cold Spots.
    """
    n = len(points_with_values)
    if n < 4:
        return {
            "status": "insufficient_data",
            "message": "Getis-Ord Gi* requires at least 4 spatial features.",
            "features": [],
        }

    coords = np.array([WGS84_TO_UTM.transform(p["lon"], p["lat"]) for p in points_with_values])
    vals = np.array([float(p["value"]) for p in points_with_values], dtype=float)

    mean_x = float(np.mean(vals))
    std_x = float(np.std(vals, ddof=0))
    if std_x == 0:
        std_x = 1e-6

    out_features = []
    hot_count = 0
    cold_count = 0

    for i in range(n):
        dists = np.hypot(coords[:, 0] - coords[i, 0], coords[:, 1] - coords[i, 1])
        # Binary spatial weight matrix within bandwidth (including self i for Gi*)
        w = (dists <= bandwidth_m).astype(float)
        sum_w = float(np.sum(w))
        sum_w2 = float(np.sum(w ** 2))
        denom_inner = (n * sum_w2 - sum_w ** 2) / max(n - 1, 1)
        denom = std_x * math.sqrt(max(denom_inner, 1e-9))
        z = (float(np.sum(w * vals)) - mean_x * sum_w) / denom
        p_val = float(2.0 * (1.0 - stats.norm.cdf(abs(z))))

        if z >= 2.58:
            cls = "Hot Spot (99% confidence)"
            hot_count += 1
        elif z >= 1.96:
            cls = "Hot Spot (95% confidence)"
            hot_count += 1
        elif z <= -2.58:
            cls = "Cold Spot (99% confidence)"
            cold_count += 1
        elif z <= -1.96:
            cls = "Cold Spot (95% confidence)"
            cold_count += 1
        else:
            cls = "Not Statistically Significant"

        out_features.append(
            {
                "space_code": points_with_values[i].get("space_code"),
                "name": points_with_values[i].get("name"),
                "lon": points_with_values[i]["lon"],
                "lat": points_with_values[i]["lat"],
                "value": round(float(vals[i]), 2),
                "gi_z_score": round(z, 3),
                "p_value": round(p_val, 4),
                "classification": cls,
            }
        )

    return {
        "status": "success",
        "method": "Getis-Ord Gi* (Local Spatial Autocorrelation)",
        "bandwidth_m": bandwidth_m,
        "total_features": n,
        "significant_hotspots": hot_count,
        "significant_coldspots": cold_count,
        "features": out_features,
    }
