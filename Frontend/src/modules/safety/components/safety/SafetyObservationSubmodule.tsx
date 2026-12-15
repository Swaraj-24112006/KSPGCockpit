import React, { useState, useMemo } from 'react';
import { Download, Edit3, Eye, Plus, Printer, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Stat, Table, Td, Th, Tr } from '../../../../ui';
import { SafetyObservation } from '../../types';
import {
  SafetyObservationRaiseDialog,
  SafetyObservationCoordinatorDialog,
  SafetyObservationDetailDialog,
} from './SafetyObservationDialogs';

interface SafetyObservationSubmoduleProps {
  observations: SafetyObservation[];
  onAddObservation: (data: Partial<SafetyObservation>) => Promise<void>;
  onUpdateObservation: (id: string, data: Partial<SafetyObservation>) => Promise<void>;
  isCoordinatorRole?: boolean;
  canRaise?: boolean;
  onNavigateRaise?: () => void;
}

export default function SafetyObservationSubmodule({
  observations,
  onAddObservation,
  onUpdateObservation,
  isCoordinatorRole = true,
  canRaise = true,
  onNavigateRaise,
}: SafetyObservationSubmoduleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'A' | 'B' | 'C' | 'Uncategorized'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'In-Progress' | 'Closed' | 'PendingCoordinator'>('All');
  const [shiftFilter, setShiftFilter] = useState<string>('All');

  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<SafetyObservation | null>(null);
  const [viewDetailItem, setViewDetailItem] = useState<SafetyObservation | null>(null);

  const filteredObservations = useMemo(() => {
    return observations.filter((item) => {
      const matchesSearch =
        !searchTerm ||
        String(item.srNo).includes(searchTerm) ||
        item.raisedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.station.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.beforeCondition.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.responsibility && item.responsibility.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCategory =
        categoryFilter === 'All'
          ? true
          : categoryFilter === 'Uncategorized'
            ? !item.category
            : item.category === categoryFilter;

      const matchesStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'PendingCoordinator'
            ? !item.category || item.status === 'Open'
            : item.status === statusFilter;

      const matchesShift = shiftFilter === 'All' ? true : item.shift === shiftFilter;
      return matchesSearch && matchesCategory && matchesStatus && matchesShift;
    });
  }, [observations, searchTerm, categoryFilter, statusFilter, shiftFilter]);

  const totalCount = observations.length;
  const pendingCoordCount = observations.filter((o) => !o.category || !o.ica).length;
  const openCount = observations.filter((o) => o.status === 'Open' || o.status === 'In-Progress').length;
  const closedCount = observations.filter((o) => o.status === 'Closed').length;

  const handleExportCSV = () => {
    const headers = [
      'Sr no', 'Date', 'Shift', 'Raised by', 'Minifactory', 'Line', 'Station',
      'Legend', 'Before condition', 'Category A,B,C', 'ICA', 'Target date',
      'ICA Status', 'Why1', 'Why2', 'Why3', 'Why4', 'Why5', 'Root cause',
      'PCA', 'Responsibility', 'Due date', 'Closing Date', 'Δ time to closure',
      'Status', 'Horizontal deployment area', 'Deployment Status',
    ];
    const rows = filteredObservations.map((o) => [
      o.srNo,
      `"${o.date || ''}"`,
      o.shift,
      `"${o.raisedBy || ''}"`,
      `"${o.minifactory || ''}"`,
      `"${o.line || ''}"`,
      `"${o.station || ''}"`,
      `"${o.legend || ''}"`,
      `"${(o.beforeCondition || '').replace(/"/g, '""')}"`,
      o.category || '',
      `"${(o.ica || '').replace(/"/g, '""')}"`,
      o.targetDate || '',
      o.icaStatus || '',
      `"${(o.why1 || '').replace(/"/g, '""')}"`,
      `"${(o.why2 || '').replace(/"/g, '""')}"`,
      `"${(o.why3 || '').replace(/"/g, '""')}"`,
      `"${(o.why4 || '').replace(/"/g, '""')}"`,
      `"${(o.why5 || '').replace(/"/g, '""')}"`,
      `"${(o.rootCause || '').replace(/"/g, '""')}"`,
      `"${(o.pca || '').replace(/"/g, '""')}"`,
      `"${o.responsibility || ''}"`,
      o.dueDate || '',
      o.closingDate || '',
      o.deltaTimeToClosure || '',
      o.status || '',
      `"${o.horizontalDeploymentArea || ''}"`,
      o.horizontalDeploymentStatus || '',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Safety_Observations_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted">Submodule 01 • Attachment 1 register</span>
          <h2 className="text-base font-semibold text-ink">Safety observation records</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" icon={Download} onClick={handleExportCSV}>
            Export CSV
          </Button>
          <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print sheet
          </Button>
          {canRaise && (
            <Button
              size="sm"
              variant="primary"
              icon={Plus}
              onClick={() => (onNavigateRaise ? onNavigateRaise() : setIsRaiseModalOpen(true))}
            >
              Raise safety observation
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat label="Total observations" value={totalCount} />
        <Stat label="Pending coordinator" value={pendingCoordCount} tone={pendingCoordCount > 0 ? 'warn' : 'ok'} />
        <Stat label="Open / in progress" value={openCount} tone={openCount > 0 ? 'danger' : 'ok'} />
        <Stat label="Closed" value={closedCount} tone="ok" />
      </div>

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by Sr no, station, initiator, finding..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-48">
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as any)}>
              <option value="All">All categories</option>
              <option value="A">Cat A (High / Imminent)</option>
              <option value="B">Cat B (Medium risk)</option>
              <option value="C">Cat C (Low / Awareness)</option>
              <option value="Uncategorized">Pending coordinator</option>
            </Select>
          </div>

          <div className="w-48">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
              <option value="All">All statuses</option>
              <option value="PendingCoordinator">Pending coordinator</option>
              <option value="Open">Open</option>
              <option value="In-Progress">In progress</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>

          <div className="w-40">
            <Select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)}>
              <option value="All">All shifts</option>
              <option value="A">Shift A</option>
              <option value="B">Shift B</option>
              <option value="C">Shift C</option>
              <option value="General">General</option>
            </Select>
          </div>
        </div>

        <div className="text-xs text-ink-muted tabular-nums">
          Showing <strong className="text-ink">{filteredObservations.length}</strong> of {observations.length} records
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-sunken border-b border-line text-xs font-semibold text-ink">
                <Th colSpan={9} className="border-r border-line">
                  Initiator section (before condition)
                </Th>
                <Th colSpan={17} className="border-r border-line bg-brand-tint/40">
                  Safety coordinator section (category, 5-Why &amp; CAPA)
                </Th>
                <Th className="text-center">Action</Th>
              </tr>
              <tr>
                <Th>Sr no</Th>
                <Th>Date</Th>
                <Th>Shift</Th>
                <Th>Raised by</Th>
                <Th>Minifactory</Th>
                <Th>Line</Th>
                <Th>Station</Th>
                <Th>Legend</Th>
                <Th className="min-w-[220px]">Before condition</Th>
                <Th>Category</Th>
                <Th className="min-w-[160px]">ICA</Th>
                <Th>Target date</Th>
                <Th>ICA status</Th>
                <Th className="min-w-[140px]">Why 1</Th>
                <Th className="min-w-[140px]">Why 2</Th>
                <Th className="min-w-[140px]">Why 3</Th>
                <Th className="min-w-[140px]">Why 4</Th>
                <Th className="min-w-[140px]">Why 5</Th>
                <Th className="min-w-[160px]">Root cause</Th>
                <Th className="min-w-[160px]">PCA</Th>
                <Th>Responsibility</Th>
                <Th>Due date</Th>
                <Th>Closing date</Th>
                <Th numeric>Δ days</Th>
                <Th>Status</Th>
                <Th className="min-w-[150px]">Deployment area</Th>
                <Th className="text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {filteredObservations.length === 0 ? (
                <tr>
                  <Td colSpan={27} className="text-center py-8 text-ink-muted">
                    No safety observations match the selected filters. Raise a safety observation to log a finding.
                  </Td>
                </tr>
              ) : (
                filteredObservations.map((obs) => {
                  const isPendingCoord = !obs.category || !obs.ica;
                  const rowStatus: 'ok' | 'warn' | 'danger' | undefined =
                    obs.category === 'A' ? 'danger' : obs.status === 'Closed' ? 'ok' : isPendingCoord ? 'warn' : undefined;
                  return (
                    <Tr key={obs.id} status={rowStatus}>
                      <Td numeric className="font-code font-semibold">{obs.srNo}</Td>
                      <Td className="whitespace-nowrap tabular-nums">{obs.date}</Td>
                      <Td className="whitespace-nowrap">Shift {obs.shift}</Td>
                      <Td className="whitespace-nowrap font-medium">{obs.raisedBy}</Td>
                      <Td className="whitespace-nowrap">{obs.minifactory}</Td>
                      <Td className="whitespace-nowrap text-ink-muted">{obs.line || '—'}</Td>
                      <Td className="whitespace-nowrap font-medium">{obs.station}</Td>
                      <Td className="whitespace-nowrap">
                        <Badge tone={obs.legend === 'Unsafe act' ? 'danger' : 'warn'}>{obs.legend}</Badge>
                      </Td>
                      <Td>{obs.beforeCondition}</Td>
                      <Td className="whitespace-nowrap">
                        {obs.category ? (
                          <Badge tone={obs.category === 'A' ? 'danger' : obs.category === 'B' ? 'warn' : 'info'}>
                            Cat {obs.category}
                          </Badge>
                        ) : (
                          <Badge tone="warn">Pending</Badge>
                        )}
                      </Td>
                      <Td>{obs.ica || '—'}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-ink-muted">{obs.targetDate || '—'}</Td>
                      <Td className="whitespace-nowrap">
                        {obs.icaStatus ? (
                          <Badge tone={obs.icaStatus === 'Closed' ? 'ok' : 'neutral'}>{obs.icaStatus}</Badge>
                        ) : (
                          '—'
                        )}
                      </Td>
                      <Td className="max-w-[150px] truncate" title={obs.why1}>{obs.why1 || '—'}</Td>
                      <Td className="max-w-[150px] truncate" title={obs.why2}>{obs.why2 || '—'}</Td>
                      <Td className="max-w-[150px] truncate" title={obs.why3}>{obs.why3 || '—'}</Td>
                      <Td className="max-w-[150px] truncate" title={obs.why4}>{obs.why4 || '—'}</Td>
                      <Td className="max-w-[150px] truncate" title={obs.why5}>{obs.why5 || '—'}</Td>
                      <Td>{obs.rootCause || '—'}</Td>
                      <Td>{obs.pca || '—'}</Td>
                      <Td className="whitespace-nowrap font-medium">{obs.responsibility || '—'}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-ink-muted">{obs.dueDate || '—'}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-ink-muted">{obs.closingDate || '—'}</Td>
                      <Td numeric>
                        {obs.deltaTimeToClosure !== undefined && obs.deltaTimeToClosure !== '' ? `${obs.deltaTimeToClosure} d` : '—'}
                      </Td>
                      <Td className="whitespace-nowrap">
                        <Badge tone={obs.status === 'Closed' ? 'ok' : obs.status === 'In-Progress' ? 'info' : 'warn'}>
                          {obs.status}
                        </Badge>
                      </Td>
                      <Td>{obs.horizontalDeploymentArea || '—'}</Td>
                      <Td className="whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button size="sm" variant="ghost" icon={Eye} onClick={() => setViewDetailItem(obs)} title="Inspect details" />
                          {isCoordinatorRole && (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={Edit3}
                              onClick={() => setCoordinatorModalItem(obs)}
                            >
                              Assess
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
        </div>
      </Card>

      <SafetyObservationRaiseDialog
        open={isRaiseModalOpen}
        onClose={() => setIsRaiseModalOpen(false)}
        onAddObservation={onAddObservation}
      />

      {isCoordinatorRole && (
        <SafetyObservationCoordinatorDialog
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateObservation={onUpdateObservation}
        />
      )}

      <SafetyObservationDetailDialog item={viewDetailItem} onClose={() => setViewDetailItem(null)} />
    </div>
  );
}
