import React from 'react';
import { BarChart3, Layers, AlertTriangle, Calendar, CheckCircle, Award, Camera } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Button, Card } from '../../../../ui';
import { parseTimeGapMinutes } from '../../hooks/useRedFlagDashboard';

interface Pareto5MItem {
  category: string;
  count: number;
  quarantined: number;
  pct: number;
  cumulativePct: number;
}

interface DefectTypeStat {
  type: string;
  count: number;
  open: number;
  quarantined: number;
  pct: number;
}

interface StationHotspot {
  station: string;
  line: string;
  mf: string;
  count: number;
  quarantined: number;
  dominant5M: string;
}

export function RedFlagDashboardParetoSection({
  pareto5M,
  defectTypeStats,
  stationHotspots,
  defectTypeFilter,
  onToggleDefectType
}: {
  pareto5M: Pareto5MItem[];
  defectTypeStats: DefectTypeStat[];
  stationHotspots: StationHotspot[];
  defectTypeFilter: string;
  onToggleDefectType: (type: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card padding="md" className="lg:col-span-4 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-semibold text-ink">5M root cause Pareto (80/20)</h3>
          </div>
          <span className="text-xs text-ink-muted">Ranked</span>
        </div>

        <div className="space-y-3">
          {pareto5M.map((item, i) => (
            <div key={item.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  #{i + 1} {item.category} <span className="text-ink-muted font-normal">({item.quarantined} pcs)</span>
                </span>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <strong className="text-ink">{item.count}</strong>
                  <span className="text-ink-muted">({item.pct}%)</span>
                  <Badge tone="info">Cum {item.cumulativePct}%</Badge>
                </div>
              </div>
              <div className="h-2 w-full bg-sunken rounded-xs overflow-hidden">
                <div
                  className={`h-full ${i === 0 ? 'bg-danger' : i === 1 ? 'bg-brand' : 'bg-warn'}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="md" className="lg:col-span-4 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-danger" />
            <h3 className="text-sm font-semibold text-ink">Defect category &amp; WIP impact</h3>
          </div>
          <span className="text-xs text-ink-muted">By type</span>
        </div>

        <div className="space-y-2">
          {defectTypeStats.map(dt => {
            const selected = defectTypeFilter === dt.type;
            return (
              <button
                key={dt.type}
                type="button"
                onClick={() => onToggleDefectType(dt.type)}
                className={`w-full text-left p-2.5 rounded-md border transition cursor-pointer flex items-center justify-between ${
                  selected ? 'bg-brand-tint text-brand-ink border-brand' : 'bg-sunken border-line hover:bg-surface'
                }`}
              >
                <div>
                  <span className="text-xs font-semibold block text-ink">{dt.type} non-conformance</span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {dt.quarantined} pcs quarantined · {dt.open} open
                  </span>
                </div>
                <div className="text-right tabular-nums">
                  <span className="text-sm font-semibold block text-ink">{dt.count}</span>
                  <span className="text-xs text-ink-muted">{dt.pct}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card padding="md" className="lg:col-span-4 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warn" />
            <h3 className="text-sm font-semibold text-ink">Top shopfloor station hotspots</h3>
          </div>
          <span className="text-xs text-ink-muted">Gemba focus</span>
        </div>

        <div className="space-y-2.5">
          {stationHotspots.map(st => (
            <div key={`${st.station}-${st.line}`} className="p-2.5 bg-sunken border border-line rounded-md flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <Badge tone="neutral">{st.mf}</Badge>
                  <span className="text-xs font-semibold text-ink">{st.station}</span>
                </div>
                <span className="text-xs text-ink-muted block mt-0.5">{st.line} · 5M: {st.dominant5M}</span>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-xs font-semibold text-danger-ink block">{st.count} flags</span>
                <span className="text-xs text-warn-ink">{st.quarantined} pcs WIP</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function RedFlagDashboardSustenanceSection({
  filteredFlags,
  m1Checked, m1Passed,
  m2Checked, m2Passed,
  m3Checked, m3Passed,
  closedCount,
  onNavigateToTab,
  onOpenWorkflowStage,
  onSelectRedFlag
}: {
  filteredFlags: RedFlag[];
  m1Checked: number; m1Passed: number;
  m2Checked: number; m2Passed: number;
  m3Checked: number; m3Passed: number;
  closedCount: number;
  onNavigateToTab?: (tab: string) => void;
  onOpenWorkflowStage?: (rf: RedFlag | null, stage: 'initiator' | 'target' | 'quality') => void;
  onSelectRedFlag?: (rf: RedFlag) => void;
}) {
  return (
    <div className="space-y-6">
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-line pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-ok" />
            <h3 className="text-sm font-semibold text-ink">
              3-Month sustenance governance funnel (90-day open rule)
            </h3>
          </div>
          {onNavigateToTab && (
            <Button type="button" size="sm" variant="secondary" onClick={() => onNavigateToTab('sustenance')}>
              Open 3M audit table
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card padding="md" className="bg-sunken flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-ink-muted block">Month 1 audit (Day 30)</span>
              <div className="text-2xl font-semibold text-ink mt-1 tabular-nums">{m1Passed} / {m1Checked || 1}</div>
              <span className="text-xs text-ok-ink block mt-0.5 tabular-nums">
                {m1Checked > 0 ? Math.round((m1Passed / m1Checked) * 100) : 100}% zero recurrence verified
              </span>
            </div>
            <CheckCircle className="w-7 h-7 text-ok" />
          </Card>

          <Card padding="md" className="bg-sunken flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-ink-muted block">Month 2 audit (Day 60)</span>
              <div className="text-2xl font-semibold text-ink mt-1 tabular-nums">{m2Passed} / {m2Checked || 1}</div>
              <span className="text-xs text-brand-ink block mt-0.5 tabular-nums">
                {m2Checked > 0 ? Math.round((m2Passed / m2Checked) * 100) : 100}% Poka-Yoke &amp; SOP sustained
              </span>
            </div>
            <CheckCircle className="w-7 h-7 text-brand" />
          </Card>

          <Card padding="md" stripe="ok" className="bg-ok-tint/30 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-ok-ink block">Month 3 final sign-off (Day 90)</span>
              <div className="text-2xl font-semibold text-ink mt-1 tabular-nums">{m3Passed} / {m3Checked || 1}</div>
              <span className="text-xs text-ok-ink font-medium block mt-0.5 tabular-nums">
                {closedCount} closed by QA custodian
              </span>
            </div>
            <Award className="w-7 h-7 text-ok" />
          </Card>
        </div>
      </Card>

      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-line pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-danger" />
            <h3 className="text-sm font-semibold text-ink">
              Visual time-gap evidence board (T0 defect vs T1 containment)
            </h3>
          </div>
          <span className="text-xs text-ink-muted">Click any card to open Stage 2 / Stage 3 workflow</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFlags.slice(0, 6).map(rf => {
            const gapMins = parseTimeGapMinutes(rf);
            const gapText = rf.containmentTimeGap || (gapMins !== null ? `${gapMins} mins gap` : 'Awaiting T1');
            return (
              <Card
                key={rf.id}
                padding="md"
                stripe={rf.status === 'Open' ? 'danger' : rf.status === 'Closed' ? 'ok' : 'warn'}
                className="bg-sunken flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-code font-semibold text-xs text-danger-ink">{rf.redFlagNo}</span>
                    <Badge tone="neutral">{gapText}</Badge>
                  </div>

                  <div className="text-xs text-ink font-medium line-clamp-1">
                    {rf.stationName} ({rf.lineAreaName})
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-surface p-1.5 rounded-md border border-danger/30">
                      <span className="text-xs font-semibold text-danger-ink block mb-1">1. Initiator (T0)</span>
                      <div className="aspect-video bg-danger-tint/30 rounded overflow-hidden flex items-center justify-center">
                        {rf.evidencePhoto ? (
                          <img src={rf.evidencePhoto} alt="T0 Defect" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-xs text-ink-faint">No T0</span>
                        )}
                      </div>
                    </div>

                    <div className="bg-surface p-1.5 rounded-md border border-ok/30">
                      <span className="text-xs font-semibold text-ok-ink block mb-1">2. Target (T1)</span>
                      <div className="aspect-video bg-ok-tint/30 rounded overflow-hidden flex items-center justify-center">
                        {rf.countermeasurePhoto || rf.closureEvidence ? (
                          <img src={rf.countermeasurePhoto || rf.closureEvidence} alt="T1 Containment" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-xs text-warn-ink font-medium text-center px-1">Pending T1</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-surface p-2 rounded-md border border-line">
                    <div>
                      <span className="text-ink-muted block">Initiator:</span>
                      <span className="font-semibold text-ink truncate block">{rf.raisedBy}</span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Target person:</span>
                      <span className="font-semibold text-warn-ink truncate block">{rf.targetPerson || rf.targetDepartment}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-line gap-2">
                  <span className="text-xs font-semibold text-danger-ink tabular-nums">
                    WIP held: {rf.suspectQtyQuarantined || 0} pcs
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onOpenWorkflowStage && (
                      <Button
                        type="button"
                        size="sm"
                        variant={rf.status === 'Open' ? 'danger' : 'primary'}
                        onClick={() => onOpenWorkflowStage(rf, rf.status === 'Open' ? 'target' : 'quality')}
                      >
                        {rf.status === 'Open' ? 'Log T1' : 'Verify'}
                      </Button>
                    )}
                    {onSelectRedFlag && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => onSelectRedFlag(rf)}>
                        Inspect
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
