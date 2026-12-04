import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';

export const SuitabilityAnalysisPage: React.FC = () => {
  const { t } = useLang();
  const [results, setResults] = useState<any[]>([]);
  const [ahpRes, setAhpRes] = useState<any>(null);
  const [c12, setC12] = useState(3);
  const [c13, setC13] = useState(5);
  const [c23, setC23] = useState(2);

  useEffect(() => {
    api.evaluateSuitability().then((r) => setResults(r.results));
  }, []);

  const runAhp = async () => {
    const matrix = [
      [1, c12, c13],
      [1 / c12, 1, c23],
      [1 / c13, 1 / c23, 1],
    ];
    const res = await api.calculateAhp(['Green Deficiency', 'Population Density', 'Accessibility'], matrix);
    setAhpRes(res);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('suit_title')}</h2>
        <p className="text-xs text-slate-400">{t('suit_sub')}</p>
      </div>

      {/* AHP Calculator */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">{t('suit_ahp_title')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Green Deficiency vs Pop. Density (1-9)</label>
            <input type="number" min={0.11} max={9} step={0.5} value={c12} onChange={(e) => setC12(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Green Deficiency vs Accessibility (1-9)</label>
            <input type="number" min={0.11} max={9} step={0.5} value={c13} onChange={(e) => setC13(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Pop. Density vs Accessibility (1-9)</label>
            <input type="number" min={0.11} max={9} step={0.5} value={c23} onChange={(e) => setC23(Number(e.target.value))} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" />
          </div>
        </div>
        <button onClick={runAhp} className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white">
          {t('suit_ahp_btn')}
        </button>
        {ahpRes && (
          <div className={`p-3 rounded-lg border text-xs ${ahpRes.is_consistent ? 'bg-emerald-950/30 border-emerald-700/40 text-emerald-200' : 'bg-red-950/30 border-red-700/40 text-red-200'}`}>
            <div className="font-semibold">
              Consistency Ratio (CR): {ahpRes.consistency_ratio} ({ahpRes.is_consistent ? 'Consistent ≤ 0.10' : 'Inconsistent > 0.10'})
            </div>
            <div className="mt-1 text-slate-300">
              Derived Weights: {Object.entries(ahpRes.weights).map(([k, v]) => `${k}: ${(Number(v) * 100).toFixed(1)}%`).join(' · ')}
            </div>
            {ahpRes.warning && <div className="mt-1 font-semibold">{ahpRes.warning}</div>}
          </div>
        )}
      </div>

      {/* Suitability Matrix Table */}
      <div className="bg-navy-900 border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Space</th>
                <th className="px-4 py-3">Top Recommended Use</th>
                <th className="px-4 py-3">Public Park</th>
                <th className="px-4 py-3">Community Garden</th>
                <th className="px-4 py-3">Sports Facility</th>
                <th className="px-4 py-3">Playground</th>
                <th className="px-4 py-3">Community Center</th>
                <th className="px-4 py-3">Parking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {results.map((r) => {
                const byOpt: Record<string, number> = {};
                r.alternatives.forEach((a: any) => (byOpt[a.land_use_option] = a.score));
                return (
                  <tr key={r.space_code} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono text-sky-300">{r.space_code}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-400">{r.recommended_use}</td>
                    <td className="px-4 py-3">{byOpt['Public Park']}</td>
                    <td className="px-4 py-3">{byOpt['Community Garden']}</td>
                    <td className="px-4 py-3">{byOpt['Sports Facility']}</td>
                    <td className="px-4 py-3">{byOpt['Children Playground']}</td>
                    <td className="px-4 py-3">{byOpt['Community Center']}</td>
                    <td className="px-4 py-3">{byOpt['Public Parking']}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
