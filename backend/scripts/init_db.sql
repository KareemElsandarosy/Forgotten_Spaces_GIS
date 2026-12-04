-- Forgotten Spaces Platform - PostgreSQL + PostGIS Schema
-- Target Database: forgotten_spaces (EPSG:4326 storage + EPSG:32636 UTM 36N metric analysis)

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users and Roles
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'analyst' CHECK (role IN ('admin', 'analyst', 'planner', 'viewer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Data Sources & Provenance
CREATE TABLE IF NOT EXISTS data_sources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    source_type VARCHAR(64) NOT NULL,
    provider VARCHAR(150) NOT NULL,
    acquisition_date DATE,
    geographic_coverage VARCHAR(200),
    resolution_or_scale VARCHAR(100),
    license VARCHAR(150),
    crs VARCHAR(64) NOT NULL DEFAULT 'EPSG:4326',
    limitations TEXT,
    file_path TEXT,
    record_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Spatial Boundaries (Study Area, Districts, Neighborhoods)
CREATE TABLE IF NOT EXISTS spatial_boundaries (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    name_ar VARCHAR(200),
    boundary_type VARCHAR(64) NOT NULL DEFAULT 'study_area',
    population_estimate INTEGER,
    area_sqm DOUBLE PRECISION,
    data_source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_spatial_boundaries_geom ON spatial_boundaries USING GIST (geom);

-- 4. Land Use
CREATE TABLE IF NOT EXISTS land_use (
    id SERIAL PRIMARY KEY,
    osm_id VARCHAR(64),
    landuse_class VARCHAR(100) NOT NULL,
    name VARCHAR(200),
    name_ar VARCHAR(200),
    area_sqm DOUBLE PRECISION,
    data_source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_land_use_geom ON land_use USING GIST (geom);

-- 5. Roads
CREATE TABLE IF NOT EXISTS roads (
    id SERIAL PRIMARY KEY,
    osm_id VARCHAR(64),
    fclass VARCHAR(64),
    name VARCHAR(200),
    oneway VARCHAR(8),
    maxspeed INTEGER,
    length_m DOUBLE PRECISION,
    geom GEOMETRY(MultiLineString, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_roads_geom ON roads USING GIST (geom);

-- 6. Buildings
CREATE TABLE IF NOT EXISTS buildings (
    id SERIAL PRIMARY KEY,
    osm_id VARCHAR(64),
    fclass VARCHAR(64),
    name VARCHAR(200),
    building_type VARCHAR(64),
    area_sqm DOUBLE PRECISION,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_buildings_geom ON buildings USING GIST (geom);

-- 7. Public Facilities (Schools, Hospitals, Community Centers, etc.)
CREATE TABLE IF NOT EXISTS public_facilities (
    id SERIAL PRIMARY KEY,
    osm_id VARCHAR(64),
    facility_type VARCHAR(64) NOT NULL, -- school, hospital, clinic, community_centre, library, parking, etc.
    name VARCHAR(200),
    name_ar VARCHAR(200),
    geom GEOMETRY(Geometry, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_public_facilities_geom ON public_facilities USING GIST (geom);

-- 8. Existing Green Spaces
CREATE TABLE IF NOT EXISTS green_spaces (
    id SERIAL PRIMARY KEY,
    osm_id VARCHAR(64),
    green_type VARCHAR(64) NOT NULL, -- park, garden, playground, pitch, sports_centre, grass
    name VARCHAR(200),
    name_ar VARCHAR(200),
    area_sqm DOUBLE PRECISION,
    geom GEOMETRY(Geometry, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_green_spaces_geom ON green_spaces USING GIST (geom);

-- 9. Population Zones (Grid / Neighborhoods with documented resolution & denominator)
CREATE TABLE IF NOT EXISTS population_zones (
    id SERIAL PRIMARY KEY,
    zone_name VARCHAR(150) NOT NULL,
    population INTEGER NOT NULL,
    density_per_sqkm DOUBLE PRECISION NOT NULL,
    area_sqm DOUBLE PRECISION NOT NULL,
    denominator_note TEXT NOT NULL,
    data_source_id INTEGER REFERENCES data_sources(id) ON DELETE SET NULL,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_population_zones_geom ON population_zones USING GIST (geom);

-- 10. Forgotten Spaces (Core Inventory)
CREATE TABLE IF NOT EXISTS forgotten_spaces (
    id SERIAL PRIMARY KEY,
    space_code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    neighborhood VARCHAR(150),
    space_type VARCHAR(32) NOT NULL CHECK (space_type IN ('vacant_land', 'abandoned_space', 'underutilized_space')),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'field_pending', 'verified_vacant', 'verified_underutilized', 'verified_abandoned', 'rejected')),
    uncertainty_note TEXT NOT NULL DEFAULT 'Satellite/OSM detection alone does not confirm legal ownership or abandonment; field & municipal verification required.',
    detection_method VARCHAR(64) NOT NULL DEFAULT 'osm_spatial_gap',
    imagery_date DATE,
    confidence_score DOUBLE PRECISION DEFAULT 0.65,
    area_sqm DOUBLE PRECISION NOT NULL,
    perimeter_m DOUBLE PRECISION,
    compactness_index DOUBLE PRECISION,
    centroid_lat DOUBLE PRECISION,
    centroid_lon DOUBLE PRECISION,
    ndvi_mean DOUBLE PRECISION,
    lst_celsius DOUBLE PRECISION,
    nearest_school_m DOUBLE PRECISION,
    nearest_hospital_m DOUBLE PRECISION,
    nearest_park_m DOUBLE PRECISION,
    nearest_road_m DOUBLE PRECISION,
    nearest_residential_m DOUBLE PRECISION,
    network_walk_park_m DOUBLE PRECISION,
    pop_density_sqkm DOUBLE PRECISION,
    estimated_pop_served INTEGER,
    recommended_use VARCHAR(64),
    photo_urls JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_forgotten_spaces_geom ON forgotten_spaces USING GIST (geom);

-- 11. Suitability Scores
CREATE TABLE IF NOT EXISTS suitability_scores (
    id SERIAL PRIMARY KEY,
    space_id INTEGER NOT NULL REFERENCES forgotten_spaces(id) ON DELETE CASCADE,
    land_use_option VARCHAR(64) NOT NULL,
    score DOUBLE PRECISION NOT NULL,
    method VARCHAR(32) NOT NULL DEFAULT 'WLC',
    weights_json JSONB NOT NULL,
    criterion_breakdown JSONB NOT NULL,
    explanation TEXT,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (space_id, land_use_option, method)
);

-- 12. FSPI Scores (Forgotten Space Priority Index)
CREATE TABLE IF NOT EXISTS fspi_scores (
    id SERIAL PRIMARY KEY,
    space_id INTEGER NOT NULL REFERENCES forgotten_spaces(id) ON DELETE CASCADE,
    total_score DOUBLE PRECISION NOT NULL,
    priority_class VARCHAR(16) NOT NULL CHECK (priority_class IN ('High', 'Medium', 'Low')),
    rank_order INTEGER,
    green_deficiency_score DOUBLE PRECISION,
    pop_density_score DOUBLE PRECISION,
    accessibility_score DOUBLE PRECISION,
    land_area_score DOUBLE PRECISION,
    residential_proximity_score DOUBLE PRECISION,
    environmental_score DOUBLE PRECISION,
    weights_json JSONB NOT NULL,
    data_confidence DOUBLE PRECISION NOT NULL,
    missing_data_warnings JSONB DEFAULT '[]'::jsonb,
    explanation TEXT,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Analysis Results (Buffer, Proximity, Hotspot Gi*, Equity, Temporal)
CREATE TABLE IF NOT EXISTS analysis_results (
    id SERIAL PRIMARY KEY,
    analysis_type VARCHAR(64) NOT NULL,
    title VARCHAR(200) NOT NULL,
    parameters_json JSONB NOT NULL,
    summary_stats JSONB NOT NULL,
    geojson_output JSONB,
    qgis_algorithm VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Development Scenarios
CREATE TABLE IF NOT EXISTS development_scenarios (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    allocations_json JSONB NOT NULL,
    metrics_json JSONB NOT NULL,
    assumptions TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Verification Records
CREATE TABLE IF NOT EXISTS verification_records (
    id SERIAL PRIMARY KEY,
    space_id INTEGER NOT NULL REFERENCES forgotten_spaces(id) ON DELETE CASCADE,
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reviewer_name VARCHAR(150) NOT NULL,
    notes TEXT,
    evidence_url TEXT,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Processing History (QGIS & PyQGIS jobs)
CREATE TABLE IF NOT EXISTS processing_history (
    id SERIAL PRIMARY KEY,
    job_name VARCHAR(200) NOT NULL,
    engine VARCHAR(64) NOT NULL, -- qgis_mcp, pyqgis, geopandas
    status VARCHAR(32) NOT NULL,
    parameters_json JSONB,
    output_summary JSONB,
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 17. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor VARCHAR(150) NOT NULL DEFAULT 'system',
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(64),
    entity_id VARCHAR(64),
    details_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
