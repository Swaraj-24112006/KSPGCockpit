import React from 'react';
import { Search } from 'lucide-react';
import { RedFlag } from '../../../types';
import { Button, Card, Input, Select, Stat } from '../../../ui';

interface RedFlagTrackerToolbarProps {
  redFlags: RedFlag[];
  totalFlags: number;
  openCount: number;
  containedCount: number;
  underSustenanceCount: number;
  closedCount: number;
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
}

export function RedFlagTrackerToolbar({
  redFlags,
  totalFlags,
  openCount,
  containedCount,
  underSustenanceCount,
  closedCount,
  searchTerm, setSearchTerm,
  statusFilter, setStatusFilter,
  targetDeptFilter, setTargetDeptFilter,
  category5MFilter, setCategory5MFilter,
  severityFilter, setSeverityFilter,
  viewLayout, setViewLayout
}: RedFlagTrackerToolbarProps) {
  const qaBacklog = redFlags.filter(r => r.qaCustodianStatus === 'Review Pending' || !r.qaCustodianStatus).length;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Total raised" value={totalFlags} hint="Shop floor non-conformances" />
        <Stat
          label="Open / action needed"
          value={openCount + containedCount}
          tone={openCount > 0 ? 'danger' : 'warn'}
          hint={`${containedCount} WIP lots contained`}
        />
        <Stat
          label="Under 3M sustenance"
          value={underSustenanceCount}
          tone="warn"
          hint="Points kept open (M1/M2/M3)"
        />
        <Stat
          label="3M sustained & closed"
          value={closedCount}
          tone="ok"
          hint="90-day zero recurrence audited"
        />
        <Stat label="QA custodian backlog" value={qaBacklog} hint="Pending QA verification" />
      </div>

      <Card padding="md" className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search by RF No, defect description, raised by, target lead, station..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="w-48">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
            <option value="All">All statuses</option>
            <option value="Open">Open (Fresh)</option>
            <option value="Contained">Contained (WIP quarantined)</option>
            <option value="In-Progress">In-progress (CAPA)</option>
            <option value="Under-Sustenance">Under 3M sustenance</option>
            <option value="Closed">Closed (3M achieved)</option>
          </Select>
        </div>

        <div className="w-44">
          <Select value={targetDeptFilter} onChange={(e) => setTargetDeptFilter(e.target.value)}>
            <option value="All">All target depts</option>
            <option value="Production">Production</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Tooling & Die">Tooling &amp; Die</option>
            <option value="Quality">Quality</option>
            <option value="Logistics & Stores">Stores &amp; Inward</option>
          </Select>
        </div>

        <div className="w-44">
          <Select value={category5MFilter} onChange={(e) => setCategory5MFilter(e.target.value)}>
            <option value="All">All 5M categories</option>
            <option value="Man">Man</option>
            <option value="Machine">Machine</option>
            <option value="Material">Material</option>
            <option value="Method">Method</option>
            <option value="Measurement">Measurement</option>
            <option value="Environment">Environment</option>
          </Select>
        </div>

        <div className="w-44">
          <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
            <option value="All">All severities</option>
            <option value="Critical (Line Stop)">Critical (Line stop)</option>
            <option value="Major (Quarantine)">Major (Quarantine)</option>
            <option value="Minor (Observation)">Minor (Observation)</option>
          </Select>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-line bg-sunken p-0.5">
          <Button type="button" size="sm" variant={viewLayout === 'table' ? 'primary' : 'ghost'} onClick={() => setViewLayout('table')}>
            Spreadsheet
          </Button>
          <Button type="button" size="sm" variant={viewLayout === 'cards' ? 'primary' : 'ghost'} onClick={() => setViewLayout('cards')}>
            Cards
          </Button>
        </div>
      </Card>
    </>
  );
}
