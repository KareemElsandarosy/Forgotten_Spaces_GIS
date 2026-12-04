import React, { useEffect, useState } from 'react';
import { RefreshCw, Play, Camera, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { QgisStatus } from '../types/gis';

interface Props {
  onStatusChange: (connected: boolean) => void;
}

export const QgisConnectionPage: React.FC<Props> = ({ onStatusChange }) => {
  const { t } = useLang();
  const [status, setStatus] = useState<QgisStatus | null>(null);
  const [layers, setLayers] = useState<any[]>([]);
  const [modelRes, setModelRes] = useState<any>(null);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const s = await api.getQgisStatus();
      setStatus(s);
      onStatusChange(s.connected);
      if (s.connected) {
        const l = await api.getQgisLayers();
        setLayers(l.layers || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const runModel = async () => {
    setLoading(true);
    try {
      const res = await api.runEvaluationModel();
      setModelRes(res);
    } finally {
      setLoading(false);
    }
  };

  const captureCanvas = async () => {
    const res = await api.getQgisScreenshot();
    if (res.image_base64) {
      setScreenshot(`data:image/png;base64,${res.image_base64}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">{t('qgis_title')}</h2>
          <p className="text-xs text-slate-400">
            {t('qgis_sub')}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={refresh} disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t('qgis_refresh')}
          </button>
          <button onClick={runModel} disabled={loading || !status?.connected} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white">
            <Play className="w-3.5 h-3.5" />
            {t('qgis_run_model')}
          </button>
          <button onClick={captureCanvas} disabled={!status?.connected} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-xs font-semibold text-white">
            <Camera className="w-3.5 h-3.5" />
            {t('qgis_capture')}
          </button>
        </div>
      </div>

      {status && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">MCP Connection</span>
              {status.connected ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold"><CheckCircle2 className="w-4 h-4" /> Connected</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-400 font-semibold"><XCircle className="w-4 h-4" /> Disconnected</span>
              )}
            </div>
            <div>QGIS Version: <span className="text-white font-semibold">{status.qgis_version ?? '-'}</span></div>
            <div>Socket: <span className="font-mono text-sky-300">{status.host}:{status.port}</span></div>
            <div>Loaded Plugins: <span className="text-white">{status.plugins_count ?? '-'}</span></div>
            {status.error && <div className="text-red-300 bg-red-950/40 p-2 rounded">{status.error}</div>}
          </div>

          <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
            <div className="text-slate-400 font-semibold">Active QGIS Project</div>
            <div>Title: <span className="text-white">{status.project?.title ?? '-'}</span></div>
            <div>Project CRS: <span className="font-mono text-sky-300">{status.project?.crs ?? '-'}</span></div>
            <div>Loaded Layers: <span className="text-white font-semibold">{status.layers_count}</span></div>
            <div className="text-[11px] text-slate-400 truncate">File: {status.project?.filename}</div>
          </div>

          <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
            <div className="text-slate-400 font-semibold">PostgreSQL / PostGIS</div>
            <div>Status: {status.postgis.connected ? <span className="text-emerald-400 font-semibold">Connected</span> : <span className="text-amber-400">Configured in QGIS ({status.connections.length} conn)</span>}</div>
            {status.postgis.postgis_version && <div className="text-white">PostGIS: {status.postgis.postgis_version}</div>}
            {status.postgis.error && <div className="text-[11px] text-slate-400">Set DATABASE_URL password in backend/.env for direct API SQL sync.</div>}
          </div>
        </div>
      )}

      {modelRes && (
        <div className="bg-emerald-950/30 border border-emerald-700/40 rounded-xl p-4 text-xs space-y-2">
          <div className="font-bold text-emerald-300">{modelRes.model} — Executed Successfully</div>
          {modelRes.steps.map((st: any) => (
            <div key={st.step} className="text-slate-200">✓ {st.step} {st.output ? `→ ${st.output}` : ''}</div>
          ))}
        </div>
      )}

      {screenshot && (
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-2">Live QGIS Desktop Canvas Render</h3>
          <img src={screenshot} alt="QGIS Canvas" className="rounded-lg border border-slate-700 max-h-96" />
        </div>
      )}

      {layers.length > 0 && (
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 text-sm font-semibold text-white">{t('qgis_loaded_layers')}</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Features</th>
                <th className="px-4 py-2.5">Visible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {layers.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 text-white font-medium">{l.name}</td>
                  <td className="px-4 py-2 text-slate-300">{l.type}</td>
                  <td className="px-4 py-2 text-sky-300">{l.feature_count ?? '-'}</td>
                  <td className="px-4 py-2">{l.visible ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
