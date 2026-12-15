import React, { useMemo, useState } from 'react';
import { Crosshair, Target, Zap } from 'lucide-react';
import { Badge, Banner, Button, Card, Checkbox, Field, Select, Tabs } from '../../../../ui';
import { AccidentReport, NearMissReport, SafetyIncident, SafetyObservation } from '../../types';
import { RiskMatrixResult, computeTargetDateString, evaluateRiskCell } from './riskMatrixData';
import { RiskMatrixGrid } from './RiskMatrixGrid';

export type { RiskMatrixResult };

interface RiskAssessmentMatrixProps {
  observations?: SafetyObservation[];
  nearMisses?: NearMissReport[];
  accidents?: AccidentReport[];
  incidents?: SafetyIncident[];
  onUpdateObservation?: (id: string, data: Partial<SafetyObservation>) => Promise<void> | void;
  onUpdateNearMiss?: (id: string, data: Partial<NearMissReport>) => Promise<void> | void;
  onUpdateAccident?: (id: string, data: Partial<AccidentReport>) => Promise<void> | void;
  onUpdateIncident?: (id: string, data: Partial<SafetyIncident>) => Promise<void> | void;
  compact?: boolean;
  initialLikelihood?: number;
  initialSeverity?: number;
  onSelectPriority?: (result: RiskMatrixResult) => void;
  isCoordinatorRole?: boolean;
}

interface UnifiedAssessableItem {
  uid: string;
  rawId: string;
  source: 'observation' | 'nearmiss' | 'accident' | 'incident';
  code: string;
  title: string;
  location: string;
  date: string;
  currentPriorityLabel: string;
  inferredLikelihood: number;
  inferredSeverity: number;
}

