import React, { useMemo, useState } from 'react';
import { Download, Edit3, Eye, Plus, Printer, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Stat, Table, Td, Th, Tr } from '../../../../ui';
import { NearMissReport } from '../../types';
import { NearMissRaiseDialog, NearMissCoordinatorDialog, NearMissDetailDialog } from './NearMissDialogs';

interface NearMissSubmoduleProps {
  nearMisses: NearMissReport[];
  onAddNearMiss: (data: Partial<NearMissReport>) => Promise<void>;
  onUpdateNearMiss: (id: string, data: Partial<NearMissReport>) => Promise<void>;
  isCoordinatorRole?: boolean;
  canRaise?: boolean;
  onNavigateRaise?: () => void;
}

export default function NearMissSubmodule({
  nearMisses,
  onAddNearMiss,
  onUpdateNearMiss,
  isCoordinatorRole = true,
  canRaise = true,
  onNavigateRaise,
}: NearMissSubmoduleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<NearMissReport | null>(null);
  const [viewDetailItem, setViewDetailItem] = useState<NearMissReport | null>(null);

  const filteredNearMisses = useMemo(() => {
    return nearMisses.filter((item) => {
      const matchesSearch =
        !searchTerm ||
        String(item.srNo).includes(searchTerm) ||
        item.incidentReportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.deptPlant.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.exactLocation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.briefDescription.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = typeFilter === 'All' ? true : item.incidentType === typeFilter;
      const matchesStatus = statusFilter === 'All' ? true : item.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [nearMisses, searchTerm, typeFilter, statusFilter]);

  const handleExportCSV = () => {
    const headers = [
      'Sr. No.', 'Incident Date', 'Incident Time', 'Incident type', 'Dept./ Plant',
      'Incident Reported by', 'Person involved & Dept', 'Ticket No.', 'Exact Location',
      'Brief Description', 'Cause of Incident', 'Corrective Action Recommended',
      'Action Target Date', 'Resp. for Action', 'Corrective Action Taken',
      'Horizontal deployment identify', 'Closing date',
    ];
    const rows = filteredNearMisses.map((nm) => [
      nm.srNo,
      `"${nm.incidentDate}"`,
      `"${nm.incidentTime}"`,
      `"${nm.incidentType}"`,
      `"${nm.deptPlant}"`,
      `"${nm.incidentReportedBy}"`,
      `"${nm.personInvolvedName || ''}"`,
      `"${nm.ticketNo || ''}"`,
      `"${nm.exactLocation}"`,
      `"${nm.briefDescription.replace(/"/g, '""')}"`,
      `"${(nm.causeOfIncident || '').replace(/"/g, '""')}"`,
      `"${(nm.correctiveActionRecommended || '').replace(/"/g, '""')}"`,
      `"${nm.actionTargetDate || ''}"`,
      `"${(nm.respForAction || '').replace(/"/g, '""')}"`,
      `"${(nm.correctiveActionTaken || '').replace(/"/g, '""')}"`,
      `"${nm.horizontalDeploymentIdentify || ''}"`,
      `"${nm.closingDate || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Near_Miss_Incident_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted">Submodule 02 • Attachment 2 format</span>
          <h2 className="text-base font-semibold text-ink">Near-miss incident report register</h2>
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
              Raise near-miss report
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Stat label="Total near misses" value={nearMisses.length} />
        <Stat
          label="Open / investigation"
          value={nearMisses.filter((n) => n.status !== 'Closed').length}
          tone="warn"
        />
        <Stat label="Closed" value={nearMisses.filter((n) => n.status === 'Closed').length} tone="ok" />
      </div>

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by ticket, reporter, dept, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-48">
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="All">All types</option>
              <option value="F">F (Fire / Fall)</option>
              <option value="PD">PD (Property damage)</option>
              <option value="E">E (Environmental)</option>
              <option value="Other">Other</option>
            </Select>
          </div>

          <div className="w-48">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All statuses</option>
              <option value="Open">Open (Pending coordinator)</option>
              <option value="In-Progress">In progress</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>
        </div>

        <div className="text-xs text-ink-muted tabular-nums">
          Showing <strong className="text-ink">{filteredNearMisses.length}</strong> near-miss records
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-sunken border-b border-line text-xs font-semibold text-ink">
                <Th colSpan={10} className="border-r border-line">Near-miss incident report</Th>
                <Th colSpan={1} className="border-r border-line bg-warn-tint/50">Investigation</Th>
                <Th colSpan={4} className="border-r border-line bg-ok-tint/50">Corrective action</Th>
                <Th colSpan={2} className="border-r border-line bg-brand-tint/40">Horizontal deployment</Th>
                <Th className="text-center">Action</Th>
              </tr>
              <tr>
                <Th>Sr. no.</Th>
                <Th>Incident date</Th>
                <Th>Time</Th>
                <Th>Type</Th>
                <Th className="min-w-[140px]">Dept. / plant</Th>
                <Th>Reported by</Th>
                <Th className="min-w-[140px]">Person involved</Th>
                <Th>Ticket no.</Th>
                <Th className="min-w-[140px]">Exact location</Th>
                <Th className="min-w-[240px]">Brief description</Th>
                <Th className="min-w-[160px]">Cause of incident</Th>
                <Th className="min-w-[180px]">Recommended action</Th>
                <Th>Target date</Th>
                <Th className="min-w-[120px]">Responsibility</Th>
                <Th className="min-w-[160px]">Action taken</Th>
                <Th className="min-w-[130px]">Deployment scope</Th>
                <Th>Closing date</Th>
                <Th className="text-center">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filteredNearMisses.length === 0 ? (
                <tr>
                  <Td colSpan={18} className="text-center py-8 text-ink-muted">
                    No near-miss records match the current filter.
                  </Td>
                </tr>
              ) : (
                filteredNearMisses.map((nm) => {
                  const isPendingCoord = !nm.causeOfIncident || !nm.correctiveActionRecommended;
                  const rowStatus: 'ok' | 'warn' | 'danger' | undefined =
                    nm.status === 'Closed' ? 'ok' : isPendingCoord ? 'warn' : undefined;
                  return (
                    <Tr key={nm.id} status={rowStatus}>
                      <Td numeric className="font-code font-semibold">{nm.srNo}</Td>
                      <Td className="whitespace-nowrap tabular-nums">{nm.incidentDate}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-ink-muted">{nm.incidentTime}</Td>
                      <Td className="whitespace-nowrap">
                        <Badge tone={nm.incidentType === 'F' ? 'danger' : nm.incidentType === 'PD' ? 'warn' : nm.incidentType === 'E' ? 'ok' : 'neutral'}>
                          {nm.incidentType}
                        </Badge>
                      </Td>
                      <Td className="font-medium">{nm.deptPlant}</Td>
                      <Td className="whitespace-nowrap font-medium">{nm.incidentReportedBy}</Td>
                      <Td>{nm.personInvolvedName || '—'}</Td>
                      <Td className="whitespace-nowrap font-code text-ink-muted">{nm.ticketNo || '—'}</Td>
                      <Td className="font-medium">{nm.exactLocation}</Td>
                      <Td>{nm.briefDescription}</Td>
                      <Td className="whitespace-pre-line">
                        {nm.causeOfIncident || <Badge tone="warn">Pending investigation</Badge>}
                      </Td>
                      <Td className="whitespace-pre-line">{nm.correctiveActionRecommended || '—'}</Td>
                      <Td className="whitespace-pre-line tabular-nums text-ink-muted">{nm.actionTargetDate || '—'}</Td>
                      <Td className="whitespace-pre-line font-medium">{nm.respForAction || '—'}</Td>
                      <Td className="whitespace-pre-line">{nm.correctiveActionTaken || '—'}</Td>
                      <Td>{nm.horizontalDeploymentIdentify || 'NA'}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-ink-muted">{nm.closingDate || '—'}</Td>
                      <Td className="whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button size="sm" variant="ghost" icon={Eye} onClick={() => setViewDetailItem(nm)} title="Inspect details" />
                          {isCoordinatorRole && (
                            <Button size="sm" variant="secondary" icon={Edit3} onClick={() => setCoordinatorModalItem(nm)}>
                              Investigate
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

      <NearMissRaiseDialog open={isRaiseModalOpen} onClose={() => setIsRaiseModalOpen(false)} onAddNearMiss={onAddNearMiss} />

      {isCoordinatorRole && (
        <NearMissCoordinatorDialog
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateNearMiss={onUpdateNearMiss}
        />
      )}

      <NearMissDetailDialog item={viewDetailItem} onClose={() => setViewDetailItem(null)} />
    </div>
  );
}
