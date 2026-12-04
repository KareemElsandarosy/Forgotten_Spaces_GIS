import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import { useLang } from '../i18n/translations';
import { ForgottenSpace } from '../types/gis';

interface Props {
  onSelectSpace: (space: ForgottenSpace) => void;
}

export const ForgottenSpacesExplorer: React.FC<Props> = ({ onSelectSpace }) => {
  const { t } = useLang();
  const [spaces, setSpaces] = useState<ForgottenSpace[]>([]);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [spaceType, setSpaceType] = useState('');

  useEffect(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (priority) params.priority = priority;
    if (spaceType) params.space_type = spaceType;
    api.getSpaces(params).then((res) => setSpaces(res.spaces));
  }, [search, priority, spaceType]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">{t('exp_title')}</h2>
          <p className="text-xs text-slate-400">{t('exp_sub')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('exp_search')}
              className="pl-8 pr-3 py-1.5 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white"
            />
          </div>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="bg-navy-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            <option value="">{t('exp_all_prio')}</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select value={spaceType} onChange={(e) => setSpaceType(e.target.value)} className="bg-navy-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            <option value="">{t('exp_all_types')}</option>
            <option value="vacant_land">Vacant Land</option>
            <option value="underutilized_space">Underutilized Space</option>
            <option value="abandoned_space">Abandoned Space</option>
          </select>
        </div>
      </div>

      <div className="bg-navy-900 border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Area (m²)</th>
                <th className="px-4 py-3">FSPI</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Recommended Use</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {spaces.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-sky-300">{s.space_code}</td>
                  <td className="px-4 py-3 font-medium text-white">{s.name}</td>
                  <td className="px-4 py-3 text-slate-300">{s.space_type.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-slate-200">{s.area_sqm.toLocaleString()}</td>
                  <td className="px-4 py-3 font-bold text-white">{s.fspi?.total_score ?? '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      s.fspi?.priority_class === 'High' ? 'bg-red-500/20 text-red-300' :
                      s.fspi?.priority_class === 'Medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}>
                      {s.fspi?.priority_class ?? '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-emerald-300">{s.recommended_use}</td>
                  <td className="px-4 py-3 text-slate-400">{s.verification_status}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => onSelectSpace(s)} className="text-sky-400 hover:text-sky-300 font-semibold">
                      {t('exp_inspect')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
