import React, { useState } from 'react';
import { Crosshair, Flame, Footprints } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';

export const SpatialAnalysisCenter: React.FC = () => {
  const { t } = useLang();
  const [bufLayer, setBufLayer] = useState('forgotten_spaces');
  const [bufDist, setBufDist] = useState(400);
  const [bufResult, setBufResult] = useState<any>(null);

  const [accThresh, setAccThresh] = useState(400);
  const [accResult, setAccResult] = useState<any>(null);

  const [hotspotMetric, setHotspotMetric] = useState('fspi');
  const [hotspotBw, setHotspotBw] = useState(900);
  const [hotspotResult, setHotspotResult] = useState<any>(null);

  const runBuffer = async () => {
    const res = await api.runBuffer({ target_layer: bufLayer, distance_m: bufDist, dissolve: true });
    setBufResult(res);
  };

  const runAcc = async () => {
    const res = await api.getAccessibility(accThresh);
    setAccResult(res);
  };

  const runHotspot = async () => {
    const res = await api.runHotspot({ metric: hotspotMetric, bandwidth_m: hotspotBw });
    setHotspotResult(res);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('ana_title')}</h2>
        <p className="text-xs text-slate-400 mt-0.5">{t('ana_sub')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Buffer Analysis */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Crosshair className="w-4 h-4 text-sky-400" />
            <span>{t('ana_buffer_title')}</span>
          </div>
          <div className="space-y-2 text-xs">
            <label className="block text-slate-400">{t('ana_target_layer')}</label>
            <select value={bufLayer} onChange={(e) => setBufLayer(e.target.value)} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white">
              <option value="forgotten_spaces">Forgotten Spaces</option>
              <option value="parks">Existing Parks</option>
              <option value="schools">Schools</option>
              <option value="hospitals">Hospitals</option>
              <option value="roads">Roads</option>
            </select>
            <label className="block text-slate-400">{t('ana_buffer_dist')}</label>
            <input type="number" value={bufDist} onChange={(e) => setBufDist(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
            <button onClick={runBuffer} className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-500 font-semibold text-white">
              {t('ana_run_buffer')}
            </button>
          </div>
          {bufResult && (
            <div className="bg-navy-950/70 rounded-lg p-3 text-xs space-y-1 border border-slate-800">
              <div>Input Features: <span className="text-white font-semibold">{bufResult.stats.input_features}</span></div>
              <div>Buffer Area: <span className="text-sky-300 font-semibold">{bufResult.stats.buffer_area_sqm.toLocaleString()} m²</span></div>
              <div>Study Area Coverage: <span className="text-emerald-400 font-semibold">{bufResult.stats.study_area_coverage_pct ?? '-'}%</span></div>
            </div>
          )}
        </div>

        {/* 2. Green Space Accessibility */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Footprints className="w-4 h-4 text-emerald-400" />
            <span>{t('ana_acc_title')}</span>
          </div>
          <div className="space-y-2 text-xs">
            <label className="block text-slate-400">{t('ana_walk_thresh')}</label>
            <input type="number" value={accThresh} onChange={(e) => setAccThresh(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
            <button onClick={runAcc} className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">
              {t('ana_run_acc')}
            </button>
          </div>
          {accResult && (
            <div className="bg-navy-950/70 rounded-lg p-3 text-xs space-y-1.5 border border-slate-800">
              <div className="flex justify-between"><span>Served (≤ {accResult.threshold_m}m):</span><span className="text-emerald-400 font-semibold">{accResult.served_count}</span></div>
              <div className="flex justify-between"><span>Underserved:</span><span className="text-red-400 font-semibold">{accResult.underserved_count}</span></div>
              <p className="text-[11px] text-slate-400 pt-1">{accResult.methodology_note}</p>
            </div>
          )}
        </div>

        {/* 3. Hotspot Analysis (Getis-Ord Gi*) */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>{t('ana_hot_title')}</span>
          </div>
          <div className="space-y-2 text-xs">
            <label className="block text-slate-400">{t('ana_target_var')}</label>
            <select value={hotspotMetric} onChange={(e) => setHotspotMetric(e.target.value)} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white">
              <option value="fspi">FSPI Priority Score</option>
              <option value="area_sqm">Parcel Area (m²)</option>
            </select>
            <label className="block text-slate-400">{t('ana_bandwidth')}</label>
            <input type="number" value={hotspotBw} onChange={(e) => setHotspotBw(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
            <button onClick={runHotspot} className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 font-semibold text-white">
              {t('ana_run_hot')}
            </button>
          </div>
          {hotspotResult && (
            <div className="bg-navy-950/70 rounded-lg p-3 text-xs space-y-1 border border-slate-800">
              <div>Significant Hot Spots (p&lt;0.05): <span className="text-red-400 font-semibold">{hotspotResult.significant_hotspots ?? 0}</span></div>
              <div>Significant Cold Spots (p&lt;0.05): <span className="text-sky-400 font-semibold">{hotspotResult.significant_coldspots ?? 0}</span></div>
              <div className="max-h-36 overflow-y-auto mt-2 space-y-1">
                {(hotspotResult.features || []).slice(0, 6).map((f: any) => (
                  <div key={f.space_code} className="flex justify-between text-[11px] border-b border-slate-800/60 pb-1">
                    <span className="text-slate-300">{f.space_code}</span>
                    <span className="text-slate-400">z={f.gi_z_score} · {f.classification}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
