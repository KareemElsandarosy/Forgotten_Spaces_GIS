export type NavSection =
  | 'dashboard'
  | 'map'
  | 'analysis'
  | 'explorer'
  | 'details'
  | 'suitability'
  | 'priority'
  | 'scenarios'
  | 'environmental'
  | 'reports'
  | 'data'
  | 'qgis';

export interface FspiScore {
  space_id: number;
  space_code: string;
  name: string;
  neighborhood?: string;
  total_score: number;
  priority_class: 'High' | 'Medium' | 'Low';
  rank_order: number;
  green_deficiency_score: number;
  pop_density_score: number;
  accessibility_score: number;
  land_area_score: number;
  residential_proximity_score: number;
  environmental_score: number;
  weights_json: Record<string, number>;
  data_confidence: number;
  missing_data_warnings: string[];
  explanation: string;
}

export interface ForgottenSpace {
  id: number;
  space_code: string;
  name: string;
  neighborhood: string;
  space_type: 'vacant_land' | 'abandoned_space' | 'underutilized_space';
  verification_status: string;
  uncertainty_note: string;
  detection_method: string;
  imagery_date?: string;
  confidence_score: number;
  area_sqm: number;
  perimeter_m: number;
  compactness_index: number;
  centroid_lat: number;
  centroid_lon: number;
  ndvi_mean?: number | null;
  lst_celsius?: number | null;
  nearest_school_m?: number | null;
  nearest_hospital_m?: number | null;
  nearest_park_m?: number | null;
  nearest_road_m?: number | null;
  nearest_residential_m?: number | null;
  network_walk_park_m?: number | null;
  pop_density_sqkm: number;
  estimated_pop_served: number;
  recommended_use: string;
  notes: string;
  geometry: GeoJSON.Geometry;
  fspi?: FspiScore;
}

export interface DashboardOverview {
  study_area: string;
  kpis: {
    total_identified_spaces: number;
    total_vacant_underutilized_area_sqm: number;
    high_priority_spaces: number;
    medium_priority_spaces: number;
    low_priority_spaces: number;
    population_potentially_served: number;
    total_existing_green_space_sqm: number;
    potential_additional_green_space_sqm: number;
  };
  charts: {
    landuse_distribution: { name: string; count: number }[];
    space_type_distribution: { name: string; count: number }[];
    priority_distribution: { name: string; count: number }[];
    recommended_distribution: { name: string; count: number }[];
    neighborhood_comparison: { neighborhood: string; spaces: number; area_sqm: number; avg_fspi: number }[];
  };
  data_counts: Record<string, number>;
}

export interface QgisStatus {
  connected: boolean;
  host: string;
  port: number;
  qgis_version?: string;
  pid?: number;
  plugins_count?: number;
  window_title?: string;
  project?: {
    filename: string;
    title: string;
    crs: string;
    layer_count: number;
  };
  layers_count: number;
  connections: { provider: string; name: string; uri: string }[];
  postgis: { connected: boolean; postgis_version?: string; tables?: string[]; error?: string };
  error?: string;
  capabilities: string[];
}
