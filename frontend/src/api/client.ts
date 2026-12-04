const BASE = '';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getDashboard: () => request<any>('/api/dashboard/overview'),
  getSpaces: (params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<{ total: number; spaces: any[] }>(`/api/spaces${q}`);
  },
  getSpaceDetail: (id: number) => request<any>(`/api/spaces/${id}`),
  createSpace: (body: any) =>
    request<any>('/api/spaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  updateSpace: (id: number, body: any) =>
    request<any>(`/api/spaces/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getSpaceSensitivity: (id: number, targetOption: string) =>
    request<any>(`/api/spaces/${id}/sensitivity?target_option=${encodeURIComponent(targetOption)}`),

  getLayers: () => request<{ layers: any[] }>('/api/layers'),
  getLayerGeoJson: (name: string) => request<any>(`/api/layers/${name}`),

  runBuffer: (body: { target_layer: string; distance_m: number; dissolve: boolean }) =>
    request<any>('/api/analysis/buffer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getAccessibility: (threshold_m: number) =>
    request<any>(`/api/analysis/accessibility?threshold_m=${threshold_m}`),
  runHotspot: (body: { metric: string; bandwidth_m: number }) =>
    request<any>('/api/analysis/hotspot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getEnvironmentalEquity: () => request<any>('/api/analysis/environmental-equity'),

  getSuitabilityConfig: () => request<any>('/api/suitability/config'),
  evaluateSuitability: (custom_weights?: any) =>
    request<any>('/api/suitability/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ custom_weights }),
    }),
  calculateAhp: (criteria_names: string[], pairwise_matrix: number[][]) =>
    request<any>('/api/suitability/ahp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ criteria_names, pairwise_matrix }),
    }),

  getFspi: () => request<any>('/api/fspi'),
  updateFspiWeights: (weights: Record<string, number>) =>
    request<any>('/api/fspi/weights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weights }),
    }),

  getScenarios: () => request<any>('/api/scenarios'),
  createScenario: (body: { name: string; description: string; allocations: Record<string, string> }) =>
    request<any>('/api/scenarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  getDataSources: () => request<any>('/api/data/sources'),
  uploadGeoJson: (file: File, datasetName: string) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<any>(`/api/data/upload-geojson?dataset_name=${encodeURIComponent(datasetName)}`, {
      method: 'POST',
      body: fd,
    });
  },

  getQgisStatus: () => request<any>('/api/qgis/status'),
  pingQgis: () => request<any>('/api/qgis/ping', { method: 'POST' }),
  getQgisLayers: () => request<any>('/api/qgis/layers'),
  runEvaluationModel: () => request<any>('/api/qgis/run-evaluation-model', { method: 'POST' }),
  getQgisScreenshot: () => request<any>('/api/qgis/screenshot'),
};
