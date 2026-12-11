import { Sparkles, IndianRupee, TrendingUp, ChevronRight, Loader2 } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupeesCompact } from '../../../utils';
import { CrownIcon } from './EmployeeKaizenRosterTable';

interface EmployeeKaizenPodiumProps {
  topThree: EmployeeLeaderboardItem[];
  darkMode: boolean;
  sortLabel: string;
  loadingKaizenId: number | null;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

export function EmployeeKaizenPodium({
  topThree,
  darkMode,
  sortLabel,
  loadingKaizenId,
  onSelectEmployeeKaizen,
}: EmployeeKaizenPodiumProps) {
  if (topThree.length < 1) return null;
  const handleSelectEmployeeKaizen = onSelectEmployeeKaizen;
  return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                darkMode ? 'text-sky-300' : 'text-slate-500'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Kaizen Champions Podium</span>
            </span>
            <span className={`text-xs font-mono ${darkMode ? 'text-sky-400/60' : 'text-slate-400'}`}>
              Ranked by: {sortLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1st Place - Gold */}
            {topThree[0] && (
              <div
                onClick={() => handleSelectEmployeeKaizen(topThree[0])}
                className={`rounded-3xl p-5 shadow-xs relative overflow-hidden order-1 md:order-2 md:-translate-y-2 cursor-pointer transition ${
                  darkMode
                    ? 'bg-gradient-to-b from-amber-950/40 via-amber-900/20 to-[#04203e] border-2 border-amber-400/80 text-white hover:border-amber-300'
                    : 'bg-gradient-to-b from-amber-50/90 via-amber-50/40 to-white border-2 border-amber-300 text-slate-900 hover:border-amber-400'
                }`}
              >
                <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-400 to-amber-500 text-slate-950 font-black text-xs px-3 py-1 rounded-bl-xl font-mono uppercase flex items-center gap-1 shadow-xs">
                  <CrownIcon /> <span>#1 GOLD CHAMPION</span>
                </div>
                <div className="flex items-center space-x-3 mb-3 mt-2">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black text-base shadow-sm ring-4 ring-amber-200/50">
                    🥇
                  </div>
                  <div className="truncate">
                    <h3 className={`text-sm font-black truncate ${darkMode ? 'text-white' : 'text-slate-900'}`} title={topThree[0].name}>
                      {topThree[0].name}
                    </h3>
                    <div className={`flex items-center space-x-1.5 text-xs font-mono ${darkMode ? 'text-sky-300' : 'text-slate-500'}`}>
                      <span>{topThree[0].departments.join(', ') || 'Plant'}</span>
                    </div>
                  </div>
                </div>
                <div
                  className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t font-mono ${
                    darkMode ? 'border-amber-400/20' : 'border-amber-100'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-amber-400/30' : 'bg-white/80 border-amber-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Total Kaizens</div>
                    <div className="text-lg font-black text-amber-400">{topThree[0].total}</div>
                  </div>
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-amber-400/30' : 'bg-white/80 border-amber-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Savings</div>
                    <div className="text-sm font-black text-emerald-400 truncate">
                      {formatIndianRupeesCompact(topThree[0].savings)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2nd Place - Silver */}
            {topThree[1] && (
              <div
                onClick={() => handleSelectEmployeeKaizen(topThree[1])}
                className={`rounded-3xl p-5 shadow-xs relative overflow-hidden order-2 md:order-1 cursor-pointer transition ${
                  darkMode
                    ? 'bg-gradient-to-b from-slate-900/50 via-slate-800/30 to-[#04203e] border border-slate-500/60 text-white hover:border-slate-400'
                    : 'bg-gradient-to-b from-slate-50 via-slate-50/40 to-white border border-slate-300 text-slate-900 hover:border-slate-400'
                }`}
              >
                <div className="absolute top-0 right-0 bg-slate-200 text-slate-700 font-black text-xs px-3 py-1 rounded-bl-xl font-mono uppercase">
                  #2 SILVER
                </div>
                <div className="flex items-center space-x-3 mb-3 mt-2">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-200 to-slate-400 text-slate-800 flex items-center justify-center font-black text-base shadow-sm ring-4 ring-slate-100/40">
                    🥈
                  </div>
                  <div className="truncate">
                    <h3 className={`text-sm font-black truncate ${darkMode ? 'text-white' : 'text-slate-900'}`} title={topThree[1].name}>
                      {topThree[1].name}
                    </h3>
                    <div className={`flex items-center space-x-1.5 text-xs font-mono ${darkMode ? 'text-sky-300' : 'text-slate-500'}`}>
                      <span>{topThree[1].departments.join(', ') || 'Plant'}</span>
                    </div>
                  </div>
                </div>
                <div
                  className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t font-mono ${
                    darkMode ? 'border-slate-700' : 'border-slate-100'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-slate-700' : 'bg-white/80 border-slate-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Total Kaizens</div>
                    <div className={`text-base font-black ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                      {topThree[1].total}
                    </div>
                  </div>
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-slate-700' : 'bg-white/80 border-slate-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Savings</div>
                    <div className="text-sm font-black text-emerald-400 truncate">
                      {formatIndianRupeesCompact(topThree[1].savings)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3rd Place - Bronze */}
            {topThree[2] && (
              <div
                onClick={() => handleSelectEmployeeKaizen(topThree[2])}
                className={`rounded-3xl p-5 shadow-xs relative overflow-hidden order-3 md:order-3 cursor-pointer transition ${
                  darkMode
                    ? 'bg-gradient-to-b from-orange-950/40 via-orange-900/20 to-[#04203e] border border-orange-500/50 text-white hover:border-orange-400'
                    : 'bg-gradient-to-b from-orange-50/60 via-orange-50/20 to-white border border-orange-200 text-slate-900 hover:border-orange-300'
                }`}
              >
                <div className="absolute top-0 right-0 bg-orange-200 text-orange-800 font-black text-xs px-3 py-1 rounded-bl-xl font-mono uppercase">
                  #3 BRONZE
                </div>
                <div className="flex items-center space-x-3 mb-3 mt-2">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-600 to-orange-700 text-white flex items-center justify-center font-black text-base shadow-sm ring-4 ring-orange-200/40">
                    🥉
                  </div>
                  <div className="truncate">
                    <h3 className={`text-sm font-black truncate ${darkMode ? 'text-white' : 'text-slate-900'}`} title={topThree[2].name}>
                      {topThree[2].name}
                    </h3>
                    <div className={`flex items-center space-x-1.5 text-xs font-mono ${darkMode ? 'text-sky-300' : 'text-slate-500'}`}>
                      <span>{topThree[2].departments.join(', ') || 'Plant'}</span>
                    </div>
                  </div>
                </div>
                <div
                  className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t font-mono ${
                    darkMode ? 'border-orange-500/30' : 'border-orange-100'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-slate-700' : 'bg-white/80 border-orange-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Total Kaizens</div>
                    <div className={`text-base font-black ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                      {topThree[2].total}
                    </div>
                  </div>
                  <div
                    className={`p-2 rounded-xl border ${
                      darkMode ? 'bg-[#031a33]/90 border-slate-700' : 'bg-white/80 border-orange-200/60'
                    }`}
                  >
                    <div className="text-xs text-slate-400 font-bold uppercase">Savings</div>
                    <div className="text-sm font-black text-emerald-400 truncate">
                      {formatIndianRupeesCompact(topThree[2].savings)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
  );
}
