import React from 'react';
import { PpsrReport } from '../../../../types';
import { Compass, Eye, Users } from 'lucide-react';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

interface PpsrReviewTableProps {
  reportsCount: number;
  filteredReports: PpsrReport[];
  openReviewModal: (r: PpsrReport) => void;
  setPresentingReport: (r: PpsrReport) => void;
  onSelectA3: (id: string) => void;
}

export function PpsrReviewTable({
  reportsCount,
  filteredReports,
  openReviewModal,
  setPresentingReport,
  onSelectA3,
}: PpsrReviewTableProps) {
  return (
    <Card padding="md" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
        <h3 className="text-sm font-semibold text-ink">
          BE PPSR master register and decision tracker
        </h3>
        <span className="text-xs text-ink-muted tabular-nums">
          Showing {filteredReports.length} of {reportsCount} records
        </span>
      </div>

      <Table className="[&_table]:min-w-[1900px]">
        <thead>
          <tr>
            <Th className="sticky left-0 bg-sunken z-10 text-center w-36 border-r border-line">Actions</Th>
            <Th className="text-center w-16 border-r border-line">Sr. no</Th>
            <Th className="border-r border-line">PPSR no</Th>
            <Th className="border-r border-line">JIRA ref</Th>
            <Th className="text-center border-r border-line">Opening date</Th>
            <Th className="text-center border-r border-line">Closing date</Th>
            <Th className="text-center border-r border-line">Week</Th>
            <Th className="border-r border-line">Problem title and location</Th>
            <Th className="border-r border-line">Project leader / CFT</Th>
            <Th className="border-r border-line">Primary root cause</Th>
            <Th className="text-center border-r border-line">Std status (MF)</Th>
            <Th className="text-center border-r border-line bg-warn-tint text-warn-ink">PPSR end date</Th>
            <Th numeric className="border-r border-line">% Before</Th>
            <Th numeric className="border-r border-line">% After</Th>
            <Th numeric className="border-r border-line bg-ok-tint text-ok-ink">Cost save / mo (₹)</Th>
            <Th numeric className="border-r border-line">Cost save / yr (₹)</Th>
            <Th className="text-center border-r border-line">Committee decision</Th>
            <Th>Remarks</Th>
          </tr>
        </thead>
        <tbody>
          {filteredReports.length === 0 ? (
            <TableEmpty colSpan={18}>
              No PPSR tickets match the selected filters.
            </TableEmpty>
          ) : (
            filteredReports.map((r, index) => {
              const openingDate = r.openingDate || (r.createdAt ? r.createdAt.split('T')[0] : r.discoveredOn || '-');
              const isPendingCoordinatorClose = r.status !== 'Closed' && r.committeeDecision === 'Approved';
              const closingDate = r.status === 'Closed'
                ? (r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || '-')
                : isPendingCoordinatorClose
                  ? 'Awaiting coordinator'
                  : 'Pending';
              const rowStatus = r.committeeDecision === 'Re-work Needed'
                ? 'danger'
                : r.status === 'Closed'
                  ? 'ok'
                  : undefined;

              return (
                <Tr key={r.id} status={rowStatus}>
                  <Td className="sticky left-0 bg-surface border-r border-line z-10 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        icon={Users}
                        onClick={() => openReviewModal(r)}
                        title="Audit & review decision"
                      >
                        Audit
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={Compass}
                        onClick={() => setPresentingReport(r)}
                        title="Committee presentation mode"
                        aria-label="Committee presentation mode"
                      />

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={Eye}
                        onClick={() => onSelectA3(r.id)}
                        title="View A3 paper sheet"
                        aria-label="View A3 paper sheet"
                      />
                    </div>
                  </Td>

                  <Td className="border-r border-line text-center text-ink-muted tabular-nums">
                    {index + 1}
                  </Td>
                  <Td className="border-r border-line font-code font-semibold text-ink whitespace-nowrap">
                    {r.ppsrNo}
                  </Td>
                  <Td className="border-r border-line font-code text-brand-ink whitespace-nowrap">
                    {r.jiraNumber || '-'}
                  </Td>
                  <Td className="border-r border-line text-center tabular-nums whitespace-nowrap">
                    {openingDate}
                  </Td>
                  <Td
                    className={`border-r border-line text-center tabular-nums whitespace-nowrap ${
                      r.status === 'Closed' ? 'text-ok-ink font-medium bg-ok-tint/50' : 'text-ink-faint'
                    }`}
                  >
                    {closingDate}
                  </Td>
                  <Td className="border-r border-line text-center font-medium text-ink">
                    {r.week || 'WK-28'}
                  </Td>

                  <Td className="border-r border-line">
                    <span className="font-semibold text-ink block">{r.title}</span>
                    <span className="text-xs text-ink-muted block">
                      {r.plant || 'Pune'} · Line: {r.lineStation || 'ST-3'}
                    </span>
                  </Td>

                  <Td className="border-r border-line">
                    <span className="font-medium text-ink block">{r.leadOwner || r.projectLeader || 'Lead'}</span>
                    <span className="text-xs text-ink-muted block">CFT: {r.cft || 'Assembly CFT'}</span>
                  </Td>

                  <Td className="border-r border-line max-w-xs">
                    <p className="line-clamp-2 text-ink-muted">{r.rootCauseAnalysis || 'Under investigation'}</p>
                  </Td>

                  <Td className="border-r border-line text-center">
                    <Badge tone={r.stdStatusMF === 'Completed' ? 'ok' : 'warn'}>
                      {r.stdStatusMF || 'Pending'}
                    </Badge>
                  </Td>

                  <Td className="border-r border-line text-center font-semibold text-warn-ink bg-warn-tint tabular-nums whitespace-nowrap">
                    {r.ppsrEndDate || 'TBD'}
                  </Td>

                  <Td numeric className="border-r border-line font-medium text-danger-ink bg-danger-tint/40">
                    {r.pctBefore || 0}%
                  </Td>

                  <Td numeric className="border-r border-line font-medium text-ok-ink bg-ok-tint/40">
                    {r.pctAfter || 0}%
                  </Td>

                  <Td numeric className="border-r border-line font-semibold text-ok-ink bg-ok-tint/50">
                    ₹{(r.costSavePerMonth || 0).toLocaleString('en-IN')}
                  </Td>

                  <Td numeric className="border-r border-line font-semibold text-brand-ink">
                    ₹{(r.costSavePerAnnum || 0).toLocaleString('en-IN')}
                  </Td>

                  <Td className="border-r border-line text-center">
                    <div className="inline-flex flex-col items-center gap-1">
                      <Badge
                        tone={
                          r.committeeDecision === 'Approved'
                            ? 'ok'
                            : r.committeeDecision === 'Re-work Needed'
                              ? 'danger'
                              : 'warn'
                        }
                      >
                        {r.committeeDecision || (r.status === 'Closed' ? 'Approved' : 'In Review')}
                      </Badge>
                      {isPendingCoordinatorClose && (
                        <Badge tone="warn">Pending closure</Badge>
                      )}
                    </div>
                  </Td>

                  <Td className="text-ink-muted max-w-xs truncate" title={r.remarks}>
                    {r.remarks || '-'}
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>
    </Card>
  );
}
