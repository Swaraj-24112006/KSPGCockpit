import React, { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Eye, Presentation, Search } from 'lucide-react';
import type { PpsrReport } from '../../types';
import {
  Badge,
  Banner,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Input,
  Stat,
  Table,
  TableEmpty,
  Tabs,
  Td,
  Textarea,
  Th,
  Tr,
} from '../../ui';

interface PpsrCoordinatorClosureProps {
  reports: PpsrReport[];
  onCloseReport?: (id: string, closingDate: string, remarks?: string) => Promise<boolean> | void;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
}

function formatDisplayDate(raw?: string): string {
  if (!raw) return 'Not recorded';
  try {
    const trimmed = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return trimmed;
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(raw);
  }
}

export default function PpsrCoordinatorClosure({
  reports,
  onCloseReport,
  onInspectReport,
  onPresentReport,
}: PpsrCoordinatorClosureProps) {
  const [viewMode, setViewMode] = useState<'pending' | 'closed'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedForClosure, setSelectedForClosure] = useState<PpsrReport | null>(null);
  const [closingDateInput, setClosingDateInput] = useState('');
  const [remarksInput, setRemarksInput] = useState('');
  const [dateError, setDateError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pendingClosureReports = useMemo(
    () =>
      reports.filter(
        (r) => r.committeeDecision === 'Approved' && r.status !== 'Closed' && r.status !== 'Draft'
      ),
    [reports]
  );

  const closedReports = useMemo(
    () => reports.filter((r) => r.status === 'Closed'),
    [reports]
  );

  const activeList = viewMode === 'pending' ? pendingClosureReports : closedReports;

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (r) =>
        (r.ppsrNo || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.leadOwner || '').toLowerCase().includes(q) ||
        (r.plant || '').toLowerCase().includes(q)
    );
  }, [activeList, searchQuery]);

  const openClosureDialog = (report: PpsrReport) => {
    setSelectedForClosure(report);
    // Keep closingDate empty for pending closures so coordinator enters it manually.
    setClosingDateInput(report.status === 'Closed' ? report.closingDate || '' : '');
    setRemarksInput(report.remarks || '');
    setDateError('');
  };

  const closeClosureDialog = () => {
    if (isSubmitting) return;
    setSelectedForClosure(null);
    setClosingDateInput('');
    setRemarksInput('');
    setDateError('');
  };

  const handleConfirmClosure = async () => {
    if (!selectedForClosure) return;
    const trimmedDate = closingDateInput.trim();
    if (!trimmedDate) {
      setDateError('Enter the PPSR closing date in YYYY-MM-DD format before confirming closure.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      setDateError('Use a valid calendar date (YYYY-MM-DD) for the closing date.');
      return;
    }
    if (!onCloseReport) {
      setDateError('Closure handler is unavailable. Refresh the page and try again.');
      return;
    }

    setDateError('');
    setIsSubmitting(true);
    try {
      const ok = await onCloseReport(selectedForClosure.id, trimmedDate, remarksInput);
      if (ok !== false) {
        setSelectedForClosure(null);
        setClosingDateInput('');
        setRemarksInput('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Coordinator final closure</h2>
          <p className="text-sm text-ink-muted">
            Committee-approved PPSRs remain in progress until the PPSR coordinator manually enters the closing date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={pendingClosureReports.length > 0 ? 'warn' : 'ok'}>
            {pendingClosureReports.length} awaiting closing date
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat
          label="Awaiting closing date"
          value={pendingClosureReports.length}
          tone={pendingClosureReports.length > 0 ? 'warn' : 'ok'}
          hint="Committee approved, pending coordinator date"
        />
        <Stat
          label="Finally closed PPSRs"
          value={closedReports.length}
          tone="ok"
          hint="Completed with manual closing date"
        />
        <Stat
          label="Total approved by committee"
          value={pendingClosureReports.length + closedReports.length}
          tone="neutral"
          hint="All committee-cleared 8D investigations"
        />
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <Tabs
            tabs={[
              { id: 'pending', label: 'Awaiting closure', count: pendingClosureReports.length },
              { id: 'closed', label: 'Closed PPSRs', count: closedReports.length },
            ]}
            value={viewMode}
            onChange={(id) => setViewMode(id as 'pending' | 'closed')}
          />

          <div className="w-full sm:w-72 relative">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PPSR no., title, or lead..."
              aria-label="Search approved PPSR reports"
              className="pl-9"
            />
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>PPSR ref & problem</Th>
              <Th>Plant & lead</Th>
              <Th>Opening date</Th>
              <Th>Committee approval</Th>
              <Th>Closing date</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.length === 0 ? (
              <TableEmpty colSpan={6}>
                <EmptyState
                  title={
                    viewMode === 'pending'
                      ? 'No approved PPSRs awaiting final closure'
                      : 'No closed PPSRs match your search'
                  }
                  body={
                    viewMode === 'pending'
                      ? 'Once the steering committee marks a PPSR as Approved, it will appear here for manual closing date entry.'
                      : 'Closed PPSRs appear here once you confirm their final closing date.'
                  }
                />
              </TableEmpty>
            ) : (
              filteredReports.map((report) => {
                const isClosed = report.status === 'Closed';
                return (
                  <Tr key={report.id} status={isClosed ? 'ok' : 'warn'}>
                    <Td className="py-2.5">
                      <div className="text-xs text-ink-muted font-medium">{report.ppsrNo}</div>
                      <div className="text-sm font-medium text-ink max-w-md truncate">{report.title}</div>
                    </Td>
                    <Td className="py-2.5">
                      <div className="text-sm text-ink">{report.leadOwner || 'Unassigned'}</div>
                      <div className="text-xs text-ink-muted">{report.plant || 'Plant not set'}</div>
                    </Td>
                    <Td className="py-2.5">
                      <span className="text-sm tabular-nums text-ink">
                        {formatDisplayDate(report.openingDate || report.createdAt)}
                      </span>
                    </Td>
                    <Td className="py-2.5">
                      <div className="flex flex-col gap-1 items-start">
                        <Badge tone="ok">{report.committeeDecision || 'Approved'}</Badge>
                        {report.committeeDecisionDate && (
                          <span className="text-xs text-ink-muted tabular-nums">
                            {formatDisplayDate(report.committeeDecisionDate)}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td className="py-2.5">
                      {isClosed ? (
                        <div className="flex flex-col gap-1 items-start">
                          <Badge tone="ok">Closed</Badge>
                          <span className="text-xs text-ink tabular-nums">
                            {formatDisplayDate(report.closingDate)}
                          </span>
                        </div>
                      ) : (
                        <Badge tone="warn">Pending coordinator date</Badge>
                      )}
                    </Td>
                    <Td className="py-2.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {onInspectReport && (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={Eye}
                            onClick={() => onInspectReport(report)}
                          >
                            View
                          </Button>
                        )}
                        {onPresentReport && (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={Presentation}
                            onClick={() => onPresentReport(report)}
                          >
                            Slides
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={isClosed ? 'secondary' : 'primary'}
                          icon={isClosed ? CalendarCheck : CheckCircle2}
                          onClick={() => openClosureDialog(report)}
                        >
                          {isClosed ? 'Update closing date' : 'Enter closing date'}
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

      <Dialog
        open={Boolean(selectedForClosure)}
        onClose={closeClosureDialog}
        title={
          selectedForClosure
            ? `Final closure — ${selectedForClosure.ppsrNo}`
            : 'Final PPSR closure'
        }
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={closeClosureDialog} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={CheckCircle2}
              onClick={handleConfirmClosure}
              disabled={isSubmitting || !closingDateInput.trim()}
            >
              {isSubmitting ? 'Closing PPSR...' : 'Confirm & close PPSR'}
            </Button>
          </>
        }
      >
        {selectedForClosure && (
          <div className="space-y-4">
            <Banner tone="info" title="Manual closing date required">
              Closing dates are not populated automatically. Enter the official closure date to change status from In-Progress to Closed.
            </Banner>

            <div className="rounded-md border border-line bg-sunken p-3 space-y-1">
              <div className="text-xs text-ink-muted font-medium">{selectedForClosure.ppsrNo}</div>
              <div className="text-sm font-medium text-ink">{selectedForClosure.title}</div>
              <div className="text-xs text-ink-muted">
                Lead: {selectedForClosure.leadOwner || 'N/A'} · Committee approved:{' '}
                {formatDisplayDate(selectedForClosure.committeeDecisionDate)}
              </div>
            </div>

            <Field
              label="Final closing date"
              required
              hint="Select the exact closure date confirmed by the PPSR coordinator."
              error={dateError}
            >
              <Input
                type="date"
                value={closingDateInput}
                onChange={(e) => {
                  setClosingDateInput(e.target.value);
                  if (dateError) setDateError('');
                }}
                required
              />
            </Field>

            <Field
              label="Coordinator closure remarks"
              hint="Optional closure notes recorded on the 8D sheet."
            >
              <Textarea
                rows={3}
                value={remarksInput}
                onChange={(e) => setRemarksInput(e.target.value)}
                placeholder="Enter optional verification or closure notes..."
              />
            </Field>
          </div>
        )}
      </Dialog>
    </div>
  );
}
