import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { ForgottenSpace } from '../types/gis';

interface Props {
  spaceId: number | null;
}

export const SpaceDetailsPage: React.FC<Props> = ({ spaceId }) => {
  const { t } = useLang();
  const [detail, setDetail] = useState<any>(null);
  const [status, setStatus] = useState('unverified');
  const [spaceType, setSpaceType] = useState('vacant_land');
  const [notes, setNotes] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      let id = spaceId;
      if (!id) {
        const list = await api.getSpaces();
        id = list.spaces[0]?.id;
      }
      if (!id) return;
      const d = await api.getSpaceDetail(id);
      setDetail(d);
      setStatus(d.space.verification_status);
      setSpaceType(d.space.space_type);
      setNotes(d.space.notes || '');
    };
    load();
  }, [spaceId]);

  if (!detail) return <div className="p-6 text-slate-400 text-xs">Select a space to inspect its profile...</div>;

  const s: ForgottenSpace = detail.space;
  const suit = detail.suitability;

  const handleSave = async () => {
    const updated = await api.updateSpace(s.id, {
      verification_status: status,
      space_type: spaceType,
      notes,
      reviewer_name: 'GIS Analyst',
    });
    setDetail({ ...detail, space: updated });
    setSavedMsg('Verification & attributes saved.');
    setTimeout(() => setSavedMsg(null), 3000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-xs font-mono text-sky-400">{s.space_code}</span>
          <h2 className="text-xl font-bold text-white">{s.name}</h2>
          <p className="text-xs text-slate-400">{s.neighborhood} · Coords: {s.centroid_lat}, {s.centroid_lon} · Method: {s.detection_method}</p>
        </div>
        <div className="bg-navy-900 border border-slate-700 rounded-xl px-4 py-2 text-right">
          <div className="text-[11px] text-slate-400">FSPI Priority Score</div>
          <div className="text-2xl font-bold text-white">{s.fspi?.total_score ?? '-'} <span className="text-xs text-sky-400">/ 100</span></div>
        </div>
      </div>

      <div className="bg-amber-950/30 border border-amber-700/40 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
        <span>{s.uncertainty_note}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Metrics */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-white">{t('det_metrics')}</h3>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Area (EPSG:32636)</span><span className="text-white font-semibold">{s.area_sqm.toLocaleString()} m²</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Perimeter / Compactness</span><span className="text-white">{s.perimeter_m} m / {s.compactness_index}</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Nearest Road</span><span className="text-white">{s.nearest_road_m ?? '-'} m</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Nearest Residential</span><span className="text-white">{s.nearest_residential_m ?? '-'} m</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Nearest Park (Euclidean)</span><span className="text-white">{s.nearest_park_m ?? 'Not mapped in OSM'}</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Network Walk to Park</span><span className="text-white">{s.network_walk_park_m ?? 'N/A'}</span></div>
          <div className="flex justify-between py-1 border-b border-slate-800/60"><span className="text-slate-400">Pop. Density (400m proxy)</span><span className="text-white">{s.pop_density_sqkm.toLocaleString()} /km²</span></div>
          <div className="flex justify-between py-1"><span className="text-slate-400">Potential Pop. Served</span><span className="text-emerald-400 font-semibold">{s.estimated_pop_served.toLocaleString()}</span></div>
        </div>

        {/* Suitability Alternatives */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">{t('det_suitability')}</h3>
          <p className="text-[11px] text-slate-400">{suit.recommendation_rationale}</p>
          <div className="space-y-2">
            {suit.alternatives.map((a: any) => (
              <div key={a.land_use_option} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-200 font-medium">{a.land_use_option}</span>
                  <span className="text-sky-300 font-bold">{a.score}/100</span>
                </div>
                <div className="w-full bg-navy-950 rounded-full h-2">
                  <div className="bg-sky-500 h-2 rounded-full" style={{ width: `${a.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verification Form */}
        <div className="bg-navy-900 border border-slate-800/80 rounded-xl p-4 space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-white">{t('det_verification')}</h3>
          <div>
            <label className="block text-slate-400 mb-1">Space Classification</label>
            <select value={spaceType} onChange={(e) => setSpaceType(e.target.value)} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-2 text-white">
              <option value="vacant_land">Vacant Land</option>
              <option value="underutilized_space">Underutilized Space</option>
              <option value="abandoned_space">Abandoned Space</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Verification Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-navy-950 border border-slate-700 rounded-lg px-2.5 py-2 text-white">
              <option value="unverified">Unverified</option>
              <option value="field_pending">Field Verification Pending</option>
              <option value="verified_vacant">Verified Vacant</option>
              <option value="verified_underutilized">Verified Underutilized</option>
              <option value="verified_abandoned">Verified Abandoned</option>
              <option value="rejected">Rejected (False Positive)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Verification Notes</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-navy-950 border border-slate-700 rounded-lg p-2 text-white" />
          </div>
          <button onClick={handleSave} className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">
            {t('det_save_verif')}
          </button>
          {savedMsg && (
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
