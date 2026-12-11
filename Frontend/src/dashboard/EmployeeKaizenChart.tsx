import React, { useState, useMemo } from 'react';
import { Kaizen, AnalyticsFilters, EmployeeLeaderboardItem } from '../types';
import {
  Trophy,
  Award,
  Users,
  Search,
  Sparkles,
  TrendingUp,
  IndianRupee,
  ChevronRight,
  Flame,
  ArrowUpDown,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../utils';
import { authFetch } from '../lib/auth';
import { useEmployeeLeaderboard } from './hooks/useAnalytics';
import { AnalyticsSkeleton, AnalyticsError, LastUpdatedBadge } from '../components/charts/AnalyticsStates';

import { EmployeeKaizenPodium } from './EmployeeKaizenPodium';
import { EmployeeKaizenBarPanel } from './EmployeeKaizenBarPanel';
import { EmployeeKaizenRosterTable } from './EmployeeKaizenRosterTable';

interface EmployeeKaizenChartProps {
  filters?: Partial<AnalyticsFilters>;
  onSelectKaizen?: (k: Kaizen | any) => void;
  darkMode?: boolean;
}

export default function EmployeeKaizenChart({
  filters,
  onSelectKaizen,
  darkMode = true
}: EmployeeKaizenChartProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'total' | 'savings' | 'approved'>('total');
  const [loadingKaizenId, setLoadingKaizenId] = useState<number | null>(null);

  // Live aggregated data from backend
  const { data, isLoading, isFetching, error, refetch } = useEmployeeLeaderboard({
    ...filters,
    sort: sortBy
  });

  const kpis = data?.kpis;
  const employees: EmployeeLeaderboardItem[] = data?.employees || [];
  const unassigned = data?.unassigned || { total: 0, savings: 0 };

  // Top 3 for podium (always from full ranked list, independent of search)
  const topThree = useMemo(() => employees.slice(0, 3), [employees]);

  // Top 8 for volume/savings bar chart (always from full ranked list)
  const chartData = useMemo(() => employees.slice(0, 8), [employees]);

  // Max value for horizontal bar scaling based on selected sort metric
  const maxChartCount = useMemo(() => {
    if (chartData.length === 0) return 10;
    if (sortBy === 'savings') {
      return Math.max(...chartData.map(d => d.savings), 1);
    }
    if (sortBy === 'approved') {
      return Math.max(...chartData.map(d => d.approved), 1);
    }
    return Math.max(...chartData.map(d => d.total), 1);
  }, [chartData, sortBy]);

  // Filtered list for the roster table only
  const filteredEmployees = useMemo(() => {
    if (!searchTerm.trim()) return employees;
    const term = searchTerm.toLowerCase().trim();
    return employees.filter(emp => emp.name.toLowerCase().includes(term));
  }, [employees, searchTerm]);

  // Row click: fetch full kaizen by latestKaizenId and pass to onSelectKaizen
  const handleSelectEmployeeKaizen = async (emp: EmployeeLeaderboardItem) => {
    if (!emp.latestKaizenId || !onSelectKaizen) return;
    setLoadingKaizenId(emp.latestKaizenId);
    try {
      let res = await authFetch(`/api/v1/kaizens/${emp.latestKaizenId}/`);
      if (!res.ok && res.status === 404) {
        res = await authFetch(`/api/kaizens/${emp.latestKaizenId}/`);
      }
      if (res.ok) {
        const kaizenData = await res.json();
        onSelectKaizen(kaizenData);
      }
    } catch (err) {
      console.error('Failed to load Kaizen sheet:', err);
    } finally {
      setLoadingKaizenId(null);
    }
  };

  const sortLabel =
    sortBy === 'savings'
      ? 'Highest Savings (₹)'
      : sortBy === 'approved'
      ? 'Most Approved'
      : 'Most Kaizens';

  if (isLoading && !data) {
    return (
      <div className={`rounded-3xl p-6 sm:p-8 ${darkMode ? 'bg-[#031d38] border border-sky-900/60' : 'bg-white border border-slate-200'}`}>
        <AnalyticsSkeleton height="400px" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={`rounded-3xl p-6 sm:p-8 ${darkMode ? 'bg-[#031d38] border border-sky-900/60' : 'bg-white border border-slate-200'}`}>
        <AnalyticsError message={error.message || 'Failed to load employee analytics.'} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div
      id="employee-kaizen-chart-section"
      className={`rounded-3xl p-6 sm:p-8 space-y-8 relative overflow-hidden transition-colors ${
        darkMode
          ? 'bg-gradient-to-b from-[#031d38] via-[#08284d] to-[#04162a] border border-sky-900/60 text-white shadow-2xl'
          : 'bg-white border border-slate-200 text-slate-900 shadow-xs'
      }`}
    >
      {/* Background Glow */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header & Controls */}
      <div
        className={`relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-6 ${
          darkMode ? 'border-sky-800/50' : 'border-slate-100'
        }`}
      >
        <div>
          <div
            className={`inline-flex items-center space-x-2 border px-3 py-1 rounded-full text-xs font-black uppercase font-mono tracking-wider mb-2 ${
              darkMode
                ? 'bg-amber-500/20 border-amber-400/30 text-amber-300'
                : 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-300/40 text-amber-700'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Employee Engagement & Recognition</span>
          </div>
          <div className="flex items-center gap-3">
            <h2
              className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2 ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              <span>👥 Employee-Wise Kaizen Contribution & Leaderboard</span>
            </h2>
            {isFetching && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {data?.generatedAt && (
            <LastUpdatedBadge generatedAt={data.generatedAt} isFetching={isFetching} darkMode={darkMode} />
          )}

          {/* Search box for table roster */}
          <div className="relative w-48 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter roster..."
              className={`w-full rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-amber-500 transition ${
                darkMode
                  ? 'bg-[#031a33] border border-sky-800/80 text-white placeholder-slate-400'
                  : 'bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white'
              }`}
            />
          </div>

          {/* Sorter Dropdown */}
          <div
            className={`flex items-center space-x-1 border rounded-xl px-2.5 py-1 ${
              darkMode ? 'bg-[#031a33] border-sky-800/80' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={`bg-transparent text-xs font-bold focus:outline-none cursor-pointer pr-1 ${
                darkMode ? 'text-sky-200' : 'text-slate-700'
              }`}
            >
              <option value="total" className={darkMode ? 'bg-slate-900 text-white' : ''}>Most Kaizens</option>
              <option value="savings" className={darkMode ? 'bg-slate-900 text-white' : ''}>Highest Savings (₹)</option>
              <option value="approved" className={darkMode ? 'bg-slate-900 text-white' : ''}>Most Approved</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Contributors */}
        <div
          className={`border rounded-2xl p-4 flex items-center space-x-3 ${
            darkMode ? 'bg-[#052345]/80 border-sky-800/50' : 'bg-slate-50/80 border-slate-200/60'
          }`}
        >
          <div className="p-2.5 bg-blue-500/20 text-sky-400 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs font-mono uppercase font-bold ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>Contributors</div>
            <div className={`text-xl font-black font-mono ${darkMode ? 'text-white' : 'text-slate-900'}`}>{kpis?.contributors ?? 0}</div>
          </div>
        </div>

        {/* Top Contributor */}
        <div
          className={`border rounded-2xl p-4 flex items-center space-x-3 ${
            darkMode ? 'bg-[#052345]/80 border-sky-800/50' : 'bg-slate-50/80 border-slate-200/60'
          }`}
        >
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className={`text-xs font-mono uppercase font-bold ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>Top Contributor</div>
            <div className={`text-sm font-black truncate max-w-[130px] ${darkMode ? 'text-white' : 'text-slate-900'}`} title={kpis?.topContributor?.name}>
              {kpis?.topContributor?.name || 'N/A'}
            </div>
            <div className="text-xs text-amber-400 font-bold font-mono">
              {kpis?.topContributor ? `${kpis.topContributor.total} sheets` : '0'}
            </div>
          </div>
        </div>

        {/* Avg per Contributor */}
        <div
          className={`border rounded-2xl p-4 flex items-center space-x-3 ${
            darkMode ? 'bg-[#052345]/80 border-sky-800/50' : 'bg-slate-50/80 border-slate-200/60'
          }`}
        >
          <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs font-mono uppercase font-bold ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>Avg / Contributor</div>
            <div className="text-xl font-black text-emerald-400 font-mono">
              {typeof kpis?.avgPerContributor === 'number' ? kpis.avgPerContributor.toFixed(1) : '0'}
            </div>
          </div>
        </div>

        {/* Per Employee (Headcount-based) */}
        <div
          className={`border rounded-2xl p-4 flex items-center space-x-3 ${
            darkMode ? 'bg-[#052345]/80 border-sky-800/50' : 'bg-slate-50/80 border-slate-200/60'
          }`}
        >
          <div className="p-2.5 bg-cyan-500/20 text-cyan-400 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs font-mono uppercase font-bold ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>Per Employee</div>
            <div className="text-xl font-black text-cyan-400 font-mono">
              {kpis?.perEmployee !== null && kpis?.perEmployee !== undefined ? kpis.perEmployee.toFixed(2) : '—'}
            </div>
          </div>
        </div>

        {/* Audited Savings */}
        <div
          className={`border rounded-2xl p-4 flex items-center space-x-3 ${
            darkMode ? 'bg-[#052345]/80 border-sky-800/50' : 'bg-slate-50/80 border-slate-200/60'
          }`}
        >
          <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <div className={`text-xs font-mono uppercase font-bold ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>Audited Savings</div>
            <div className={`text-sm font-black font-mono ${darkMode ? 'text-sky-200' : 'text-indigo-900'}`}>
              {formatIndianRupeesCompact(kpis?.savings ?? 0)}
            </div>
          </div>
        </div>
      </div>

      <EmployeeKaizenPodium
        topThree={topThree}
        darkMode={darkMode}
        sortLabel={sortLabel}
        loadingKaizenId={loadingKaizenId}
        onSelectEmployeeKaizen={handleSelectEmployeeKaizen}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <EmployeeKaizenBarPanel
          chartData={chartData}
          darkMode={darkMode}
          sortBy={sortBy}
          sortLabel={sortLabel}
          maxChartCount={maxChartCount}
          loadingKaizenId={loadingKaizenId}
          onSelectEmployeeKaizen={handleSelectEmployeeKaizen}
        />
        <EmployeeKaizenRosterTable
          employeesCount={employees.length}
          filteredEmployees={filteredEmployees}
          unassigned={unassigned}
          darkMode={darkMode}
          searchTerm={searchTerm}
          loadingKaizenId={loadingKaizenId}
          canSelectKaizen={Boolean(onSelectKaizen)}
          onSelectEmployeeKaizen={handleSelectEmployeeKaizen}
        />
      </div>
    </div>
  );
}
