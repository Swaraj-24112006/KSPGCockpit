import React, { useState, useEffect } from 'react';
import {
  Download,
  ShieldCheck,
  FileText,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { Badge, Button, Stat, Tabs } from '../../../ui';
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
    } catch {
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-lg sm:text-xl font-semibold text-ink flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand" />
          <span>Coordinator audit portal</span>
        </h2>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={backendOnline ? 'ok' : 'warn'} dot>
            <Activity className="w-3.5 h-3.5" />
            <span>{backendOnline ? 'Backend connected' : 'Local mode'}</span>
          </Badge>

          <Button type="button" variant="secondary" size="sm" loading={loading} icon={RefreshCw} onClick={fetchAuditData}>
            Refresh
          </Button>

          <Button type="button" variant="secondary" size="sm" icon={Download} onClick={() => handleExport('csv')}>
            Export CSV
          </Button>

          <Button type="button" variant="secondary" size="sm" icon={FileText} onClick={() => handleExport('json')}>
            Export JSON
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Total submissions" value={summary.totalSubmissions} />
        <Stat label="Open deviations" value={summary.openDeviations} tone={summary.openDeviations > 0 ? 'danger' : 'neutral'} />
        <Stat label="In progress" value={summary.inProgressDeviations} tone={summary.inProgressDeviations > 0 ? 'warn' : 'neutral'} />
        <Stat label="Resolved" value={summary.resolvedDeviations} tone="ok" />
        <Stat label="Operators tracked" value={operators.length} />
      </div>

      <Tabs
        value={activeTab}
        onChange={(id) => setActiveTab(id as 'operators' | 'deviations' | 'overview')}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'operators', label: 'Operator audits', count: operators.length },
          { id: 'deviations', label: 'Deviation log', count: deviations.length },
        ]}
      />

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
