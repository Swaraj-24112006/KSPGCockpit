import React, { useMemo, useState } from 'react';
import { Eye, FileEdit, PlusCircle, Search } from 'lucide-react';
import type { Kaizen } from '../../types';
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
import { formatIndianRupees } from '../../lib/format';

interface SubmittedFormsProps {
  submittedKaizens: Kaizen[];
  draftsCount?: number;
  onInspectKaizen: (kaizen: Kaizen) => void;
  onContinueRework?: (kaizen: Kaizen) => void;
  onStartNew: () => void;
  onOpenDrafts?: () => void;
}

function getStatusMeta(k: Kaizen): {
  label: string;
  tone: BadgeTone;
  stripe?: 'ok' | 'warn' | 'danger';
} {
  const raw = (k.rawStatus || k.status || '').toLowerCase().trim();
  if (raw === 'closed' || k.status === 'Closed') {
    return { label: k.statusDisplay || 'Closed', tone: 'neutral', stripe: 'ok' };
  }
  if (raw === 'approved' || k.status === 'Approved') {
    return { label: k.statusDisplay || 'Approved', tone: 'ok', stripe: 'ok' };
  }
  if (raw === 'good_point' || raw === 'good point' || k.status === 'Good Point') {
    return { label: k.statusDisplay || 'Good point', tone: 'ok', stripe: 'ok' };
  }
  if (raw === 'rejected' || k.status === 'Rejected') {
    return { label: k.statusDisplay || 'Rejected', tone: 'danger', stripe: 'danger' };
  }
  if (raw === 'rework') {
    return { label: k.statusDisplay || 'Returned for rework', tone: 'warn', stripe: 'warn' };
  }
  if (raw === 'submitted') {
    return { label: k.statusDisplay || 'Submitted', tone: 'info', stripe: 'warn' };
  }
  return { label: k.statusDisplay || 'Pending review', tone: 'warn', stripe: 'warn' };
}

function formatSubmissionDate(k: Kaizen): string {
  const raw = k.submittedAt || k.suggestionDate || k.createdAt;
  if (!raw) return 'Not recorded';
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(raw);
  }
}

