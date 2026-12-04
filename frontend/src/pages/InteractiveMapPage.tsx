import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, PlusCircle, Search, X } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { ForgottenSpace } from '../types/gis';

interface Props {
  onSelectSpace: (space: ForgottenSpace) => void;
}

const BASEMAPS: Record<string, { name: string; url: string; attr: string }> = {
  dark: {
    name: 'Carto Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attr: '&copy; OpenStreetMap &copy; CARTO',
  },
  osm: {
    name: 'OpenStreetMap Standard',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    name: 'Esri World Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
  },
};

export const InteractiveMapPage: React.FC<Props> = ({ onSelectSpace }) => {
  const { t } = useLang();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const overlayRefs = useRef<Record<string, L.Layer>>({});

  const [catalog, setCatalog] = useState<any[]>([]);
  const [visible, setVisible] = useState<Record<string, boolean>>({
    forgotten_spaces: true,
    boundary: true,
    residential: false,
    commercial: false,
    industrial: false,
    buildings: false,
    roads: false,
    schools: true,
    hospitals: true,
    parks: true,
  });
  const [basemap, setBasemap] = useState<string>('dark');
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({ lat: 31.442, lon: 31.68 });
  const [selectedFeature, setSelectedFeature] = useState<ForgottenSpace | null>(null);
  const [search, setSearch] = useState('');
  const [drawingMode, setDrawingMode] = useState(false);
  const [draftPoints, setDraftPoints] = useState<[number, number][]>([]);
  const draftLayerRef = useRef<L.Polygon | null>(null);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, { center: [31.443, 31.678], zoom: 13 });
    const tile = L.tileLayer(BASEMAPS.dark.url, { attribution: BASEMAPS.dark.attr, maxZoom: 19 }).addTo(map);
    L.control.scale({ imperial: false }).addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCoords({ lat: Number(e.latlng.lat.toFixed(5)), lon: Number(e.latlng.lng.toFixed(5)) });
    });

    mapRef.current = map;
    baseLayerRef.current = tile;

    api.getLayers().then((res) => setCatalog(res.layers));

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch basemap
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !baseLayerRef.current) return;
    baseLayerRef.current.remove();
    const bm = BASEMAPS[basemap];
    baseLayerRef.current = L.tileLayer(bm.url, { attribution: bm.attr, maxZoom: 19 }).addTo(map);
  }, [basemap]);

  // Toggle vector layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.entries(visible).forEach(async ([layerId, isOn]) => {
      const existing = overlayRefs.current[layerId];
      if (!isOn) {
        if (existing) {
          map.removeLayer(existing);
          delete overlayRefs.current[layerId];
        }
        return;
      }
      if (existing) return;

      try {
        const gj = await api.getLayerGeoJson(layerId);
        const colorMap: Record<string, string> = {
          forgotten_spaces: '#ef4444',
          boundary: '#38bdf8',
          residential: '#f59e0b',
          commercial: '#a855f7',
          industrial: '#64748b',
          buildings: '#94a3b8',
          roads: '#475569',
          schools: '#3b82f6',
          hospitals: '#ec4899',
          parks: '#22c55e',
        };
        const c = colorMap[layerId] || '#38bdf8';
        const layer = L.geoJSON(gj, {
          style: () => ({
            color: c,
            weight: layerId === 'forgotten_spaces' ? 2.5 : layerId === 'boundary' ? 2 : 1,
            fillColor: c,
            fillOpacity: layerId === 'forgotten_spaces' ? 0.45 : layerId === 'boundary' ? 0.04 : 0.25,
          }),
          pointToLayer: (_, latlng) =>
            L.circleMarker(latlng, { radius: 6, fillColor: c, color: '#fff', weight: 1, fillOpacity: 0.9 }),
          onEachFeature: (feat, lyr) => {
            if (layerId === 'forgotten_spaces') {
              lyr.on('click', () => {
                setSelectedFeature(feat.properties as ForgottenSpace);
              });
              lyr.bindTooltip(`${feat.properties.space_code} · FSPI ${feat.properties.fspi_score ?? '-'}`);
            } else if (feat.properties?.name) {
              lyr.bindTooltip(`${feat.properties.name}`);
            }
          },
        }).addTo(map);
        overlayRefs.current[layerId] = layer;
      } catch (e) {
        console.error(e);
      }
    });
  }, [visible]);

  // Manual polygon digitization click handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onClick = (e: L.LeafletMouseEvent) => {
      if (!drawingMode) return;
      setDraftPoints((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [drawingMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (draftLayerRef.current) {
      map.removeLayer(draftLayerRef.current);
      draftLayerRef.current = null;
    }
    if (draftPoints.length >= 2) {
      draftLayerRef.current = L.polygon(draftPoints, { color: '#22d3ee', dashArray: '4 4' }).addTo(map);
    }
  }, [draftPoints]);

  const saveDigitizedSpace = async () => {
    if (draftPoints.length < 3) return;
    const ring = [...draftPoints.map(([lat, lon]) => [lon, lat]), [draftPoints[0][1], draftPoints[0][0]]];
    await api.createSpace({
      name: `Digitized Space (${new Date().toLocaleTimeString()})`,
      neighborhood: 'New Damietta',
      space_type: 'vacant_land',
      verification_status: 'field_pending',
      geometry: { type: 'Polygon', coordinates: [ring] },
    });
    setDrawingMode(false);
    setDraftPoints([]);
    // Reload forgotten_spaces layer
    if (overlayRefs.current.forgotten_spaces && mapRef.current) {
      mapRef.current.removeLayer(overlayRefs.current.forgotten_spaces);
      delete overlayRefs.current.forgotten_spaces;
      setVisible((v) => ({ ...v, forgotten_spaces: true }));
    }
  };

  return (
    <div className="h-[calc(100vh-2.5rem)] flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white">{t('map_title')}</h2>
          <p className="text-xs text-slate-400">CRS: EPSG:4326 · EPSG:32636 · {coords.lat}, {coords.lon}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('map_filter')}
              className="pl-8 pr-3 py-1.5 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>
          <select
            value={basemap}
            onChange={(e) => setBasemap(e.target.value)}
            className="px-2.5 py-1.5 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white"
          >
            {Object.entries(BASEMAPS).map(([k, v]) => (
              <option key={k} value={k}>{v.name}</option>
            ))}
          </select>
          <button
            onClick={() => {
              setDrawingMode(!drawingMode);
              setDraftPoints([]);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              drawingMode ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {drawingMode ? t('map_cancel_digitize') : t('map_digitize')}
          </button>
          {drawingMode && draftPoints.length >= 3 && (
            <button onClick={saveDigitizedSpace} className="px-3 py-1.5 rounded-lg bg-sky-600 text-xs font-semibold text-white">
              {t('map_save_poly')} ({draftPoints.length})
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex gap-3 min-h-0">
        {/* Layer Control Panel */}
        <div className="w-60 shrink-0 bg-navy-900 border border-slate-800/80 rounded-xl p-3 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-white mb-3">
            <Layers className="w-4 h-4 text-sky-400" />
            <span>{t('map_layers')}</span>
          </div>
          <div className="space-y-1.5">
            {catalog
              .filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
              .map((l) => (
                <label key={l.id} className="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-slate-800/50 cursor-pointer text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={!!visible[l.id]}
                      onChange={(e) => setVisible((v) => ({ ...v, [l.id]: e.target.checked }))}
                      className="rounded border-slate-600"
                    />
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: l.color }} />
                    <span className="truncate text-slate-200">{l.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{l.feature_count}</span>
                </label>
              ))}
          </div>
        </div>

        {/* Map Canvas */}
        <div className="flex-1 relative rounded-xl overflow-hidden border border-slate-800/80">
          <div ref={mapEl} className="w-full h-full" />

          {/* Feature Inspector Drawer */}
          {selectedFeature && (
            <div className="absolute top-3 right-3 z-[1000] w-80 bg-navy-900/95 backdrop-blur border border-slate-700 rounded-xl p-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">{selectedFeature.space_code}</span>
                  <h3 className="text-sm font-bold text-white">{selectedFeature.name}</h3>
                </div>
                <button onClick={() => setSelectedFeature(null)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-navy-950/70 p-2 rounded">
                  <div className="text-slate-400">Area</div>
                  <div className="font-semibold text-white">{Number(selectedFeature.area_sqm).toLocaleString()} m²</div>
                </div>
                <div className="bg-navy-950/70 p-2 rounded">
                  <div className="text-slate-400">Recommended</div>
                  <div className="font-semibold text-emerald-400">{selectedFeature.recommended_use}</div>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-700/30 rounded p-2">
                {selectedFeature.uncertainty_note}
              </p>
              <button
                onClick={() => onSelectSpace(selectedFeature)}
                className="mt-3 w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white"
              >
                {t('map_open_profile')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
