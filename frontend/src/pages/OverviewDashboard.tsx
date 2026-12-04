import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { MapPin, Maximize2, AlertTriangle, Users, Trees, Sprout } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { DashboardOverview, NavSection } from '../types/gis';

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#14b8a6'];

interface Props {
  onNavigate: (s: NavSection) => void;
}

export const OverviewDashboard: React.FC<Props> = ({ onNavigate }) => {
  const { t } = useLang();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getDashboard().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div className="p-6 bg-red-950/40 border border-red-700/40 rounded-xl text-red-200">{error}</div>;
  }
  if (!data) {
    return <div className="p-8 text-slate-400 text-sm">Loading New Damietta spatial intelligence...</div>;
  }

  const k = data.kpis;
  const kpiCards = [
    { label: t('kpi_total_spaces'), value: k.total_identified_spaces, icon: <MapPin className="w-4 h-4 text-sky-400" />, sub: t('study_area_val') },
    { label: t('kpi_total_area'), value: `${k.total_vacant_underutilized_area_sqm.toLocaleString()} m²`, icon: <Maximize2 className="w-4 h-4 text-amber-400" />, sub: 'EPSG:32636' },
    { label: t('kpi_high_prio'), value: k.high_priority_spaces, icon: <AlertTriangle className="w-4 h-4 text-red-400" />, sub: 'FSPI ≥ 70' },
    { label: t('kpi_med_low'), value: `${k.medium_priority_spaces} / ${k.low_priority_spaces}`, icon: <AlertTriangle className="w-4 h-4 text-yellow-400" />, sub: 'Med (45-69) / Low (<45)' },
    { label: t('kpi_pop_served'), value: k.population_potentially_served.toLocaleString(), icon: <Users className="w-4 h-4 text-indigo-400" />, sub: '500m' },
    { label: t('kpi_existing_green'), value: `${k.total_existing_green_space_sqm.toLocaleString()} m²`, icon: <Trees className="w-4 h-4 text-emerald-400" />, sub: 'OSM' },
    { label: t('kpi_potential_green'), value: `${k.potential_additional_green_space_sqm.toLocaleString()} m²`, icon: <Sprout className="w-4 h-4 text-lime-400" />, sub: 'FSPI / Suitability' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">{t('dash_title')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('dash_sub')} — {t('study_area_val')}
          </p>
        </div>
        <button
          onClick={() => onNavigate('map')}
          className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition"
        >
          {t('dash_open_map')}
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((c) => (
          <div key={c.label} className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{c.label}</span>
              {c.icon}
            </div>
            <div className="text-2xl font-bold text-white mt-2">{c.value}</div>
            <div className="text-[11px] text-slate-500 mt-1">{c.sub}</div>
          </div>
        ))}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('kpi_ingested')}</div>
          <div className="text-2xl font-bold text-white mt-2">
            {(data.data_counts.buildings + data.data_counts.roads + data.data_counts.landuse_polygons).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data.data_counts.buildings} buildings · {data.data_counts.roads} roads · {data.data_counts.landuse_polygons} landuse
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3">{t('chart_priority')}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.charts.priority_distribution} dataKey="count" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                  {data.charts.priority_distribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0b1324', borderColor: '#334155', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3">{t('chart_landuse')}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.landuse_distribution}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0b1324', borderColor: '#334155', fontSize: 12 }} />
                <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-white mb-3">{t('chart_recommended')}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.recommended_distribution} layout="vertical">
                <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0b1324', borderColor: '#334155', fontSize: 12 }} />
                <Bar dataKey="count" fill="#22c55e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