export default function SubmittedForms({
  submittedKaizens,
  draftsCount = 0,
  onInspectKaizen,
  onContinueRework,
  onStartNew,
  onOpenDrafts,
}: SubmittedFormsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const counts = useMemo(() => {
    let inReview = 0;
    let completed = 0;
    let rejected = 0;
    submittedKaizens.forEach((k) => {
      const raw = (k.rawStatus || k.status || '').toLowerCase().trim();
      if (raw === 'rejected' || k.status === 'Rejected') rejected += 1;
      else if (
        raw === 'approved' ||
        raw === 'good_point' ||
        raw === 'good point' ||
        raw === 'closed' ||
        k.status === 'Approved' ||
        k.status === 'Good Point' ||
        k.status === 'Closed'
      ) {
        completed += 1;
      } else {
        inReview += 1;
      }
    });
    return {
      total: submittedKaizens.length,
      inReview,
      completed,
      rejected,
    };
  }, [submittedKaizens]);

  const filteredForms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return submittedKaizens.filter((k) => {
      const matchesSearch =
        !q ||
        (k.srNo || '').toLowerCase().includes(q) ||
        (k.title || '').toLowerCase().includes(q) ||
        (k.area || '').toLowerCase().includes(q) ||
        (k.minifactory || '').toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (statusFilter === 'ALL') return true;
      const raw = (k.rawStatus || k.status || '').toLowerCase().trim();
      if (statusFilter === 'IN_REVIEW') {
        return raw === 'submitted' || raw === 'pending' || raw === 'rework';
      }
      if (statusFilter === 'CLOSED_APPROVED') {
        return raw === 'approved' || raw === 'good_point' || raw === 'good point' || raw === 'closed';
      }
      return raw === statusFilter;
    });
  }, [submittedKaizens, searchTerm, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="info">My submissions</Badge>
            <span className="text-xs font-code text-ink-muted">
              {submittedKaizens.length} {submittedKaizens.length === 1 ? 'form' : 'forms'} submitted
            </span>
          </div>
          <h2 className="text-lg font-semibold text-ink">Submitted Kaizen forms</h2>
          <p className="text-xs text-ink-muted">
            Track workflow progress and review outcomes for the Kaizen forms you submitted.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenDrafts && draftsCount > 0 && (
            <Button variant="secondary" onClick={onOpenDrafts}>
              Saved drafts ({draftsCount})
            </Button>
          )}
          <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
            Raise Kaizen form
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Total submitted" value={counts.total} />
        <Stat label="In review / rework" value={counts.inReview} tone={counts.inReview > 0 ? 'warn' : 'neutral'} />
        <Stat label="Approved / closed" value={counts.completed} tone="ok" />
        <Stat label="Rejected" value={counts.rejected} tone={counts.rejected > 0 ? 'danger' : 'neutral'} />
      </div>

      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by ID, title, area, or minifactory..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-52">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="IN_REVIEW">In review &amp; rework</option>
              <option value="submitted">Submitted</option>
              <option value="pending">Pending review</option>
              <option value="rework">Returned for rework</option>
              <option value="CLOSED_APPROVED">Approved &amp; closed</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>
        </div>

        <div className="text-xs text-ink-muted">
          Showing <span className="font-semibold text-ink tabular-nums">{filteredForms.length}</span> of{' '}
          <span className="tabular-nums">{submittedKaizens.length}</span> forms
        </div>
      </Card>

      {submittedKaizens.length === 0 ? (
        <Card padding="md">
          <EmptyState
            title="No submitted Kaizen forms yet"
            body="Once you complete and submit a Kaizen sheet, it will appear here with live review status updates."
            action={
              <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
                Raise Kaizen form
              </Button>
            }
          />
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table>
            <thead>
              <tr>
                <Th>Form ID</Th>
                <Th>Kaizen title</Th>
                <Th>Submission date</Th>
                <Th>Workflow status</Th>
                <Th>Classification</Th>
                <Th numeric>Cost saving</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {filteredForms.length === 0 ? (
                <TableEmpty colSpan={7}>
                  No submitted Kaizen forms match your current search or filter.
                </TableEmpty>
              ) : (
                filteredForms.map((k) => {
                  const meta = getStatusMeta(k);
                  const isRework = (k.rawStatus || '').toLowerCase().trim() === 'rework';
                  return (
                    <Tr
                      key={k.id}
                      status={meta.stripe}
                      onClick={() => onInspectKaizen(k)}
                      className="cursor-pointer"
                    >
                      <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">
                        {k.srNo}
                      </Td>
                      <Td className="max-w-md">
                        <div className="font-medium text-ink truncate">{k.title || 'Untitled Kaizen'}</div>
                        <div className="text-xs text-ink-muted truncate">
                          {k.minifactory}
                          {k.area ? ` · ${k.area}` : ''}
                        </div>
                      </Td>
                      <Td className="font-code text-xs text-ink-muted whitespace-nowrap">
                        {formatSubmissionDate(k)}
                      </Td>
                      <Td className="whitespace-nowrap">
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <Badge
                          tone={
                            k.classification === 'Kaizen'
                              ? 'ok'
                              : k.classification === 'Good Point'
                                ? 'warn'
                                : k.classification === 'None'
                                  ? 'danger'
                                  : 'neutral'
                          }
                        >
                          {k.classification}
                        </Badge>
                      </Td>
                      <Td numeric className="font-semibold text-ok-ink whitespace-nowrap">
                        {k.costSave > 0 ? formatIndianRupees(k.costSave) : '-'}
                      </Td>
                      <Td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-2">
                          {isRework && onContinueRework && (
                            <Button
                              size="sm"
                              variant="primary"
                              icon={FileEdit}
                              onClick={() => onContinueRework(k)}
                            >
                              Edit &amp; resubmit
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Eye}
                            onClick={() => onInspectKaizen(k)}
                          >
                            View form
                          </Button>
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
