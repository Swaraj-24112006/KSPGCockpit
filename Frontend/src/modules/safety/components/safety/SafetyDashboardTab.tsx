import React from 'react';
import { ArrowRight, Clock, ShieldCheck, Target } from 'lucide-react';
import { Badge, Button, Card, Stat } from '../../../../ui';
import { AccidentReport, NearMissReport, SafetyObservation } from '../../types';

interface SafetyDashboardTabProps {
  observations: SafetyObservation[];
  nearMisses: NearMissReport[];
  accidents: AccidentReport[];
  onNavigateSubmodule: (tab: 'observations' | 'nearmiss' | 'accidents' | 'timeline' | 'risk-matrix' | 'dashboard') => void;
}

export default function SafetyDashboardTab({
  observations,
  nearMisses,
  accidents,
  onNavigateSubmodule,
}: SafetyDashboardTabProps) {
  const totalAccidents = accidents.length;
  const lostTimeAccidents = accidents.filter((a) => (a.mandaysLost || 0) > 0).length;
  const firstAidAccidents = accidents.filter((a) => (a.mandaysLost || 0) === 0).length;
  const totalNearMisses = nearMisses.length;
  const totalObservations = observations.length;

  const catACount = observations.filter((o) => o.category === 'A').length;
  const catBCount = observations.filter((o) => o.category === 'B').length;
  const catCCount = observations.filter((o) => o.category === 'C').length;
  const catPendingCount = observations.filter((o) => !o.category).length;

  const unsafeActCount = observations.filter((o) => o.legend === 'Unsafe act').length;
  const unsafeConditionCount = observations.filter((o) => o.legend === 'Unsafe condition').length;

  const daysWithoutLTI = 294;

  const distributionRows = [
    { label: 'Category A (Critical)', count: catACount, barClass: 'bg-danger', textClass: 'text-danger-ink' },
    { label: 'Category B (High)', count: catBCount, barClass: 'bg-warn', textClass: 'text-warn-ink' },
    { label: 'Category C (Medium / Low)', count: catCCount, barClass: 'bg-brand', textClass: 'text-brand-ink' },
    { label: 'Pending category', count: catPendingCount, barClass: 'bg-ink-muted', textClass: 'text-ink-muted' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Safe days without LTI" value={daysWithoutLTI} tone="ok" hint="Zero-harm target streak" />
        <Stat label="Safety observations" value={totalObservations} hint="Attachment 1 hazard register" />
        <Stat
          label="Near-miss reports"
          value={totalNearMisses}
          tone={totalNearMisses > 0 ? 'warn' : 'ok'}
          hint="Attachment 2 investigations"
        />
        <Stat
          label="Accident reports"
          value={totalAccidents}
          tone={lostTimeAccidents > 0 ? 'danger' : totalAccidents > 0 ? 'warn' : 'ok'}
          hint={`${lostTimeAccidents} LTI / ${firstAidAccidents} first-aid`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Submodule 01</span>
              <Badge tone="neutral">{totalObservations} records</Badge>
            </div>
            <h3 className="text-base font-semibold text-ink">Safety observations</h3>
            <p className="text-xs text-ink-muted">Proactive unsafe acts and physical conditions with 5-Why RCA.</p>
          </div>
          <Button variant="secondary" icon={ArrowRight} onClick={() => onNavigateSubmodule('observations')}>
            Open register
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4" stripe={totalNearMisses > 0 ? 'warn' : undefined}>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Submodule 02</span>
              <Badge tone={totalNearMisses > 0 ? 'warn' : 'neutral'}>{totalNearMisses} records</Badge>
            </div>
            <h3 className="text-base font-semibold text-ink">Near-miss register</h3>
            <p className="text-xs text-ink-muted">Close-call investigations and horizontal plant deployment.</p>
          </div>
          <Button variant="secondary" icon={ArrowRight} onClick={() => onNavigateSubmodule('nearmiss')}>
            Open register
          </Button>
        </Card>

        <Card
          className="p-5 flex flex-col justify-between gap-4"
          stripe={lostTimeAccidents > 0 ? 'danger' : totalAccidents > 0 ? 'warn' : undefined}
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>Submodule 03</span>
              <Badge tone={totalAccidents > 0 ? 'danger' : 'neutral'}>{totalAccidents} records</Badge>
            </div>
            <h3 className="text-base font-semibold text-ink">Accident reports</h3>
            <p className="text-xs text-ink-muted">OHC medical assessments, Ishikawa fishbone, and CAPA closure.</p>
          </div>
          <Button variant="secondary" icon={ArrowRight} onClick={() => onNavigateSubmodule('accidents')}>
            Open register
          </Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-ok" />
              <h3 className="text-sm font-semibold text-ink">Heinrich safety triangle</h3>
            </div>
            <Badge tone="ok" dot>Live count</Badge>
          </div>

          <div className="flex flex-col items-center justify-center py-3 space-y-2">
            <div className="w-56 bg-danger-tint text-danger-ink border border-danger/30 text-center py-2.5 rounded-md">
              <div className="text-xs font-medium">Accidents</div>
              <div className="text-base font-semibold tabular-nums">
                {totalAccidents}{' '}
                <span className="text-xs font-normal">({lostTimeAccidents} LTI / {firstAidAccidents} first-aid)</span>
              </div>
            </div>

            <div className="w-76 bg-warn-tint text-warn-ink border border-warn/30 text-center py-2.5 rounded-md">
              <div className="text-xs font-medium">Near misses</div>
              <div className="text-base font-semibold tabular-nums">{totalNearMisses}</div>
            </div>

            <div className="w-96 max-w-full bg-ok-tint text-ok-ink border border-ok/30 text-center py-3 rounded-md">
              <div className="text-xs font-medium">Safety observations</div>
              <div className="text-lg font-semibold tabular-nums">{totalObservations}</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="border-b border-line pb-2">
            <h3 className="text-sm font-semibold text-ink">Observation category distribution</h3>
          </div>

          <div className="space-y-3">
            {distributionRows.map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className={row.textClass}>{row.label}</span>
                  <span className="tabular-nums text-ink">{row.count}</span>
                </div>
                <div className="w-full bg-sunken h-2 rounded-sm overflow-hidden">
                  <div
                    className={`${row.barClass} h-full`}
                    style={{ width: `${totalObservations > 0 ? (row.count / totalObservations) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-line grid grid-cols-2 gap-3 text-center">
            <div className="bg-sunken p-3 rounded-lg border border-line">
              <div className="text-xs text-ink-muted font-medium">Unsafe conditions</div>
              <div className="text-lg font-semibold tabular-nums text-warn-ink mt-0.5">{unsafeConditionCount}</div>
            </div>
            <div className="bg-sunken p-3 rounded-lg border border-line">
              <div className="text-xs text-ink-muted font-medium">Unsafe acts</div>
              <div className="text-lg font-semibold tabular-nums text-danger-ink mt-0.5">{unsafeActCount}</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-danger-tint text-danger-ink rounded-lg shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-ink-muted">5×5 Priority grid</div>
              <h3 className="text-sm font-semibold text-ink">Risk assessment matrix</h3>
            </div>
          </div>
          <Button variant="primary" icon={ArrowRight} onClick={() => onNavigateSubmodule('risk-matrix')}>
            Open matrix
          </Button>
        </Card>

        <Card className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-warn-tint text-warn-ink rounded-lg shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-ink-muted">5-Stage stepper</div>
              <h3 className="text-sm font-semibold text-ink">Incident timeline</h3>
            </div>
          </div>
          <Button variant="secondary" icon={ArrowRight} onClick={() => onNavigateSubmodule('timeline')}>
            Open timeline
          </Button>
        </Card>
      </div>
    </div>
  );
}
