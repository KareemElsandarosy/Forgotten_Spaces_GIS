import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';

export const DataManagementPage: React.FC = () => {
  const { t } = useLang();
  const [sources, setSources] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [datasetName, setDatasetName] = useState('');
  const [uploadRes, setUploadRes] = useState<any>(null);

  const load = () => {
    api.getDataSources().then((res) => {
      setSources(res.data_sources);
      setHistory(res.processing_history);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await api.uploadGeoJson(file, datasetName || file.name);
    setUploadRes(res);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('data_title')}</h2>
        <p className="text-xs text-slate-400">{t('data_sub')}</p>
      </div>

      {/* Upload */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Upload className="w-4 h-4 text-sky-400" />
          <span>{t('data_upload')}</span>
        </h3>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            placeholder="Dataset Name (e.g., New Damietta Parks)"
            className="bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-white w-72"
          />
          <input type="file" accept=".geojson,.json" onChange={handleUpload} className="text-slate-300" />
        </div>
        {uploadRes && (
          <div className="bg-navy-950/70 border border-slate-800 rounded-lg p-3 text-xs">
            Imported <strong>{uploadRes.dataset.name}</strong>: {uploadRes.valid_features}/{uploadRes.total_features} valid features.
          </div>
        )}
      </div>

      {/* Sources Table */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800/80 text-sm font-semibold text-white">{t('data_sources')}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Dataset</th>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">CRS</th>
                <th className="px-4 py-2.5">Records</th>
                <th className="px-4 py-2.5">License</th>
                <th className="px-4 py-2.5">Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-medium text-white">{s.name}</td>
                  <td className="px-4 py-2.5 text-slate-300">{s.provider}</td>
                  <td className="px-4 py-2.5 font-mono text-sky-300">{s.crs}</td>
                  <td className="px-4 py-2.5">{s.record_count}</td>
                  <td className="px-4 py-2.5">{s.license}</td>
                  <td className="px-4 py-2.5 text-slate-400">{s.limitations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Processing History */}
      {history.length > 0 && (
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-white">{t('data_history')}</h3>
          <div className="space-y-1.5 text-xs">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="flex justify-between bg-navy-950/60 px-3 py-2 rounded">
                <span className="text-slate-200">{h.job_name} <span className="text-slate-500">({h.engine})</span></span>
                <span className={h.status === 'success' ? 'text-emerald-400' : 'text-red-400'}>{h.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
