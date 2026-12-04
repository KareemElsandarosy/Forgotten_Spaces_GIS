import React from 'react';
import {
  LayoutDashboard,
  Map,
  Crosshair,
  ListTree,
  FileSearch,
  Layers,
  Award,
  GitCompare,
  Leaf,
  FileDown,
  Database,
  PlugZap,
  Globe2,
  Languages,
} from 'lucide-react';
import { NavSection } from '../types/gis';
import { navKeyMap, useLang } from '../i18n/translations';

interface LayoutProps {
  active: NavSection;
  onNavigate: (s: NavSection) => void;
  qgisConnected: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavSection; icon: React.ReactNode }[] = [
  { id: 'dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'map', icon: <Map className="w-4 h-4" /> },
  { id: 'analysis', icon: <Crosshair className="w-4 h-4" /> },
  { id: 'explorer', icon: <ListTree className="w-4 h-4" /> },
  { id: 'details', icon: <FileSearch className="w-4 h-4" /> },
  { id: 'suitability', icon: <Layers className="w-4 h-4" /> },
  { id: 'priority', icon: <Award className="w-4 h-4" /> },
  { id: 'scenarios', icon: <GitCompare className="w-4 h-4" /> },
  { id: 'environmental', icon: <Leaf className="w-4 h-4" /> },
  { id: 'reports', icon: <FileDown className="w-4 h-4" /> },
  { id: 'data', icon: <Database className="w-4 h-4" /> },
  { id: 'qgis', icon: <PlugZap className="w-4 h-4" /> },
];

export const Layout: React.FC<LayoutProps> = ({ active, onNavigate, qgisConnected, children }) => {
  const { t, toggleLang, isRtl } = useLang();

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen flex bg-navy-950 text-slate-100">
      <aside className={`w-64 shrink-0 bg-navy-900 ${isRtl ? 'border-l' : 'border-r'} border-slate-800/80 flex flex-col`}>
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-wide text-white truncate">{t('brand_title')}</h1>
              <p className="text-[11px] text-slate-400 truncate">{t('brand_sub')}</p>
            </div>
          </div>
          <button
            onClick={toggleLang}
            title="Switch Language / تغيير اللغة"
            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-sky-600/30 border border-slate-700 hover:border-sky-500/50 text-[11px] font-semibold text-sky-300 transition"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t('lang_btn')}</span>
          </button>
        </div>

        <div className="px-3 py-2.5 border-b border-slate-800/60 bg-navy-950/40">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{t('study_area_label')}</div>
          <div className="text-xs font-medium text-sky-300 mt-0.5">{t('study_area_val')}</div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  isRtl ? 'text-right' : 'text-left'
                } ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                {item.icon}
                <span>{t(navKeyMap[item.id])}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">{t('qgis_mcp')}</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                qgisConnected
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${qgisConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {qgisConnected ? t('connected') : t('readonly')}
            </span>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </main>
    </div>
  );
};
