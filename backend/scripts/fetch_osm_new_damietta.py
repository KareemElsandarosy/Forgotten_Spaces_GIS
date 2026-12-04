"""Fetch real OpenStreetMap POIs, parks, schools, hospitals, and candidate open/vacant land for New Damietta."""

import json
import pathlib
import urllib.parse
import urllib.request

BBOX = "31.415,31.635,31.472,31.722"
OUT_PATH = pathlib.Path(__file__).resolve().parents[2] / "data" / "raw" / "new_damietta_osm_pois.json"

QUERY = f"""
[out:json][timeout:30];
(
  node["amenity"~"school|university|college|kindergarten|hospital|clinic|community_centre|townhall|library|parking"]({BBOX});
  way["amenity"~"school|university|college|kindergarten|hospital|clinic|community_centre|townhall|library|parking"]({BBOX});
  node["leisure"~"park|garden|playground|pitch|sports_centre"]({BBOX});
  way["leisure"~"park|garden|playground|pitch|sports_centre"]({BBOX});
  way["landuse"~"brownfield|greenfield|construction|vacant|abandoned|grass|recreation_ground|meadow"]({BBOX});
  way["natural"~"sand|scrub|bare_rock"]({BBOX});
);
out body geom;
"""


def main() -> None:
    endpoints = [
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass-api.de/api/interpreter",
        "https://lz4.overpass-api.de/api/interpreter",
    ]
    data = urllib.parse.urlencode({"data": QUERY}).encode("utf-8")
    last_err = None
    for url in endpoints:
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "ForgottenSpacesGIS/1.0"})
            with urllib.request.urlopen(req, timeout=35) as resp:
                res = json.loads(resp.read().decode("utf-8"))
            OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
            OUT_PATH.write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
            print(f"Fetched {len(res.get('elements', []))} OSM elements from {url} -> {OUT_PATH}")
            return
        except Exception as exc:
            last_err = exc
            print(f"Mirror {url} failed: {exc}")
    raise RuntimeError(f"All Overpass mirrors failed: {last_err}")


if __name__ == "__main__":
    main()
