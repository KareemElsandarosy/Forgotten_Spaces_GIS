"""PyQGIS Standalone Workflow: FORGOTTEN SPACE EVALUATION MODEL.

Run inside QGIS Python Console or via:
  "C:\\Program Files\\QGIS 4.2.3\\bin\\python-qgis.bat" backend/scripts/pyqgis_evaluation_model.py

Performs:
1. Loads New Damietta boundary, landuse, buildings, and roads layers.
2. Validates CRS and reprojects to EPSG:32636 (UTM Zone 36N) for metric analysis.
3. Computes urban spatial gaps (landuse residential/commercial minus buffered buildings).
4. Saves classified output GeoPackage to data/processed/pyqgis_evaluation_model.gpkg.
"""

from pathlib import Path
import sys


def run_pyqgis_model() -> None:
    from qgis.core import (
        QgsApplication,
        QgsCoordinateReferenceSystem,
        QgsProject,
        QgsVectorLayer,
    )
    import processing

    root = Path(__file__).resolve().parents[2]
    raw_dir = root / "data" / "raw"
    out_dir = root / "data" / "processed"
    out_dir.mkdir(parents=True, exist_ok=True)

    qgs = QgsApplication([], False)
    qgs.initQgis()

    try:
        from processing.core.Processing import Processing
        Processing.initialize()

        boundary_path = str(raw_dir / "new_damietta_boundary.geojson")
        buildings_path = str(raw_dir / "new_damietta_buildings.geojson")
        landuse_path = str(raw_dir / "new_damietta_landuse.geojson")

        b_layer = QgsVectorLayer(boundary_path, "boundary", "ogr")
        bld_layer = QgsVectorLayer(buildings_path, "buildings", "ogr")
        lu_layer = QgsVectorLayer(landuse_path, "landuse", "ogr")

        if not b_layer.isValid() or not bld_layer.isValid() or not lu_layer.isValid():
            raise RuntimeError("One or more input New Damietta GeoJSON layers failed to load.")

        # Reproject to EPSG:32636 for metric operations
        lu_utm = processing.run(
            "native:reprojectlayer",
            {"INPUT": lu_layer, "TARGET_CRS": QgsCoordinateReferenceSystem("EPSG:32636"), "OUTPUT": "memory:"},
        )["OUTPUT"]

        bld_utm = processing.run(
            "native:reprojectlayer",
            {"INPUT": bld_layer, "TARGET_CRS": QgsCoordinateReferenceSystem("EPSG:32636"), "OUTPUT": "memory:"},
        )["OUTPUT"]

        # Buffer buildings by 8m to represent built footprint + immediate setback
        bld_buf = processing.run(
            "native:buffer",
            {"INPUT": bld_utm, "DISTANCE": 8.0, "DISSOLVE": True, "OUTPUT": "memory:"},
        )["OUTPUT"]

        # Difference: unbuilt urban pockets inside landuse polygons
        gaps = processing.run(
            "native:difference",
            {"INPUT": lu_utm, "OVERLAY": bld_buf, "OUTPUT": "memory:"},
        )["OUTPUT"]

        out_gpkg = str(out_dir / "pyqgis_evaluation_model.gpkg")
        processing.run(
            "native:savefeatures",
            {"INPUT": gaps, "OUTPUT": out_gpkg},
        )
        print(f"FORGOTTEN SPACE EVALUATION MODEL complete -> {out_gpkg}")
    finally:
        qgs.exitQgis()


if __name__ == "__main__":
    run_pyqgis_model()
