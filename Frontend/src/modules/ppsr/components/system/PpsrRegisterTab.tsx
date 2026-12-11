import React from 'react';
import { PpsrReport } from '../../../../types';
import { ChevronRight, Compass, Printer, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

interface PpsrRegisterTabProps {
  filteredReports: PpsrReport[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  plantFilter: string;
  setPlantFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  setPresentingReport: (r: PpsrReport) => void;
  onInspectReport?: (r: PpsrReport) => void;
  setSelectedReport: (r: PpsrReport) => void;
}

export function PpsrRegisterTab({
  filteredReports,
  searchQuery,
  setSearchQuery,
  plantFilter,
  setPlantFilter,
  statusFilter,
  setStatusFilter,
  setPresentingReport,
  onInspectReport,
  setSelectedReport,
}: PpsrRegisterTabProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-sunken/50 p-3 rounded-lg border border-line">
        <div className="relative w-full md:max-w-xs">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search title, report ID or lead..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <span className="text-xs font-medium text-ink-muted shrink-0">Filters:</span>

          <div className="w-40">
            <Select value={plantFilter} onChange={(e) => setPlantFilter(e.target.value)} aria-label="Filter by plant">
              <option value="all">All plants</option>
              <option value="Pune">Pune plant</option>
              <option value="Chennai">Chennai plant</option>
              <option value="Hosur">Hosur plant</option>
            </Select>
          </div>

          <div className="w-40">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="all">All statuses</option>
              <option value="Open">Open</option>
              <option value="In-Progress">In-Progress</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>
        </div>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Report ID</Th>
            <Th>Problem title &amp; location</Th>
            <Th>Discovered by &amp; on</Th>
            <Th>Primary root cause</Th>
            <Th className="text-center">Status</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {filteredReports.length === 0 ? (
            <TableEmpty colSpan={6}>No PPSR reports match the active filters.</TableEmpty>
          ) : (
            filteredReports.map((r) => {
              const rowStatus =
                r.status === 'Open' ? 'danger' : r.status === 'In-Progress' ? 'warn' : 'ok';
              const badgeTone =
                r.status === 'Open' ? 'danger' : r.status === 'In-Progress' ? 'warn' : 'ok';

              return (
                <Tr key={r.id} status={rowStatus}>
                  <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">{r.ppsrNo}</Td>
                  <Td className="space-y-0.5">
                    <span className="font-semibold text-ink text-sm block">{r.title}</span>
                    <span className="text-xs text-ink-muted block">
                      {r.plant || 'Pune'} · Line: {r.lineStation || 'ST-3'}
                    </span>
                  </Td>
                  <Td className="text-xs text-ink-muted whitespace-nowrap">
                    <span className="block font-medium text-ink">{r.discoveredBy || r.leadOwner}</span>
                    <span className="block tabular-nums">
                      Opened: {r.openingDate || (r.createdAt ? r.createdAt.split('T')[0] : r.discoveredOn || '—')}
                    </span>
                    {r.status === 'Closed' && (
                      <span className="block text-ok-ink font-medium tabular-nums">
                        Closed: {r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || '—'}
                      </span>
                    )}
                  </Td>
                  <Td>
                    <p className="text-xs text-ink-muted line-clamp-2 max-w-sm whitespace-pre-wrap">
                      {r.rootCauseAnalysis || 'Investigation in progress.'}
                    </p>
                  </Td>
                  <Td className="text-center whitespace-nowrap">
                    <Badge dot tone={badgeTone}>{r.status}</Badge>
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={Compass}
                        onClick={() => setPresentingReport(r)}
                        title="Open committee presentation mode"
                      >
                        Present
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Printer}
                        aria-label="Inspect sheet and print"
                        onClick={() => onInspectReport && onInspectReport(r)}
                        title="Inspect sheet & print"
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={ChevronRight}
                        aria-label="Select report"
                        onClick={() => setSelectedReport(r)}
                        title="Select report"
                      />
                    </div>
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
