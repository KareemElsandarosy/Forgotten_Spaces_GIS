import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';

export const ScenarioPlanningPage: React.FC = () => {
  const { t } = useLang();
  const [scenarios, setScenarios] = useState<any[]>([]);

  useEffect(() => {
    api.getScenarios().then((res) => setScenarios(res.scenarios));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('scen_title')}</h2>
        <p className="text-xs text-slate-400">{t('scen_sub')}</p>
      </div>

      {scenarios[0] && (
        <div className="bg-amber-950/30 border border-amber-700/40 rounded-xl p-3 text-xs text-amber-200">
          {scenarios[0].assumptions}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {scenarios.map((sc) => (
          <div key={sc.name} className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-white">{sc.name}</h3>
              <p className="text-xs text-slate-400 mt-1">{sc.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-navy-950/70 p-2.5 rounded-lg">
                <div className="text-slate-400">Pop. Served</div>
                <div className="text-lg font-bold text-sky-300">{sc.potential_population_served.toLocaleString()}</div>
              </div>
              <div className="bg-navy-950/70 p-2.5 rounded-lg">
                <div className="text-slate-400">New Green Space</div>
                <div className="text-lg font-bold text-emerald-400">{sc.new_green_space_sqm.toLocaleString()} m²</div>
              </div>
              <div className="bg-navy-950/70 p-2.5 rounded-lg">
                <div className="text-slate-400">WHO 9m² Capacity</div>
                <div className="text-sm font-semibold text-white">{sc.who_9sqm_capacity_residents.toLocaleString()} res.</div>
              </div>
              <div className="bg-navy-950/70 p-2.5 rounded-lg">
                <div className="text-slate-400">Est. Cooling</div>
                <div className="text-sm font-semibold text-cyan-300">-{sc.estimated_microclimate_cooling_c} °C</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white mb-3">{t('scen_chart')}</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scenarios}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0b1324', borderColor: '#334155', fontSize: 12 }} />
              <Legend />
              <Bar dataKey="potential_population_served" name="Potential Pop. Served" fill="#38bdf8" />
              <Bar dataKey="underserved_residents_reached" name="Underserved Residents" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
