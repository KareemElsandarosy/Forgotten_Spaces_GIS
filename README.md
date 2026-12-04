# FORGOTTEN SPACES
### AI-Powered GIS & Smart Urban Redevelopment Intelligence Platform

[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![QGIS](https://img.shields.io/badge/QGIS-4.2%20%2B%20MCP-589632?logo=qgis&logoColor=white)](https://qgis.org/)
[![PostGIS](https://img.shields.io/badge/PostgreSQL%2017-PostGIS-4169E1?logo=postgresql&logoColor=white)](https://postgis.net/)

**Forgotten Spaces** is a full-stack, production-oriented **Urban GIS Intelligence Platform** designed to identify, map, analyze, prioritize, and recommend sustainable urban reuses for **vacant, abandoned, and underutilized urban spaces**.

Built for urban planners, GIS analysts, municipalities, and researchers, the platform integrates directly with a live **QGIS Desktop** instance via the **Model Context Protocol ([nkarasiak/qgis-mcp](https://github.com/nkarasiak/qgis-mcp))**, executes reproducible metric spatial analyses (`EPSG:32636`), stores normalized spatial records in **PostgreSQL / PostGIS**, and delivers an interactive **bilingual (English / Arabic RTL)** Web GIS interface.

> **Case Study:** **New Damietta City, Egypt** — powered by real QGIS-clipped OpenStreetMap layers (study boundary, 128 land-use polygons, 909 building footprints, and 4,957 road network segments).

---

## Table of Contents

1. [Key Capabilities](#key-capabilities)
2. [System Architecture](#system-architecture)
3. [QGIS Desktop & MCP Integration](#qgis-desktop--mcp-integration)
4. [Geospatial & Analytical Engines](#geospatial--analytical-engines)
5. [Web GIS Modules (12-Page Interface)](#web-gis-modules-12-page-interface)
6. [Project Structure](#project-structure)
7. [Quick Start & Local Setup](#quick-start--local-setup)
8. [Testing & Verification](#testing--verification)
9. [Security & Scientific Integrity](#security--scientific-integrity)
10. [Documentation](#documentation)

---

## Key Capabilities

- **Live QGIS Desktop Control via QGIS MCP:** Real-time TCP socket communication (`localhost:9876`) between the FastAPI backend and QGIS Desktop to inspect projects, list layers, capture canvas renders, save `.qgz` projects, and run QGIS Processing Toolbox algorithms (`native:reprojectlayer`, `native:buffer`, `native:difference`, `native:centroids`, `native:savefeatures`).
- **Metric Spatial Analysis (`EPSG:32636`):** Automatic reprojection from `EPSG:4326` to **WGS 84 / UTM Zone 36N** for accurate area, perimeter, compactness, buffer coverage, and proximity measurements.
- **Road-Network vs. Euclidean Accessibility:** True shortest-path walking distance along the OSM road graph (`NetworkX` Dijkstra), strictly separated from straight-line Euclidean distances.
- **Statistical Hotspot Detection:** **Getis-Ord Gi\*** local spatial autocorrelation (`SciPy`) reporting `Z-Score` and `p-value` significance (`|z| >= 1.96`, `p < 0.05`) instead of subjective visual clustering.
- **Multi-Criteria Suitability & AHP:** Evaluates 6 alternative urban reuses (*Public Park, Community Garden, Sports Facility, Children Playground, Community Center, Public Parking*) using **Weighted Linear Combination (WLC)**, **Saaty AHP** with **Consistency Ratio (`CR <= 0.10`)** validation, and **±20% Sensitivity Analysis**.
- **Forgotten Space Priority Index (FSPI):** Transparent, reproducible `0–100` composite ranking index with configurable criteria weights, data confidence scores, and missing-data warnings.
- **What-If Scenario Planning & Reporting:** Compare alternative city-wide redevelopment scenarios against the WHO `9 m²/person` green-space benchmark, and export **PDF**, **CSV**, and **GeoJSON** reports.
- **Bilingual UI (English / العربية):** Instant **EN / AR** toggle across all 12 modules with automatic `LTR` / `RTL` layout switching.

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                 React + TypeScript + Vite Frontend                |
|  Leaflet Web GIS | Recharts | Tailwind CSS | EN (LTR) / AR (RTL)  |
+---------------------------------+---------------------------------+
                                  | REST / JSON (HTTP :5173 -> :8000)
                                  v
+-------------------------------------------------------------------+
|                     FastAPI Backend (Python 3.11)                 |
|  - Spatial Gap & Proximity Engine (Shapely / PyProj EPSG:32636)   |
|  - NetworkX Road Graph & SciPy Getis-Ord Gi* Hotspot Engine       |
|  - WLC / AHP (CR Check) / Sensitivity & FSPI Scoring Engines      |
|  - ReportLab PDF / CSV / GeoJSON Exporter                         |
+----------------+---------------------------------+----------------+
                 |                                 |
                 | SQLAlchemy / GeoAlchemy2        | Length-Prefixed TCP
                 | (Port 5432)                     | (127.0.0.1:9876 ONLY)
                 v                                 v
+---------------------------------+  +------------------------------+
|    PostgreSQL 17 + PostGIS      |  |    QGIS Desktop 4.x + MCP    |
|  17 Normalized Spatial Tables   |  |  - qgis_mcp_plugin           |
|  GIST Spatial Indexes           |  |  - PyQGIS Processing Toolbox |
+---------------------------------+  +------------------------------+
```

---

## QGIS Desktop & MCP Integration

This platform uses the official **[nkarasiak/qgis-mcp](https://github.com/nkarasiak/qgis-mcp)** architecture:
1. Inside QGIS Desktop, the **QGIS MCP** plugin runs a non-blocking TCP socket server on `127.0.0.1:9876`.
2. `backend/app/services/qgis_mcp_client.py` implements the exact 4-byte big-endian (`>I`) length-prefixed JSON wire protocol.
3. The **FORGOTTEN SPACE EVALUATION MODEL** can be triggered either from the Web UI (`QGIS Connection & Status` → `Run Forgotten Space Evaluation Model`) or standalone via QGIS Python:
   ```powershell
   "C:\Program Files\QGIS 4.2.3\bin\python-qgis.bat" backend\scripts\pyqgis_evaluation_model.py
   ```
4. If QGIS Desktop is closed, the web platform gracefully degrades to **Read-Only Mode** using previously synced spatial datasets.

---

## Geospatial & Analytical Engines

| Engine | Module | Methodologies & Libraries |
| :--- | :--- | :--- |
| **QGIS Processing & PyQGIS** | `qgis_mcp_client.py`, `pyqgis_evaluation_model.py` | `native:reprojectlayer` (`EPSG:32636`), `native:buffer`, `native:difference`, `native:centroids`, `native:savefeatures` |
| **Spatial Gap & Proximity** | `spatial_store.py` | Polygon difference gap detection, metric area/perimeter/compactness, nearest road/residential/park/school/hospital distances |
| **Buffer & Accessibility** | `analysis_engine.py` | Dissolved metric buffers (`EPSG:32636`), study-area coverage %, `NetworkX` shortest-path walking distance |
| **Hotspot Statistics** | `analysis_engine.py` | **Getis-Ord Gi\*** (`SciPy` normal CDF `p-value` & `Z-Score` classification) |
| **Suitability & AHP** | `suitability_engine.py` | Weighted Linear Combination (WLC), Saaty AHP pairwise matrix + Consistency Ratio (`CR`), ±20% weight sensitivity |
| **Priority Index (FSPI)** | `fspi_engine.py` | Min-max normalized 0–100 score across 6 configurable criteria (`High >= 70`, `Medium 45–69.9`, `Low < 45`) |
| **Scenario Planning** | `scenario_engine.py` | Comparative what-if modeling (Parks vs. Sports vs. Suitability-Optimal Mixed Reuse) |

---

## Web GIS Modules (12-Page Interface)

1. **Overview Dashboard** — Live database KPIs, priority distribution, OSM land-use breakdown, and recommended reuse charts.
2. **Interactive GIS Map** — Multi-basemap Leaflet map, 11 toggleable vector layers, coordinate readout, scale bar, feature inspector, and interactive polygon digitization.
3. **Spatial Analysis Center** — Configurable metric buffer & coverage, Euclidean vs. road-network walking accessibility, and Getis-Ord Gi* hotspot analysis.
4. **Forgotten Spaces Explorer** — Searchable, filterable inventory distinguishing *vacant land*, *underutilized space*, and *abandoned space*.
5. **Space Details** — Full parcel profile, metric geometry, distances, 6-option suitability scores, uncertainty notice, and field verification workflow.
6. **Suitability Analysis** — City-wide multi-criteria suitability matrix and interactive Saaty AHP Consistency Ratio calculator.
7. **Development Priority (FSPI)** — Transparent FSPI ranking table with live weight sliders and data-confidence indicators.
8. **Scenario Planning** — Side-by-side comparison of modeled redevelopment scenarios and underserved population reach.
9. **Environmental & Social Analysis** — Neighborhood environmental equity, NDVI/LST raster readiness status, and measured vs. modeled data separation.
10. **Reports & Map Exports** — One-click export for **PDF** reports, **CSV** tables, and **GeoJSON** layers.
11. **Data Management** — Dataset provenance registry, processing history log, and GeoJSON upload with geometry validity checks.
12. **QGIS Connection & Status** — Live QGIS version, active project CRS, loaded layers list, PostGIS status, canvas capture, and PyQGIS model execution.

---

## Project Structure

```text
Forgotten_Spaces_GIS/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI entry point & CORS
│   │   ├── config.py                   # Environment settings (.env)
│   │   ├── routers/                    # REST API endpoints (dashboard, spaces, layers, analysis, suitability, qgis, etc.)
│   │   └── services/                   # GIS, QGIS MCP, Suitability, FSPI, Scenario & PDF engines
│   ├── scripts/
│   │   ├── init_db.sql                 # PostgreSQL 17 + PostGIS normalized schema (17 tables + GIST indexes)
│   │   ├── pyqgis_evaluation_model.py  # Standalone PyQGIS evaluation workflow
│   │   ├── fetch_osm_new_damietta.py   # Overpass API POI fetcher
│   │   └── generate_arabic_guide_pdf.py# RTL Arabic guide PDF generator
│   ├── tests/
│   │   └── test_api.py                 # Automated pytest verification suite
│   ├── pyproject.toml
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.ts               # Typed REST client
│   │   ├── components/Layout.tsx       # 12-module sidebar + EN/AR toggle
│   │   ├── i18n/translations.tsx       # Full English / Arabic (RTL) dictionary
│   │   ├── pages/                      # All 12 Web GIS pages
│   │   └── types/gis.ts
│   └── package.json
├── qgis_project/
│   └── forgotten_spaces_new_damietta.qgz
├── data/
│   ├── raw/                            # Real New Damietta GeoJSON layers exported from QGIS
│   └── processed/                      # Analysis outputs & platform state
├── docs/
│   ├── INSTALLATION_AR.md              # Arabic installation guide
│   ├── PROJECT_GUIDE_AR.md             # Full Arabic guide & GIS analysis breakdown
│   └── PROJECT_GUIDE_AR.pdf            # Styled Arabic PDF guide
└── README.md
```

---

## Quick Start & Local Setup

### Prerequisites
- **QGIS Desktop 3.28+** (tested on **QGIS 4.2.3**) with the **QGIS MCP** plugin installed and server started (`127.0.0.1:9876`).
- **Python 3.11+** (and `uv` recommended).
- **Node.js 20+** and `npm`.
- **PostgreSQL 16/17 + PostGIS**.

### 1. Database Setup (PostgreSQL + PostGIS)
Create a database named `forgotten_spaces` and apply the schema:
```powershell
psql -h localhost -p 5432 -U postgres -d forgotten_spaces -f backend\scripts\init_db.sql
```

### 2. Backend Setup
```powershell
cd backend
cp .env.example .env   # Edit DATABASE_URL with your PostgreSQL password
uv venv --python 3.11 .venv
uv pip install --python .venv\Scripts\python.exe -r pyproject.toml
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Testing & Verification

### Backend Automated Tests (`pytest`)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/test_api.py -v
```
Verified test coverage (`9 passed`):
- `/health` & `/api/qgis/status` live connectivity
- Dashboard KPIs computed from real New Damietta datasets (909 buildings, 4,957 roads, 128 land-use polygons)
- Space details & 6-alternative suitability scoring
- GeoJSON layer serving
- Metric Buffer (`EPSG:32636`) & Getis-Ord Gi* hotspot computation
- Saaty AHP Consistency Ratio (`CR <= 0.10` pass & `CR > 0.10` warning)
- FSPI score reproducibility
- Scenario comparison & PDF/CSV report exports

### Frontend Type-Check & Production Build
```powershell
cd frontend
npm run build
```

---

## Security & Scientific Integrity

- **Localhost-Only MCP Socket:** QGIS MCP is bound strictly to `127.0.0.1:9876`; the browser frontend communicates exclusively with FastAPI and never touches the local MCP socket.
- **No Fabricated Data:** All metrics are derived from real New Damietta geospatial layers. Where satellite rasters (`NDVI`/`LST`) or official census microdata are not yet loaded, the UI explicitly reports missing-data warnings and distinguishes **measured**, **estimated**, and **hypothetical** figures.
- **Verification Discipline:** Remote sensing and OSM spatial-gap detection cannot prove legal abandonment or municipal ownership; every space carries an explicit verification status and uncertainty notice.

---

## Documentation

- **Arabic Installation Guide:** [docs/INSTALLATION_AR.md](docs/INSTALLATION_AR.md)
- **Arabic Complete Guide & GIS Analysis Map:** [docs/PROJECT_GUIDE_AR.md](docs/PROJECT_GUIDE_AR.md) · [docs/PROJECT_GUIDE_AR.pdf](docs/PROJECT_GUIDE_AR.pdf)
