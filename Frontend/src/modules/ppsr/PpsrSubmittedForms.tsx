import React, { useMemo, useState } from 'react';
import { Eye, Compass, PlusCircle, RefreshCw, Search } from 'lucide-react';
import type { PpsrReport } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Stat,
  Table,
  TableEmpty,
  Td,
  Th,
  Tr,
  type BadgeTone,
} from '../../ui';

interface PpsrSubmittedFormsProps {
  submittedReports: PpsrReport[];
  draftsCount?: number;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
  onStartNew: () => void;
  onOpenDrafts?: () => void;
  onRefresh?: () => Promise<void> | void;
}

function getWorkflowStatusMeta(r: PpsrReport): {
  label: string;
  tone: BadgeTone;
  stripe: 'ok' | 'warn' | 'danger';
} {
  if (r.status === 'Closed') {
    return { label: 'Closed', tone: 'ok', stripe: 'ok' };
  }
  if (r.status === 'In-Progress') {
    return { label: 'In-Progress', tone: 'info', stripe: 'warn' };
  }
  return { label: r.status || 'Open', tone: 'warn', stripe: 'danger' };
}

function getDecisionTone(decision?: string): BadgeTone {
  if (decision === 'Approved') return 'ok';
  if (decision === 'Re-work Needed') return 'danger';
  return 'neutral';
}

function formatSubmissionDate(r: PpsrReport): string {
  const raw = r.openingDate || r.createdAt;
  if (!raw) return 'Not recorded';
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
      const [y, m, d] = raw.trim().split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    const parsed = new Date(raw);
    if (isNaN(parsed.getTime())) return String(raw);
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(raw);
  }
}

export default function PpsrSubmittedForms({
  submittedReports,
  draftsCount = 0,
  onInspectReport,
  onPresentReport,
  onStartNew,
  onOpenDrafts,
  onRefresh,
}: PpsrSubmittedFormsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Open' | 'In-Progress' | 'Closed'>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const counts = useMemo(() => {
    let openCount = 0;
    let inProgressCount = 0;
    let closedCount = 0;
    submittedReports.forEach((r) => {
      if (r.status === 'Closed') closedCount += 1;
      else if (r.status === 'In-Progress') inProgressCount += 1;
      else openCount += 1;
    });
    return {
      total: submittedReports.length,
      openCount,
      inProgressCount,
      closedCount,
    };
  }, [submittedReports]);

  const filteredForms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return submittedReports.filter((r) => {
      const matchesSearch =
        !q ||
        (r.ppsrNo || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.problemStatement || '').toLowerCase().includes(q) ||
        (r.plant || '').toLowerCase().includes(q) ||
        (r.lineStation || '').toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      return true;
    });
  }, [submittedReports, searchTerm, statusFilter]);

  const handleRefreshClick = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="info">My submissions</Badge>
            <span className="text-xs text-ink-muted tabular-nums">
              {submittedReports.length} {submittedReports.length === 1 ? 'form' : 'forms'} submitted
            </span>
          </div>
          <h2 className="text-lg font-semibold text-ink">Submitted PPSR forms</h2>
          <p className="text-xs text-ink-muted">
            View only the PPSR 8D forms you submitted and track their workflow progress from review to closure.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onRefresh && (
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={isRefreshing}
              onClick={handleRefreshClick}
            >
              Refresh
            </Button>
          )}
          {onOpenDrafts && draftsCount > 0 && (
            <Button variant="secondary" onClick={onOpenDrafts}>
              Saved drafts ({draftsCount})
            </Button>
          )}
          <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
            Initiate new PPSR
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat
          label="Total submitted"
          value={counts.total}
          hint="Submitted by your account"
          tone="neutral"
        />
        <Stat
          label="Open / in review"
          value={counts.openCount + counts.inProgressCount}
          hint={`${counts.openCount} Open · ${counts.inProgressCount} In-Progress`}
          tone="warn"
        />
        <Stat
          label="Closed & approved"
          value={counts.closedCount}
          hint="Finalized by Steering Committee"
          tone="ok"
        />
      </div>

      {submittedReports.length === 0 ? (
        <Card padding="md">
          <EmptyState
            title="No submitted PPSR forms yet"
            body="Forms you submit from Initiate 8D Report or promote from My Drafts will appear here with live workflow status."
            action={
              <div className="flex items-center gap-2">
                <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
                  Initiate new PPSR
                </Button>
                {onOpenDrafts && (
                  <Button variant="secondary" onClick={onOpenDrafts}>
                    Open drafts ({draftsCount})
                  </Button>
                )}
              </div>
            }
          />
        </Card>
      ) : (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by PPSR#, title, problem description, or plant..."
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Open' | 'In-Progress' | 'Closed')}
                aria-label="Filter submitted forms by status"
              >
                <option value="ALL">All workflow statuses</option>
                <option value="Open">Open</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Closed">Closed</option>
              </Select>
            </div>
          </div>

          <Table>
            <thead>
              <tr>
                <Th>PPSR reference no.</Th>
                <Th>Form title / problem description</Th>
                <Th>Submission date</Th>
                <Th className="text-center">Workflow status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filteredForms.length === 0 ? (
                <TableEmpty colSpan={5}>
                  No submitted PPSR forms match your search or status filter.
                </TableEmpty>
              ) : (
                filteredForms.map((r) => {
                  const statusMeta = getWorkflowStatusMeta(r);
                  const decisionLabel = r.committeeDecision || 'In Review';
                  return (
                    <Tr
                      key={r.id}
                      status={statusMeta.stripe}
                      onClick={() => onInspectReport && onInspectReport(r)}
                      className="cursor-pointer"
                    >
                      <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">
                        {r.ppsrNo || '—'}
                      </Td>
                      <Td className="max-w-md">
                        <span className="font-semibold text-ink block truncate">
                          {r.title || 'Untitled PPSR report'}
                        </span>
                        <span className="text-xs text-ink-muted line-clamp-2">
                          {r.problemStatement || 'No problem statement recorded.'}
                        </span>
                        {(r.plant || r.lineStation) && (
                          <span className="text-xs text-ink-muted block mt-0.5">
                            {r.plant || 'Plant'}
                            {r.lineStation ? ` · ${r.lineStation}` : ''}
                          </span>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-ink-muted tabular-nums">
                        <span className="block font-medium text-ink">
                          {formatSubmissionDate(r)}
                        </span>
                        {r.status === 'Closed' && r.closingDate && (
                          <span className="block text-ok-ink">
                            Closed: {r.closingDate}
                          </span>
                        )}
                      </Td>
                      <Td className="text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <Badge dot tone={statusMeta.tone}>
                            {statusMeta.label}
                          </Badge>
                          <Badge tone={getDecisionTone(decisionLabel)}>
                            {decisionLabel}
                          </Badge>
                        </div>
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {onInspectReport && (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={Eye}
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectReport(r);
                              }}
                            >
                              View form
                            </Button>
                          )}
                          {onPresentReport && (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={Compass}
                              onClick={(e) => {
                                e.stopPropagation();
                                onPresentReport(r);
                              }}
                            >
                              Present
                            </Button>
                          )}
                        </div>
                      </Td>
                    </Tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
