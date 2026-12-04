import React from 'react';
import { FileDown, FileSpreadsheet, Globe } from 'lucide-react';
import { useLang } from '../i18n/translations';

export const ReportsExportsPage: React.FC = () => {
  const { t } = useLang();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('rep_title')}</h2>
        <p className="text-xs text-slate-400">{t('rep_sub')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a
          href="/api/reports/pdf"
          target="_blank"
          rel="noreferrer"
          className="bg-navy-900 hover:bg-navy-800 border border-slate-800 hover:border-sky-500/50 rounded-xl p-5 flex flex-col gap-3 transition"
        >
          <FileDown className="w-6 h-6 text-red-400" />
          <div>
            <div className="text-sm font-bold text-white">{t('rep_pdf')}</div>
            <p className="text-xs text-slate-400 mt-1">Executive summary, FSPI rankings, suitability recommendations, data sources & limitations.</p>
          </div>
          <span className="text-xs font-semibold text-sky-400">Download PDF →</span>
        </a>

        <a
          href="/api/reports/csv"
          target="_blank"
          rel="noreferrer"
          className="bg-navy-900 hover:bg-navy-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-5 flex flex-col gap-3 transition"
        >
          <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
          <div>
            <div className="text-sm font-bold text-white">{t('rep_csv')}</div>
            <p className="text-xs text-slate-400 mt-1">Full tabular export of all identified forgotten spaces, distances, and scores.</p>
          </div>
          <span className="text-xs font-semibold text-emerald-400">Download CSV →</span>
        </a>

        <a
          href="/api/reports/geojson"
          target="_blank"
          rel="noreferrer"
          className="bg-navy-900 hover:bg-navy-800 border border-slate-800 hover:border-amber-500/50 rounded-xl p-5 flex flex-col gap-3 transition"
        >
          <Globe className="w-6 h-6 text-amber-400" />
          <div>
            <div className="text-sm font-bold text-white">{t('rep_geojson')}</div>
            <p className="text-xs text-slate-400 mt-1">EPSG:4326 GeoJSON ready for QGIS, PostGIS, or municipal GIS workflows.</p>
          </div>
          <span className="text-xs font-semibold text-amber-400">Download GeoJSON →</span>
        </a>
      </div>
    </div>
  );
};
