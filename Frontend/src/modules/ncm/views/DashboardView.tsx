import React, { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Download, Search, Settings2 } from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Stat,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { NCM_STATUS_META } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type {
  AnalyticsSummaryDto,
  BatchResponseDto,
  CategoryAgeingThresholdDto,
  DispositionType,
  NcmItemDto,
  NcmStatus,
} from '../types';
import { DashboardAnalytics } from './DashboardAnalytics';
import {
  BulkDispositionDialog,
  BulkSignoffDialog,
  type ThresholdDraft,
  ThresholdsDialog,
} from './DashboardModals';
import { DashboardTable } from './DashboardTable';

interface DashboardViewProps {
  onSelectNcr: (ncrNumber: string) => void;
  onNavigateTab: (
    tab: 'cft_workflow' | 'qa_signoff' | 'exit_gate' | 'documentation'
  ) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onSelectNcr,
  onNavigateTab,
}) => {
  const {
    ncmMe,
    items,
    stats,
    thresholds,
    selectedLineId,
    refreshItemsAndStats,
    refreshMasterdata,
  } = useNcmApi();

  const [analytics, setAnalytics] = useState<AnalyticsSummaryDto | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchResult, setBatchResult] = useState<BatchResponseDto | null>(null);
  const [actionError, setBatchError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [bulkSignoffOpen, setBulkSignoffOpen] = useState(false);
  const [bulkPin, setBulkPin] = useState('');
  const [bulkComments, setBulkComments] = useState('Batch QA Release Sign-off');
  const [bulkSignature, setBulkSignature] = useState<string | null>(null);

  const [bulkDispOpen, setBulkDispOpen] = useState(false);
  const [bulkDispType, setBulkDispType] = useState<DispositionType>('rework');
  const [bulkDispDest, setBulkDispDest] = useState('Rework Cell R-01');
  const [bulkDispNotes, setBulkDispNotes] = useState('Standard batch rework routing');

  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [editingThresholds, setEditingThresholds] = useState<
    Record<number, ThresholdDraft>
  >({});

  const role = ncmMe?.ncm_role;
  const isCoordinator = role === 'ncm_coordinator';
  const isCftMember = role === 'cft_member';
  const isQa = role === 'qa';
  const isScanner = role === 'scanner';

  useEffect(() => {
    if (!isCoordinator) {
      setAnalytics(null);
      return;
    }
    let active = true;
    ncmClient
      .getAnalyticsSummary()
      .then((res) => {
        if (active) setAnalytics(res);
      })
      .catch(() => {
        // Ignore transient analytics error
      });
    return () => {
      active = false;
    };
  }, [items.length, isCoordinator]);

  useEffect(() => {
    const map: Record<number, ThresholdDraft> = {};
    thresholds.forEach((t) => {
      map[t.id] = {
        warning_hours: t.warning_hours,
        critical_hours: t.critical_hours,
        auto_alert_enabled: t.auto_alert_enabled,
      };
    });
    setEditingThresholds(map);
  }, [thresholds]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedLineId !== 'ALL' && item.line_id !== selectedLineId) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        item.ncr_number.toLowerCase().includes(q) ||
        item.serial_number.toLowerCase().includes(q) ||
        item.part_number.toLowerCase().includes(q) ||
        item.part_name.toLowerCase().includes(q) ||
        item.defect_category.toLowerCase().includes(q)
      );
    });
  }, [items, search, selectedLineId, statusFilter, severityFilter]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.slice(0, 100).map((i) => i.id));
    }
  };

  const handleBulkInspection = async () => {
    if (selectedIds.length === 0) return;
    setBusyAction('inspection');
    setBatchError(null);
    try {
      const res = await ncmClient.bulkInspection({
        ids: selectedIds,
        notes: 'Batch visual quarantine verification complete',
      });
      setBatchResult(res);
      setSelectedIds([]);
      await refreshItemsAndStats();
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Bulk inspection failed');
    } finally {
      setBusyAction(null);
    }
  };

  const handleBulkDispositionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setBusyAction('disposition');
    setBatchError(null);
    try {
      const res = await ncmClient.bulkDisposition({
        ids: selectedIds,
        type: bulkDispType,
        target_destination: bulkDispDest,
        routing_instructions: bulkDispNotes,
      });
      setBatchResult(res);
      setBulkDispOpen(false);
      setSelectedIds([]);
      await refreshItemsAndStats();
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Bulk disposition failed');
    } finally {
      setBusyAction(null);
    }
  };

  const handleBulkSignOffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || !bulkSignature) return;
    setBusyAction('signoff');
    setBatchError(null);
    try {
      const res = await ncmClient.bulkSignOff({
        ids: selectedIds,
        comments: bulkComments,
        pin: bulkPin,
        signature: bulkSignature,
      });
      setBatchResult(res);
      setBulkSignoffOpen(false);
      setBulkPin('');
      setSelectedIds([]);
      await refreshItemsAndStats();
    } catch (err) {
      setBatchError(
        err instanceof NcmApiError ? err.message : 'Bulk sign-off failed'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleBulkExit = async () => {
    if (selectedIds.length === 0) return;
    setBusyAction('exit');
    setBatchError(null);
    try {
      const res = await ncmClient.bulkExit({
        ids: selectedIds,
        notes: 'Batch gate dispatch (unsigned items skipped by interlock)',
      });
      setBatchResult(res);
      setSelectedIds([]);
      await refreshItemsAndStats();
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Bulk exit failed');
    } finally {
      setBusyAction(null);
    }
  };

  const handleEscalate = async (item: NcmItemDto) => {
    try {
      await ncmClient.escalateItem(item.id);
      await refreshItemsAndStats();
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Escalation failed');
    }
  };

  const handleSaveThreshold = async (t: CategoryAgeingThresholdDto) => {
    const edited = editingThresholds[t.id];
    if (!edited) return;
    await ncmClient.updateThreshold(t.id, edited);
    await refreshMasterdata();
  };

  const handleResetThresholds = async () => {
    await ncmClient.resetThresholds();
    await refreshMasterdata();
  };

  const canManageThresholds = isCoordinator;

  const openActionRoute = (item: NcmItemDto) => {
    onSelectNcr(item.ncr_number);
    if (isQa) {
      onNavigateTab('qa_signoff');
    } else if (isScanner) {
      onNavigateTab('exit_gate');
    } else if (isCoordinator && item.status === 'cleared_and_issued') {
      onNavigateTab('documentation');
    } else if (isCoordinator && (item.status === 'pending_qa_signoff' || item.status === 'qa_hold')) {
      onNavigateTab('qa_signoff');
    } else {
      onNavigateTab('cft_workflow');
    }
  };

  const activeCount =
    stats?.total_active_count ??
    items.filter((i) => i.status !== 'cleared_and_issued').length;
  const criticalCount = stats?.sla_critical_count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          isCftMember
            ? 'Assigned CFT case dashboard'
            : isQa
              ? 'QA decision overview'
              : isScanner
                ? 'Scanner station summary'
                : 'Quarantine dwell & SLA ageing'
        }
        description={
          isCftMember
            ? 'Scoped strictly to NCM cases assigned to you for CFT review.'
            : isQa
              ? 'Completed CFT submissions and QA review decisions. QA cannot modify CFT actions.'
              : 'Real-time plant NCM metrics, CFT progress, and SLA ageing monitor.'
        }
        actions={
          canManageThresholds ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={Settings2}
                onClick={() => setThresholdModalOpen(true)}
              >
                SLA thresholds
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={() => void ncmClient.downloadAuditCsv()}
              >
                Export audit CSV
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Stat
          label="Active quarantined items"
          value={activeCount}
          tone="neutral"
          hint={`Avg dwell: ${stats?.avg_ageing_hours?.toFixed(1) ?? '0.0'} hrs`}
        />
        <Stat
          label="SLA critical / urgent"
          value={criticalCount}
          tone={criticalCount > 0 ? 'danger' : 'ok'}
          hint={`SLA warning: ${stats?.sla_warning_count ?? 0} · Escalated: ${
            stats?.urgent_escalated_count ?? 0
          }`}
        />
        <Stat
          label="Pending QA sign-off"
          value={stats?.counts_by_status?.pending_qa_signoff ?? 0}
          tone={(stats?.counts_by_status?.pending_qa_signoff ?? 0) > 0 ? 'warn' : 'ok'}
          hint={`Gate ready: ${stats?.counts_by_status?.qa_approved ?? 0}`}
        />
        <Stat
          label="Quarantined value at risk"
          value={`$${Number(stats?.total_value_at_risk_usd ?? 0).toLocaleString()}`}
          tone={(stats?.stagnant_count ?? 0) > 0 ? 'warn' : 'neutral'}
          hint={`Stagnant (>72h): ${stats?.stagnant_count ?? 0}`}
        />
      </div>

      {isCoordinator && <DashboardAnalytics analytics={analytics} />}

      {actionError && (
        <Banner tone="danger" title="Batch operation failed">
          {actionError}
        </Banner>
      )}

      {batchResult && (
        <Card stripe="brand" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">
              Batch result: {batchResult.succeeded_count} succeeded ·{' '}
              {batchResult.skipped_count} skipped · {batchResult.error_count} errors
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setBatchResult(null)}
            >
              Dismiss
            </Button>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1.5">
            {batchResult.results.map((r, idx) => (
              <div
                key={`${r.id}-${idx}`}
                className="flex items-center justify-between gap-2 bg-sunken px-3 py-1.5 rounded border border-line text-xs"
              >
                <span className="font-code text-ink">
                  {r.ncr_number || `#${r.id}`}
                </span>
                <Badge
                  tone={
                    r.status === 'success'
                      ? 'ok'
                      : r.status === 'skipped'
                        ? 'warn'
                        : 'danger'
                  }
                >
                  {r.status} — {r.reason || r.detail || r.error_code || 'OK'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex-1 min-w-[220px] relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search NCR #, serial, part code, defect..."
              className="pl-9"
              aria-label="Search NCR items"
            />
          </div>

          <Select
            aria-label="Filter by NCM status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-auto min-w-[180px]"
          >
            <option value="ALL">All statuses</option>
            {(Object.keys(NCM_STATUS_META) as NcmStatus[]).map((st) => (
              <option key={st} value={st}>
                {NCM_STATUS_META[st].label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-auto min-w-[150px]"
          >
            <option value="ALL">All severities</option>
            <option value="Minor">Minor</option>
            <option value="Major">Major</option>
            <option value="Critical">Critical</option>
          </Select>
        </div>

        {selectedIds.length > 0 && !isCoordinator && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink">
              <CheckSquare className="w-4 h-4" />
              {selectedIds.length} selected (max 100)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isCftMember && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={busyAction === 'inspection'}
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleBulkInspection()}
                  >
                    Batch inspect
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => setBulkDispOpen(true)}
                  >
                    Batch submit to QA
                  </Button>
                </>
              )}
              {isQa && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={Boolean(busyAction)}
                  onClick={() => setBulkSignoffOpen(true)}
                >
                  Batch QA approve
                </Button>
              )}
              {isScanner && (
                <Button
                  variant="primary"
                  size="sm"
                  loading={busyAction === 'exit'}
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleBulkExit()}
                >
                  Batch outward exit
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>

      <DashboardTable
        filteredItems={filteredItems}
        selectedIds={selectedIds}
        toggleSelect={toggleSelect}
        toggleSelectAll={toggleSelectAll}
        openActionRoute={openActionRoute}
        onEscalate={isCoordinator ? handleEscalate : undefined}
        showSelection={!isCoordinator}
      />

      <BulkDispositionDialog
        open={bulkDispOpen}
        onClose={() => setBulkDispOpen(false)}
        selectedCount={selectedIds.length}
        bulkDispType={bulkDispType}
        setBulkDispType={setBulkDispType}
        bulkDispDest={bulkDispDest}
        setBulkDispDest={setBulkDispDest}
        bulkDispNotes={bulkDispNotes}
        setBulkDispNotes={setBulkDispNotes}
        busy={busyAction === 'disposition'}
        onSubmit={handleBulkDispositionSubmit}
      />

      <BulkSignoffDialog
        open={bulkSignoffOpen}
        onClose={() => setBulkSignoffOpen(false)}
        selectedCount={selectedIds.length}
        bulkComments={bulkComments}
        setBulkComments={setBulkComments}
        bulkPin={bulkPin}
        setBulkPin={setBulkPin}
        bulkSignature={bulkSignature}
        setBulkSignature={setBulkSignature}
        busy={busyAction === 'signoff'}
        onSubmit={handleBulkSignOffSubmit}
      />

      <ThresholdsDialog
        open={thresholdModalOpen}
        onClose={() => setThresholdModalOpen(false)}
        thresholds={thresholds}
        editingThresholds={editingThresholds}
        setEditingThresholds={setEditingThresholds}
        onSave={handleSaveThreshold}
        onReset={handleResetThresholds}
      />
    </div>
  );
};
