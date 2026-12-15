import React from 'react';
import { Printer, Trash2, Tv } from 'lucide-react';
import { RedFlag } from '../../../types';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { RedFlagTrackerToolbar } from './RedFlagTrackerToolbar';

interface RedFlagTrackerTabProps {
  redFlags: RedFlag[];
  filteredFlags: RedFlag[];
  totalFlags: number;
  openCount: number;
  containedCount: number;
  underSustenanceCount: number;
  closedCount: number;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  setPage: (p: number) => void;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  statusFilter: 'All' | 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed';
  setStatusFilter: (v: 'All' | 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed') => void;
  targetDeptFilter: string;
  setTargetDeptFilter: (v: string) => void;
  category5MFilter: string;
  setCategory5MFilter: (v: string) => void;
  severityFilter: string;
  setSeverityFilter: (v: string) => void;
  viewLayout: 'table' | 'cards';
  setViewLayout: (v: 'table' | 'cards') => void;
  onPreviewPhoto: (url: string | null) => void;
  onOpenFormStage: (id: string, stage: 'initiator' | 'containment' | 'rootcause' | 'quality') => void;
  onPresentFlag: (rf: RedFlag) => void;
  onSelectFlagForAction: (rf: RedFlag) => void;
  onPrintFlag: (rf: RedFlag) => void;
  onDeleteFlag: (rf: RedFlag) => Promise<void>;
}

const getRowStripe = (rf: RedFlag): 'danger' | 'warn' | 'ok' => {
  if (rf.status === 'Open') return 'danger';
  if (rf.status === 'Closed' && rf.sustenanceAchieved) return 'ok';
  return 'warn';
};

export function RedFlagTrackerTab(p: RedFlagTrackerTabProps) {
  return (
    <div className="space-y-4">
      <RedFlagTrackerToolbar
        redFlags={p.redFlags}
        totalFlags={p.totalFlags}
        openCount={p.openCount}
        containedCount={p.containedCount}
        underSustenanceCount={p.underSustenanceCount}
        closedCount={p.closedCount}
        searchTerm={p.searchTerm}
        setSearchTerm={p.setSearchTerm}
        statusFilter={p.statusFilter}
        setStatusFilter={p.setStatusFilter}
        targetDeptFilter={p.targetDeptFilter}
        setTargetDeptFilter={p.setTargetDeptFilter}
        category5MFilter={p.category5MFilter}
        setCategory5MFilter={p.setCategory5MFilter}
        severityFilter={p.severityFilter}
        setSeverityFilter={p.setSeverityFilter}
        viewLayout={p.viewLayout}
        setViewLayout={p.setViewLayout}
      />

      {p.viewLayout === 'table' ? (
        <Card padding="none">
          <div className="overflow-x-auto">
            <Table>
              <thead>
                <tr className="bg-sunken border-b border-line text-xs font-semibold text-ink">
                  <Th>Sr / RF No</Th>
                  <Th>1. Initiator (T0)</Th>
                  <Th>2. Target person (T1)</Th>
                  <Th>Line &amp; station</Th>
                  <Th>Type &amp; severity</Th>
                  <Th className="min-w-[200px]">Defect &amp; containment proof</Th>
                  <Th className="text-center">Photos &amp; gap</Th>
                  <Th numeric>WIP held</Th>
                  <Th>3. Quality (QA &amp; 3M)</Th>
                  <Th>Stage</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {p.filteredFlags.length === 0 ? (
                  <TableEmpty colSpan={11}>No Red Flag records found matching current search and filter criteria.</TableEmpty>
                ) : (
                  p.filteredFlags.map((rf) => (
                    <Tr key={rf.id} status={getRowStripe(rf)}>
                      <Td className="whitespace-nowrap">
                        <span className="font-code font-semibold text-danger-ink block">{rf.redFlagNo}</span>
                        <span className="text-xs text-ink-muted tabular-nums">{rf.raisedDate}</span>
                      </Td>

                      <Td>
                        <span className="font-medium text-ink block truncate max-w-[140px]">{rf.raisedBy}</span>
                        <span className="text-xs text-ok-ink block">Dept: {rf.raisedByDepartment}</span>
                      </Td>

                      <Td>
                        <span className="font-semibold text-ink block truncate max-w-[140px]">{rf.targetPerson || 'Area In-charge'}</span>
                        <span className="text-xs text-warn-ink block">Target: {rf.targetDepartment || rf.responsibleDepartment}</span>
                      </Td>

                      <Td>
                        <span className="font-medium text-ink block truncate max-w-[130px]">{rf.stationName}</span>
                        <span className="text-xs text-ink-muted truncate block max-w-[130px]">{rf.lineAreaName} ({rf.mfName})</span>
                      </Td>

                      <Td className="whitespace-nowrap">
                        <Badge tone={rf.severity?.includes('Critical') ? 'danger' : rf.severity?.includes('Major') ? 'warn' : 'neutral'}>
                          {rf.severity || 'Major'}
                        </Badge>
                        <span className="text-xs text-ink-muted block mt-1">{rf.redFlagType} · 5M: {rf.category5M || 'Method'}</span>
                      </Td>

                      <Td>
                        <p className="text-xs text-ink line-clamp-2 max-w-[240px] leading-snug" title={rf.redFlagDescription}>
                          <strong className="text-danger-ink">Defect:</strong> {rf.redFlagDescription}
                        </p>
                        {rf.containmentAction ? (
                          <p className="text-xs text-ok-ink truncate max-w-[240px] mt-0.5" title={rf.containmentAction}>
                            <strong>Containment:</strong> {rf.containmentAction}
                          </p>
                        ) : (
                          <span className="text-xs text-warn-ink font-medium block mt-0.5">
                            Awaiting target containment
                          </span>
                        )}
                      </Td>

                      <Td className="text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {rf.evidencePhoto ? (
                            <Button type="button" size="sm" variant="danger" onClick={() => p.onPreviewPhoto(rf.evidencePhoto)} title="View Initiator Point-of-Defect Photo (T0)">
                              T0
                            </Button>
                          ) : (
                            <span className="text-xs text-ink-faint">No T0</span>
                          )}
                          <span className="text-ink-faint text-xs">→</span>
                          {rf.countermeasurePhoto || rf.closureEvidence ? (
                            <Button type="button" size="sm" variant="secondary" onClick={() => p.onPreviewPhoto(rf.countermeasurePhoto || rf.closureEvidence || null)} title="View Target Person Containment Photo (T1)">
                              T1
                            </Button>
                          ) : (
                            <Badge tone="warn">Pending</Badge>
                          )}
                        </div>
                        <span className="text-xs text-ink-muted block mt-0.5 tabular-nums">
                          {rf.containmentTimeGap || (rf.status === 'Open' ? 'Pending' : '—')}
                        </span>
                      </Td>

                      <Td numeric className="whitespace-nowrap">
                        {rf.suspectQtyQuarantined ? (
                          <div>
                            <Badge tone="danger">{rf.suspectQtyQuarantined} pcs</Badge>
                            <span className="text-xs text-ink-muted block font-code mt-0.5">
                              {rf.quarantineTagNo || `QT-${rf.redFlagNo}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-warn-ink font-medium">Pending</span>
                        )}
                      </Td>

                      <Td className="whitespace-nowrap">
                        <span className="font-medium text-ink block text-xs">{rf.qaCustodian || '—'}</span>
                        <div className="flex items-center gap-1 text-xs mt-1">
                          <Badge tone={rf.month1Check?.status === 'Passed' ? 'ok' : 'neutral'}>M1</Badge>
                          <Badge tone={rf.month2Check?.status === 'Passed' ? 'ok' : 'neutral'}>M2</Badge>
                          <Badge tone={rf.month3Check?.status === 'Passed' ? 'ok' : 'neutral'}>M3</Badge>
                        </div>
                      </Td>

                      <Td className="whitespace-nowrap">
                        <Badge tone={rf.status === 'Open' ? 'danger' : rf.status === 'Closed' ? 'ok' : 'warn'}>
                          {rf.status}
                        </Badge>
                        <span className="text-xs text-ink-muted block mt-0.5">
                          {rf.status === 'Open' ? 'At target person' : rf.status === 'Contained' ? 'At quality verify' : 'At QA 3M audit'}
                        </span>
                      </Td>

                      <Td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {rf.allowedActions?.includes('submitContainment') ? (
                            <Button size="sm" variant="primary" onClick={() => p.onOpenFormStage(rf.id, 'containment')}>
                              Contain
                            </Button>
                          ) : rf.allowedActions?.includes('saveRootCause') ? (
                            <Button size="sm" variant="primary" onClick={() => p.onOpenFormStage(rf.id, 'rootcause')}>
                              5-Why
                            </Button>
                          ) : rf.allowedActions?.some((act) =>
                              ['approveContainment', 'rejectContainment', 'returnForCorrections', 'startSustenance', 'logAudit:1', 'logAudit:2', 'logAudit:3', 'close', 'closeEarly'].includes(act)
                            ) ? (
                            <Button size="sm" variant="primary" onClick={() => p.onOpenFormStage(rf.id, 'quality')}>
                              Verify
                            </Button>
                          ) : null}

                          <Button type="button" size="sm" variant="secondary" icon={Tv} onClick={() => p.onPresentFlag(rf)} title="Open slide deck">
                            Slides
                          </Button>

                          <Button type="button" size="sm" variant="secondary" onClick={() => p.onSelectFlagForAction(rf)} title="Review full details">
                            Details
                          </Button>

                          <Button type="button" size="sm" variant="ghost" icon={Printer} onClick={() => p.onPrintFlag(rf)} title="Print form" aria-label="Print form" />

                          {rf.allowedActions?.includes('delete') && (
                            <Button type="button" size="sm" variant="ghost" icon={Trash2} onClick={() => p.onDeleteFlag(rf)} title="Delete entry" aria-label="Delete entry" />
                          )}
                        </div>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {p.filteredFlags.map((rf) => (
            <Card key={rf.id} padding="md" stripe={getRowStripe(rf)} className="flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-code font-semibold text-danger-ink">{rf.redFlagNo}</span>
                    <span className="text-xs text-ink-muted tabular-nums">· {rf.raisedDate}</span>
                  </div>
                  <Badge tone={rf.status === 'Open' ? 'danger' : rf.status === 'Closed' ? 'ok' : 'warn'}>
                    {rf.status}
                  </Badge>
                </div>

                <p className="text-xs text-ink font-medium line-clamp-2 leading-relaxed">
                  {rf.redFlagDescription}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs bg-sunken p-2.5 rounded-md border border-line">
                  <div>
                    <span className="text-xs text-ink-muted block">Raised by</span>
                    <span className="font-semibold text-ink">{rf.raisedByDepartment}</span>
                  </div>
                  <div>
                    <span className="text-xs text-ink-muted block">Target dept</span>
                    <span className="font-semibold text-ink">{rf.targetDepartment || rf.responsibleDepartment}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="text-xs text-ink-muted">
                  QA: {rf.qaCustodian || '—'}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button type="button" size="sm" variant="secondary" icon={Tv} onClick={() => p.onPresentFlag(rf)}>
                    Slides
                  </Button>
                  <Button type="button" size="sm" variant="primary" onClick={() => p.onSelectFlagForAction(rf)}>
                    Inspect
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-line text-xs text-ink-muted">
        <span className="tabular-nums">
          Showing {p.totalCount > 0 ? (p.currentPage - 1) * p.pageSize + 1 : 0} to {Math.min(p.currentPage * p.pageSize, p.totalCount)} of {p.totalCount} Red Flags
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" disabled={p.currentPage <= 1} onClick={() => p.setPage(p.currentPage - 1)}>
            Previous
          </Button>
          <span className="px-2 font-semibold text-ink tabular-nums">
            Page {p.currentPage} of {Math.max(1, Math.ceil(p.totalCount / p.pageSize))}
          </span>
          <Button type="button" size="sm" variant="secondary" disabled={p.currentPage >= Math.ceil(p.totalCount / p.pageSize)} onClick={() => p.setPage(p.currentPage + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