export default function RiskAssessmentMatrix({
  observations = [],
  nearMisses = [],
  accidents = [],
  incidents = [],
  onUpdateObservation,
  onUpdateNearMiss,
  onUpdateAccident,
  onUpdateIncident,
  compact = false,
  initialLikelihood = 4,
  initialSeverity = 4,
  onSelectPriority,
  isCoordinatorRole = false,
}: RiskAssessmentMatrixProps) {
  const [selectedLikelihood, setSelectedLikelihood] = useState<number>(initialLikelihood);
  const [selectedSeverity, setSelectedSeverity] = useState<number>(initialSeverity);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'observation' | 'nearmiss' | 'accident'>('all');
  const [selectedRecordUid, setSelectedRecordUid] = useState<string>('');
  const [autoAssignOnClick, setAutoAssignOnClick] = useState<boolean>(true);
  const [lastAssignedBanner, setLastAssignedBanner] = useState<string | null>(null);
  const [localPriorityOverrides, setLocalPriorityOverrides] = useState<Record<string, RiskMatrixResult>>({});

  const assessableItems = useMemo<UnifiedAssessableItem[]>(() => {
    const list: UnifiedAssessableItem[] = [];

    observations.forEach((obs) => {
      const cat = obs.category;
      const infL = cat === 'A' ? 4 : cat === 'B' ? 3 : 2;
      const infS = cat === 'A' ? 4 : cat === 'B' ? 3 : 2;
      list.push({
        uid: `obs-${obs.id}`,
        rawId: obs.id,
        source: 'observation',
        code: `OBS #${obs.srNo}`,
        title: obs.beforeCondition,
        location: `${obs.minifactory} · ${obs.station}`,
        date: obs.date,
        currentPriorityLabel: cat
          ? `Category ${cat} (${cat === 'A' ? 'P1 Critical' : cat === 'B' ? 'P2 High' : 'P3 Medium'})`
          : 'Unassigned (Pending coordinator)',
        inferredLikelihood: infL,
        inferredSeverity: infS,
      });
    });

    nearMisses.forEach((nm) => {
      list.push({
        uid: `nm-${nm.id}`,
        rawId: nm.id,
        source: 'nearmiss',
        code: `NM #${nm.srNo}`,
        title: nm.briefDescription,
        location: `${nm.deptPlant} · ${nm.exactLocation}`,
        date: nm.incidentDate,
        currentPriorityLabel: nm.status === 'Closed' ? 'P3 Medium (Closed)' : 'P2 High (Active investigation)',
        inferredLikelihood: 3,
        inferredSeverity: 3,
      });
    });

    accidents.forEach((acc) => {
      const hasLti = (acc.mandaysLost || 0) > 0;
      list.push({
        uid: `acc-${acc.id}`,
        rawId: acc.id,
        source: 'accident',
        code: acc.recordNo || 'ACC',
        title: `${acc.briefDescription} (${acc.natureOfInjury})`,
        location: `${acc.division} · ${acc.department}`,
        date: acc.accidentDate,
        currentPriorityLabel: hasLti ? 'P1 Critical (Category A · LTI)' : 'P2 High (Category B · Medical)',
        inferredLikelihood: hasLti ? 4 : 3,
        inferredSeverity: hasLti ? 4 : 3,
      });
    });

    incidents.forEach((inc) => {
      const isHigh = inc.type === 'Minor Injury' || inc.type === 'Near Miss';
      list.push({
        uid: `inc-${inc.id}`,
        rawId: inc.id,
        source: 'incident',
        code: `INC-${inc.id.slice(0, 5).toUpperCase()}`,
        title: inc.description,
        location: inc.area,
        date: inc.incidentDate,
        currentPriorityLabel: `${inc.type} (${inc.status})`,
        inferredLikelihood: isHigh ? 4 : 3,
        inferredSeverity: isHigh ? 4 : 2,
      });
    });

    return list;
  }, [observations, nearMisses, accidents, incidents]);

  const filteredItems = useMemo(() => {
    if (sourceFilter === 'all') return assessableItems;
    return assessableItems.filter((item) => item.source === sourceFilter);
  }, [assessableItems, sourceFilter]);

  const activeItem = useMemo(() => {
    if (!selectedRecordUid && filteredItems.length > 0) return filteredItems[0];
    return filteredItems.find((i) => i.uid === selectedRecordUid) || filteredItems[0] || null;
  }, [filteredItems, selectedRecordUid]);

  const currentEvaluation = useMemo(
    () => evaluateRiskCell(selectedLikelihood, selectedSeverity),
    [selectedLikelihood, selectedSeverity]
  );

  const applyPriorityToRecord = async (result: RiskMatrixResult, targetItem: UnifiedAssessableItem | null) => {
    if (onSelectPriority) onSelectPriority(result);
    if (!targetItem) return;

    setLocalPriorityOverrides((prev) => ({ ...prev, [targetItem.uid]: result }));
    const targetDateStr = computeTargetDateString(result.recommendedTargetDays);

    if (targetItem.source === 'observation' && onUpdateObservation) {
      await onUpdateObservation(targetItem.rawId, { category: result.category, targetDate: targetDateStr });
    } else if (targetItem.source === 'nearmiss' && onUpdateNearMiss) {
      await onUpdateNearMiss(targetItem.rawId, { actionTargetDate: targetDateStr });
    } else if (targetItem.source === 'accident' && onUpdateAccident) {
      await onUpdateAccident(targetItem.rawId, {
        status: result.score >= 15 ? 'Under Coordinator Investigation' : 'Actions In-Progress',
      });
    } else if (targetItem.source === 'incident' && onUpdateIncident) {
      await onUpdateIncident(targetItem.rawId, { targetDate: targetDateStr });
    }

    setLastAssignedBanner(
      `Assigned ${result.priorityLevel} (Category ${result.category} · Score ${result.score}/25) to ${targetItem.code}`
    );
  };

  const handleCellClick = (likelihood: number, severity: number) => {
    setSelectedLikelihood(likelihood);
    setSelectedSeverity(severity);
    const result = evaluateRiskCell(likelihood, severity);

    if (compact && onSelectPriority) {
      onSelectPriority(result);
      setLastAssignedBanner(`Selected ${result.priorityLevel} → Category ${result.category} (Score ${result.score}/25)`);
      return;
    }

    if (isCoordinatorRole && autoAssignOnClick && activeItem) {
      applyPriorityToRecord(result, activeItem);
    }
  };

  if (compact) {
    return (
      <Card className="p-4 space-y-3 bg-sunken">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Crosshair className="w-4 h-4 text-warn" />
            <span>Interactive 5×5 risk matrix (click cell to set priority)</span>
          </div>
          <Badge tone={currentEvaluation.score >= 15 ? 'danger' : currentEvaluation.score >= 8 ? 'warn' : 'info'}>
            Score {currentEvaluation.score}/25 · {currentEvaluation.priorityLevel} (Cat {currentEvaluation.category})
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 overflow-x-auto">
            <RiskMatrixGrid
              compact
              selectedLikelihood={selectedLikelihood}
              selectedSeverity={selectedSeverity}
              onCellClick={handleCellClick}
            />
          </div>

          <Card className="lg:col-span-5 p-3.5 space-y-2">
            <div className="text-xs text-ink-muted">
              L{selectedLikelihood} ({currentEvaluation.likelihoodLabel}) × S{selectedSeverity} ({currentEvaluation.severityLabel})
            </div>
            <div className="text-sm font-semibold text-ink">
              {currentEvaluation.priorityLevel} · Category {currentEvaluation.category}
            </div>
            <div className="text-xs text-ink-muted">
              <strong className="text-ink">SLA:</strong> {currentEvaluation.slaTarget}
            </div>
            <div className="text-xs text-ink-muted">{currentEvaluation.actionProtocol}</div>
            {lastAssignedBanner && <Badge tone="ok">{lastAssignedBanner}</Badge>}
          </Card>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Target className="w-4 h-4 text-danger" />
            <span>ISO 45001 / EHS HIRA risk evaluation • 5×5 likelihood vs severity</span>
          </div>
          <h2 className="text-base font-semibold text-ink">Risk assessment matrix</h2>
        </div>

        <div className="bg-sunken border border-line rounded-lg px-4 py-2.5 shrink-0">
          <div className="text-xs text-ink-muted">Active matrix cell</div>
          <div className="text-base font-semibold tabular-nums text-ink">
            L{selectedLikelihood} × S{selectedSeverity} = {currentEvaluation.score}/25
          </div>
          <Badge tone={currentEvaluation.score >= 15 ? 'danger' : currentEvaluation.score >= 8 ? 'warn' : 'info'}>
            {currentEvaluation.priorityLevel} · Category {currentEvaluation.category}
          </Badge>
        </div>
      </Card>

      {lastAssignedBanner && (
        <Banner
          tone="ok"
          title="Priority updated"
          action={<Button size="sm" variant="ghost" onClick={() => setLastAssignedBanner(null)}>Dismiss</Button>}
        >
          {lastAssignedBanner}
        </Banner>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card className="xl:col-span-7 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h3 className="text-sm font-semibold text-ink">5×5 Risk matrix (Likelihood × Severity)</h3>
            {isCoordinatorRole && (
              <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                <Checkbox checked={autoAssignOnClick} onChange={(e) => setAutoAssignOnClick(e.target.checked)} />
                <span>Auto-assign on cell click</span>
              </label>
            )}
          </div>

          <RiskMatrixGrid
            selectedLikelihood={selectedLikelihood}
            selectedSeverity={selectedSeverity}
            onCellClick={handleCellClick}
          />

          <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <Card className="p-3" stripe="danger">
              <div className="font-semibold text-danger-ink">Score 15–25 · P1 Critical</div>
              <div className="text-ink mt-0.5">Category A (Stop work)</div>
              <div className="text-ink-muted mt-0.5">&lt; 2 hr containment SLA</div>
            </Card>
            <Card className="p-3" stripe="warn">
              <div className="font-semibold text-warn-ink">Score 8–12 · P2 High</div>
              <div className="text-ink mt-0.5">Category B (Urgent CAPA)</div>
              <div className="text-ink-muted mt-0.5">24 hr ICA · 3-day PCA</div>
            </Card>
            <Card className="p-3" stripe="brand">
              <div className="font-semibold text-brand-ink">Score 4–6 · P3 Medium</div>
              <div className="text-ink mt-0.5">Category C (Standard fix)</div>
              <div className="text-ink-muted mt-0.5">7-day engineering / SOP</div>
            </Card>
            <Card className="p-3" stripe="ok">
              <div className="font-semibold text-ok-ink">Score 1–3 · P4 Low</div>
              <div className="text-ink mt-0.5">Category C (Monitor)</div>
              <div className="text-ink-muted mt-0.5">14-day Gemba sustenance</div>
            </Card>
          </div>
        </Card>

        <div className="xl:col-span-5 space-y-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-semibold text-ink">1. Target incident</h3>
              <Badge tone="neutral">{filteredItems.length} records</Badge>
            </div>

            <Tabs
              value={sourceFilter}
              onChange={(v) => {
                setSourceFilter(v as any);
                setSelectedRecordUid('');
              }}
              tabs={[
                { id: 'all', label: 'All' },
                { id: 'observation', label: 'Observations' },
                { id: 'nearmiss', label: 'Near misses' },
                { id: 'accident', label: 'Accidents' },
              ]}
            />

            <Field label="Target safety record">
              <Select
                value={activeItem?.uid || ''}
                onChange={(e) => {
                  const nextUid = e.target.value;
                  setSelectedRecordUid(nextUid);
                  const found = assessableItems.find((i) => i.uid === nextUid);
                  if (found) {
                    const override = localPriorityOverrides[found.uid];
                    setSelectedLikelihood(override ? override.likelihood : found.inferredLikelihood);
                    setSelectedSeverity(override ? override.severity : found.inferredSeverity);
                  }
                }}
              >
                {filteredItems.map((item) => (
                  <option key={item.uid} value={item.uid}>
                    [{item.code}] {item.location} — {item.title.slice(0, 65)}
                  </option>
                ))}
              </Select>
            </Field>

            {activeItem && (
              <div className="bg-sunken border border-line rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-ink-muted">
                  <span className="font-code text-ink">{activeItem.code}</span>
                  <span>·</span>
                  <span>{activeItem.date}</span>
                  <span>·</span>
                  <span>{activeItem.location}</span>
                </div>
                <div className="font-medium text-ink">{activeItem.title}</div>
                <div className="pt-2 flex items-center justify-between text-ink-muted border-t border-line">
                  <span>Current priority:</span>
                  <strong className="text-ink">
                    {localPriorityOverrides[activeItem.uid]
                      ? `${localPriorityOverrides[activeItem.uid].priorityLevel} (Cat ${localPriorityOverrides[activeItem.uid].category} · Score ${localPriorityOverrides[activeItem.uid].score})`
                      : activeItem.currentPriorityLabel}
                  </strong>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-4">
            <div className="border-b border-line pb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink">2. Calculated priority &amp; SLA</h3>
                <p className="text-xs text-ink-muted">Based on selected cell (L{selectedLikelihood} × S{selectedSeverity})</p>
              </div>
              <Badge tone="neutral">{currentEvaluation.score}/25</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-sunken border border-line rounded-lg p-3">
                <div className="text-ink-muted">Priority level</div>
                <div className="text-sm font-semibold text-ink mt-1">{currentEvaluation.priorityLevel}</div>
              </div>
              <div className="bg-sunken border border-line rounded-lg p-3">
                <div className="text-ink-muted">EHS category</div>
                <div className="text-sm font-semibold text-ink mt-1">
                  Category {currentEvaluation.category} ({currentEvaluation.incidentSeverity})
                </div>
              </div>
            </div>

            <div className="bg-sunken border border-line rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">Containment &amp; closure SLA:</span>
                <strong className="text-ink">{currentEvaluation.slaTarget}</strong>
              </div>
              <div className="text-ink-muted pt-1 border-t border-line">
                <strong className="text-ink">Mandatory protocol:</strong> {currentEvaluation.actionProtocol}
              </div>
            </div>

            {isCoordinatorRole ? (
              <Button
                type="button"
                variant="primary"
                icon={Zap}
                className="w-full"
                onClick={() => applyPriorityToRecord(currentEvaluation, activeItem)}
              >
                Assign {currentEvaluation.priorityLevel} (Cat {currentEvaluation.category}) to {activeItem ? activeItem.code : 'Incident'}
              </Button>
            ) : (
              <Banner tone="info">Safety coordinator role required to assign priority.</Banner>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
