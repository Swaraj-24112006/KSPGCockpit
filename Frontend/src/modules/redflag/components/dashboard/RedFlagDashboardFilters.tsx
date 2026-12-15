import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Button, Card, Field, Select } from '../../../../ui';
import { SfcModuleStandardDrillBoard, SfcStandardRecord } from '../common/SfcPowerBiShared';

interface RedFlagDashboardFiltersProps {
  redFlags: RedFlag[];
  filteredFlags: RedFlag[];
  plantFilter: string;
  setPlantFilter: (v: string) => void;
  originatorDeptFilter: string;
  setOriginatorDeptFilter: (v: string) => void;
  targetDeptFilter: string;
  setTargetDeptFilter: (v: string) => void;
  defectTypeFilter: string;
  setDefectTypeFilter: (v: string) => void;
  category5MFilter: string;
  setCategory5MFilter: (v: string) => void;
  severityFilter: string;
  setSeverityFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  viewMode: 'all' | 'workflow' | 'matrix' | 'pareto' | 'sustenance';
  setViewMode: (v: 'all' | 'workflow' | 'matrix' | 'pareto' | 'sustenance') => void;
  resetFilters: () => void;
}

export function RedFlagDashboardFilters({
  redFlags,
  filteredFlags,
  plantFilter, setPlantFilter,
  originatorDeptFilter, setOriginatorDeptFilter,
  targetDeptFilter, setTargetDeptFilter,
  defectTypeFilter, setDefectTypeFilter,
  category5MFilter, setCategory5MFilter,
  severityFilter, setSeverityFilter,
  statusFilter, setStatusFilter,
  viewMode, setViewMode,
  resetFilters
}: RedFlagDashboardFiltersProps) {
  return (
    <>
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-line gap-3">
          <div className="flex items-center flex-wrap gap-2">
            <Filter className="w-4 h-4 text-danger" />
            <span className="text-sm font-semibold text-ink">
              Red Flag analytics &amp; multi-combination filters
            </span>
            <Badge tone="danger">
              Showing {filteredFlags.length} of {redFlags.length}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="secondary" icon={RotateCcw} onClick={resetFilters}>
              Reset all
            </Button>

            <div className="flex flex-wrap items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {(
                [
                  { id: 'all', label: 'All views' },
                  { id: 'workflow', label: '3-Actor workflow' },
                  { id: 'matrix', label: 'Dept matrix' },
                  { id: 'pareto', label: '5M Pareto & hotspots' },
                  { id: 'sustenance', label: '3M sustenance & photos' }
                ] as const
              ).map((m) => (
                <Button
                  key={m.id}
                  type="button"
                  size="sm"
                  variant={viewMode === m.id ? 'primary' : 'ghost'}
                  onClick={() => setViewMode(m.id)}
                >
                  {m.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <Field label="Mini-Factory">
            <Select value={plantFilter} onChange={(e) => setPlantFilter(e.target.value)}>
              <option value="ALL">All plants (MF1-3)</option>
              <option value="MF1">MF1 (Assembly)</option>
              <option value="MF2">MF2 (Machining)</option>
              <option value="MF3">MF3 (Moulding)</option>
            </Select>
          </Field>

          <Field label="Initiator dept">
            <Select value={originatorDeptFilter} onChange={(e) => setOriginatorDeptFilter(e.target.value)}>
              <option value="ALL">All initiators</option>
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety & EHS">Safety &amp; EHS</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
            </Select>
          </Field>

          <Field label="Target dept">
            <Select value={targetDeptFilter} onChange={(e) => setTargetDeptFilter(e.target.value)}>
              <option value="ALL">All target depts</option>
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Supplier / Inward">Supplier / Inward</option>
            </Select>
          </Field>

          <Field label="Defect type">
            <Select value={defectTypeFilter} onChange={(e) => setDefectTypeFilter(e.target.value)}>
              <option value="ALL">All defect types</option>
              <option value="Quality">Quality</option>
              <option value="Machine">Machine</option>
              <option value="Process">Process</option>
              <option value="Safety">Safety</option>
              <option value="Material">Material</option>
              <option value="5S">5S</option>
            </Select>
          </Field>

          <Field label="5M category">
            <Select value={category5MFilter} onChange={(e) => setCategory5MFilter(e.target.value)}>
              <option value="ALL">All 5M categories</option>
              <option value="Machine">Machine</option>
              <option value="Method">Method</option>
              <option value="Material">Material</option>
              <option value="Man">Man</option>
              <option value="Measurement">Measurement</option>
              <option value="Environment">Environment</option>
            </Select>
          </Field>

          <Field label="Severity">
            <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="ALL">All severities</option>
              <option value="Critical">Critical (Line stop)</option>
              <option value="Major">Major (Quarantine)</option>
              <option value="Moderate">Moderate (Rework)</option>
            </Select>
          </Field>

          <Field label="Workflow stage">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All stages</option>
              <option value="Open">Stage 1→2: Open</option>
              <option value="Contained">Stage 2→3: Contained</option>
              <option value="Sustenance">Stage 3: 3M sustenance</option>
              <option value="Closed">Closed (90d verified)</option>
            </Select>
          </Field>
        </div>
      </Card>

      <SfcModuleStandardDrillBoard
        moduleTitle="Red Flag hierarchical drill-down & quarantine Pareto"
        moduleSubtitle="Drill down from Minifactory → Production line / area → 5M cause → Responsible target person"
        moduleBadge="Red Flag analytics"
        accentColor="rose"
        level1Label="Minifactory"
        level2Label="Line / Area"
        level3Label="5M Root Category"
        metricLabel="Quarantined WIP (Pcs)"
        records={filteredFlags.map((rf): SfcStandardRecord => ({
          id: rf.id,
          code: rf.redFlagNo,
          title: rf.redFlagDescription,
          level1: rf.mfName || 'MF1',
          level2: rf.lineAreaName || 'Assembly Line',
          level3: rf.category5M || rf.redFlagType || 'Method',
          owner: rf.targetPerson || rf.raisedBy,
          status: rf.status === 'Closed' ? 'Completed' : rf.status === 'Open' ? 'Open' : 'In-Progress',
          rawStatus: rf.status,
          period: rf.raisedDate,
          metricValue: rf.suspectQtyQuarantined || 0
        }))}
      />
    </>
  );
}
