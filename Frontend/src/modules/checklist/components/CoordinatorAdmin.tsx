import React, { useState, useEffect } from 'react';
import {
  Users,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  BarChart3,
  FileText,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { Minifactory } from '../types';
import { OperatorAuditEntry, AuditSummary, DeviationEntry } from './admin/coordinatorTypes';
import { CoordinatorOverviewTab } from './admin/CoordinatorOverviewTab';
import { CoordinatorOperatorsTab } from './admin/CoordinatorOperatorsTab';
import { CoordinatorDeviationsTab } from './admin/CoordinatorDeviationsTab';

const API_BASE = import.meta.env.VITE_CHECKLIST_API_URL || '/api/v1/checklist';

interface CoordinatorAdminProps {
  minifactories: Minifactory[];
  selectedMinifactoryId: string;
}

export const CoordinatorAdmin: React.FC<CoordinatorAdminProps> = ({
  minifactories,
  selectedMinifactoryId,
}) => {
  const [operators, setOperators] = useState<OperatorAuditEntry[]>([]);
  const [summary, setSummary] = useState<AuditSummary>({
    totalSubmissions: 0,
    totalDeviations: 0,
    openDeviations: 0,
    inProgressDeviations: 0,
    resolvedDeviations: 0,
  });
  const [deviations, setDeviations] = useState<DeviationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [expandedOperator, setExpandedOperator] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'operators' | 'deviations' | 'overview'>('overview');

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      const [auditRes, devRes] = await Promise.all([
        fetch(`${API_BASE}/admin/audit`),
        fetch(`${API_BASE}/deviations`),
      ]);

      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setOperators(auditData.operators || []);
        setSummary(auditData.summary || summary);
        setBackendOnline(true);
      }

      if (devRes.ok) {
        const devData = await devRes.json();
        setDeviations(devData.deviations || []);
      }
    } catch (err) {
      console.warn('Backend not available, using local data fallback');
      setBackendOnline(false);
      buildLocalFallback();
    } finally {
      setLoading(false);
    }
  };

  const buildLocalFallback = () => {
    const allStations = minifactories.flatMap((mf) =>
      mf.lines.flatMap((l) => l.stations)
    );

    const operatorMap = new Map<string, OperatorAuditEntry>();

    for (const station of allStations) {
      if (!station.operatorId) continue;
      const key = station.operatorId;

      if (!operatorMap.has(key)) {
        operatorMap.set(key, {
          operatorId: station.operatorId,
          operatorName: station.operatorName || 'Unknown',
          submissions: [],
          totalOk: 0,
          totalDeviation: 0,
          avgTime: 0,
          complianceRate: 0,
        });
      }

      const entry = operatorMap.get(key)!;
      if (station.status === 'COMPLETED' || station.status === 'DEVIATION_STOPPED') {
        const isOk = station.status === 'COMPLETED';
        entry.submissions.push({
          id: `local-${station.id}`,
          stationId: station.id,
          stationNumber: station.number,
          lineName: station.lineName,
          submittedAt: station.lastSubmittedAt || new Date().toISOString(),
          overallStatus: isOk ? 'OK' : 'DEVIATION',
          timeTakenSeconds: 0,
          verificationHash: '',
          photoCount:
            station.machineCheckpoints.reduce((n, c) => n + c.photos.length, 0) +
            station.pokayokeCheckpoints.reduce((n, c) => n + c.photos.length, 0),
          isAuthentic: !station.isFlaggedForFalsification,
        });
        if (isOk) entry.totalOk++;
        else entry.totalDeviation++;
      }
    }

    for (const [, entry] of operatorMap) {
      const total = entry.totalOk + entry.totalDeviation;
      entry.complianceRate = total > 0 ? Math.round((entry.totalOk / total) * 100) : 100;
    }

    setOperators(Array.from(operatorMap.values()));

    const localDevs = allStations.flatMap((st) =>
      st.deviations.map((d: any) => ({ ...d }))
    );
    setDeviations(localDevs);

    setSummary({
      totalSubmissions: Array.from(operatorMap.values()).reduce((s, o) => s + o.submissions.length, 0),
      totalDeviations: localDevs.length,
      openDeviations: localDevs.filter((d: any) => d.status === 'Open').length,
      inProgressDeviations: localDevs.filter((d: any) => d.status === 'In Progress').length,
      resolvedDeviations: localDevs.filter((d: any) => d.status === 'Resolved').length,
    });
  };

  useEffect(() => {
    fetchAuditData();
  }, [selectedMinifactoryId]);

  const filteredOperators = operators.filter((op) => {
    const matchesSearch =
      !searchQuery ||
      op.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      op.operatorId.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const handleDeviationUpdate = async (devId: string, newStatus: string) => {
    try {
      const res = await fetch(`${API_BASE}/deviations/${devId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setDeviations((prev) =>
          prev.map((d) => (d.id === devId ? { ...d, status: newStatus as any } : d))
        );
      }
    } catch {
      console.warn('Failed to update deviation (backend offline)');
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const res = await fetch(`${API_BASE}/admin/export?format=${format}`);
      if (res.ok) {
        if (format === 'csv') {
          const text = await res.text();
          const blob = new Blob([text], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `tpm-audit-report-${Date.now()}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        } else {
          const data = await res.json();
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `tpm-audit-report-${Date.now()}.json`;
          a.click();
          URL.revokeObjectURL(url);
        }
      }
    } catch {
      console.warn('Export failed (backend offline)');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-violet-600" />
            Coordinator Audit Portal
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
              backendOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            {backendOnline ? 'Backend Connected' : 'Local Mode'}
          </div>

          <button
            onClick={fetchAuditData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={() => handleExport('csv')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            onClick={() => handleExport('json')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-5 h-5 text-sky-500" />
            <span className="text-xs text-slate-400 font-medium">Total</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{summary.totalSubmissions}</p>
          <p className="text-xs text-slate-500 mt-0.5">Submissions</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            <span className="text-xs text-slate-400 font-medium">Active</span>
          </div>
          <p className="text-2xl font-bold text-rose-600">{summary.openDeviations}</p>
          <p className="text-xs text-slate-500 mt-0.5">Open Deviations</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-5 h-5 text-amber-500" />
            <span className="text-xs text-slate-400 font-medium">WIP</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{summary.inProgressDeviations}</p>
          <p className="text-xs text-slate-500 mt-0.5">In Progress</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            <span className="text-xs text-slate-400 font-medium">Closed</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{summary.resolvedDeviations}</p>
          <p className="text-xs text-slate-500 mt-0.5">Resolved</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-violet-500" />
            <span className="text-xs text-slate-400 font-medium">Operators</span>
          </div>
          <p className="text-2xl font-bold text-violet-600">{operators.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Tracked</p>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 mb-6 w-fit">
        {(['overview', 'operators', 'deviations'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${
              activeTab === tab
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {tab === 'overview' ? 'Overview' : tab === 'operators' ? 'Operator Audits' : 'Deviation Log'}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && <CoordinatorOverviewTab operators={operators} />}

      {activeTab === 'operators' && (
        <CoordinatorOperatorsTab
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filteredOperators={filteredOperators}
          expandedOperator={expandedOperator}
          onToggleExpand={(id) => setExpandedOperator(expandedOperator === id ? null : id)}
        />
      )}

      {activeTab === 'deviations' && (
        <CoordinatorDeviationsTab
          deviations={deviations}
          filterStatus={filterStatus}
          onFilterChange={setFilterStatus}
          onDeviationUpdate={handleDeviationUpdate}
        />
      )}
    </div>
  );
};
