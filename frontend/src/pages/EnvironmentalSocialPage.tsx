import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';

export const EnvironmentalSocialPage: React.FC = () => {
  const { t } = useLang();
  const [equity, setEquity] = useState<any>(null);

  useEffect(() => {
    api.getEnvironmentalEquity().then(setEquity);
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">{t('env_title')}</h2>
        <p className="text-xs text-slate-400">
          {t('env_sub')}
        </p>
      </div>

      {equity && (
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">{t('env_equity_title')}</h3>
          <p className="text-xs text-slate-400">{equity.denominator_documentation}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Neighborhood / Zone</th>
                  <th className="px-4 py-2.5">Candidate Spaces</th>
                  <th className="px-4 py-2.5">Total Area (m²)</th>
                  <th className="px-4 py-2.5">Est. Pop Density (/km²)</th>
                  <th className="px-4 py-2.5">Avg Nearest Park (m)</th>
                  <th className="px-4 py-2.5">Avg FSPI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {equity.neighborhoods.map((n: any) => (
                  <tr key={n.neighborhood}>
                    <td className="px-4 py-2.5 font-medium text-white">{n.neighborhood}</td>
                    <td className="px-4 py-2.5">{n.candidate_spaces}</td>
                    <td className="px-4 py-2.5">{n.total_area_sqm.toLocaleString()}</td>
                    <td className="px-4 py-2.5">{n.avg_pop_density_sqkm.toLocaleString()}</td>
                    <td className="px-4 py-2.5">{n.avg_nearest_park_m ?? 'Not mapped in OSM'}</td>
                    <td className="px-4 py-2.5 font-bold text-sky-300">{n.avg_fspi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-white">{t('env_sat_title')}</h3>
          <p className="text-slate-400">
            No Sentinel-2 / Landsat GeoTIFF raster is currently uploaded for New Damietta. Upload a GeoTIFF via Data Management
            or run the QGIS Raster Processing tool to populate per-parcel NDVI and Land Surface Temperature (LST °C).
          </p>
          <p className="text-amber-300 text-[11px]">
            Note: Land Surface Temperature (LST) from thermal bands is distinct from measured near-surface air temperature.
          </p>
        </div>
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-white">{t('env_measured_title')}</h3>
          <ul className="list-disc pl-4 text-slate-300 space-y-1">
            <li><strong>Measured:</strong> Parcel geometry, area (EPSG:32636), road network distances, building footprints (OSM).</li>
            <li><strong>Estimated:</strong> Population density proxy (400m building count), WHO 9 m²/person green capacity.</li>
            <li><strong>Hypothetical:</strong> Scenario cooling & underserved population reach projections.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
