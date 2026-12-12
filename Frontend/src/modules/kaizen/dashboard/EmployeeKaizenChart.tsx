import { useState, useMemo } from 'react';
import { Trophy } from 'lucide-react';
import type { Kaizen, AnalyticsFilters, EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupeesCompact } from '../../../utils';
import { authFetch } from '../../../lib/auth';
import { useEmployeeLeaderboard } from './hooks/useAnalytics';
import { AnalyticsSkeleton, AnalyticsError, LastUpdatedBadge } from './AnalyticsStates';
import { Card, Input, Select, Spinner, Stat } from '../../../ui';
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
  darkMode = true,
}: EmployeeKaizenChartProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'total' | 'savings' | 'approved'>('total');
  const [loadingKaizenId, setLoadingKaizenId] = useState<number | null>(null);

  const { data, isLoading, isFetching, error, refetch } = useEmployeeLeaderboard({
    ...filters,
    sort: sortBy,
  });

  const kpis = data?.kpis;
  const employees: EmployeeLeaderboardItem[] = data?.employees || [];
  const unassigned = data?.unassigned || { total: 0, savings: 0 };

  const topThree = useMemo(() => employees.slice(0, 3), [employees]);
  const chartData = useMemo(() => employees.slice(0, 8), [employees]);

  const maxChartCount = useMemo(() => {
    if (chartData.length === 0) return 10;
    if (sortBy === 'savings') return Math.max(...chartData.map((d) => d.savings), 1);
    if (sortBy === 'approved') return Math.max(...chartData.map((d) => d.approved), 1);
    return Math.max(...chartData.map((d) => d.total), 1);
  }, [chartData, sortBy]);

  const filteredEmployees = useMemo(() => {
    if (!searchTerm.trim()) return employees;
    const term = searchTerm.toLowerCase().trim();
    return employees.filter((emp) => emp.name.toLowerCase().includes(term));
  }, [employees, searchTerm]);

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
    sortBy === 'savings' ? 'highest savings (₹)' : sortBy === 'approved' ? 'most approved' : 'most Kaizens';

  if (isLoading && !data) {
    return (
      <div data-theme={darkMode ? 'control-room' : undefined}>
        <AnalyticsSkeleton height="h-64" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div data-theme={darkMode ? 'control-room' : undefined}>
        <AnalyticsError message={error.message || 'Failed to load employee analytics.'} onRetry={refetch} />
      </div>
    );
  }

  return (
    <Card
      id="employee-kaizen-chart-section"
      data-theme={darkMode ? 'control-room' : undefined}
      className="space-y-6 bg-canvas"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-brand shrink-0" strokeWidth={1.75} />
          <div>
            <h2 className="text-base font-semibold text-ink">Employee Kaizen contribution and leaderboard</h2>
            <p className="text-xs text-ink-muted">Recognition and audited cost savings by contributor</p>
          </div>
          {isFetching && <Spinner size="sm" />}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data?.generatedAt && <LastUpdatedBadge generatedAt={data.generatedAt} isFetching={isFetching} />}
          <div className="w-48 sm:w-56">
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter roster..."
              aria-label="Filter employee roster"
            />
          </div>
          <div className="w-44">
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'total' | 'savings' | 'approved')}
              aria-label="Sort leaderboard"
            >
              <option value="total">Most Kaizens</option>
              <option value="savings">Highest savings (₹)</option>
              <option value="approved">Most approved</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Stat label="Contributors" value={kpis?.contributors ?? 0} />
        <Stat
          label="Top contributor"
          value={kpis?.topContributor?.name || 'N/A'}
          tone="ok"
          hint={kpis?.topContributor ? `${kpis.topContributor.total} sheets` : '0 sheets'}
        />
        <Stat
          label="Avg per contributor"
          value={typeof kpis?.avgPerContributor === 'number' ? kpis.avgPerContributor.toFixed(1) : '0'}
        />
        <Stat
          label="Per employee"
          value={kpis?.perEmployee !== null && kpis?.perEmployee !== undefined ? kpis.perEmployee.toFixed(2) : '—'}
        />
        <Stat
          label="Audited savings"
          value={formatIndianRupeesCompact(kpis?.savings ?? 0)}
          tone="ok"
        />
      </div>

      <EmployeeKaizenPodium
        topThree={topThree}
        darkMode={darkMode}
        sortLabel={sortLabel}
        loadingKaizenId={loadingKaizenId}
        onSelectEmployeeKaizen={handleSelectEmployeeKaizen}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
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
    </Card>
  );
}
