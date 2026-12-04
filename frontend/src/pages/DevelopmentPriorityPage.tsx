import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { FspiScore } from '../types/gis';

export const DevelopmentPriorityPage: React.FC = () => {
  const { t } = useLang();
  const [rankings, setRankings] = useState<FspiScore[]>([]);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [rationale, setRationale] = useState('');

  useEffect(() => {
    api.getFspi().then((res) => {
      setRankings(res.rankings);
      setWeights(res.weights);
      setRationale(res.rationale);
    });
  }, []);

  const applyWeights = async () => {
    const res = await api.updateFspiWeights(weights);
    setRankings(res.rankings);
    setWeights(res.weights);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('fspi_title')}</h2>
        <p className="text-xs text-slate-400 mt-0.5">{rationale}</p>
      </div>

      {/* Configurable Weights */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">{t('fspi_weights_title')}</h3>
          <button onClick={applyWeights} className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white">
            {t('fspi_recalc')}
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
          {Object.entries(weights).map(([k, v]) => (
            <div key={k} className="bg-navy-950/70 p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400 capitalize text-[11px]">{k.replace(/_/g, ' ')}</div>
              <input
                type="number"
                step={0.05}
                min={0}
                max={1}
                value={v}
                onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                className="mt-1 w-full bg-navy-900 border border-slate-700 rounded px-2 py-1 text-white font-semibold"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Ranking Table */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Space</th>
                <th className="px-4 py-3">FSPI Score</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Green Gap</th>
                <th className="px-4 py-3">Pop.</th>
                <th className="px-4 py-3">Access</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rankings.map((r) => (
                <tr key={r.space_id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-bold text-slate-300">#{r.rank_order}</td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-sky-300">{r.space_code}</div>
                    <div className="text-slate-400 text-[11px]">{r.name}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-white text-sm">{r.total_score}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      r.priority_class === 'High' ? 'bg-red-500/20 text-red-300' :
                      r.priority_class === 'Medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}>
                      {r.priority_class}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.green_deficiency_score}</td>
                  <td className="px-4 py-3">{r.pop_density_score}</td>
                  <td className="px-4 py-3">{r.accessibility_score}</td>
                  <td className="px-4 py-3">{r.land_area_score}</td>
                  <td className="px-4 py-3 text-slate-300">{(r.data_confidence * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
