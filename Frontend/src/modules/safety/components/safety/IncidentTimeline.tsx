import React, { useMemo, useState } from 'react';
import {
  Building,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Play,
  Printer,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import {
  buildTimelineItems,
  DEFAULT_TIMELINE_PRESETS,
  type IncidentTimelineItem,
  type IncidentTimelineProps,
  type TimelineStage,
} from './safetyTimelinePresets';

export type { IncidentTimelineItem, TimelineStage };

export default function IncidentTimeline({
  observations = [],
  selectedIncidentId,
  onSelectIncident,
  onAdvanceStage,
  isCoordinatorRole = false,
}: IncidentTimelineProps) {
  const timelineItems = useMemo(() => buildTimelineItems(observations), [observations]);

  const [activeIncidentId, setActiveIncidentId] = useState<string>(
    selectedIncidentId || DEFAULT_TIMELINE_PRESETS[0].id
  );

  const activeIncident = useMemo(
    () => timelineItems.find((item) => item.id === activeIncidentId) || timelineItems[0],
    [timelineItems, activeIncidentId]
  );

  const [expandedStageIds, setExpandedStageIds] = useState<Record<string, boolean>>({
    'stage-1': true,
    'stage-2': true,
    'stage-3': true,
    'stage-4': true,
    'stg-1': true,
    'stg-2': true,
    'stg-3': true,
    'stg-4': true,
  });

  const toggleExpand = (stageId: string) => {
    setExpandedStageIds((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const expandAll = () => {
    const allExpanded: Record<string, boolean> = {};
    activeIncident.stages.forEach((stg) => {
      allExpanded[stg.id] = true;
    });
    setExpandedStageIds(allExpanded);
  };

  const collapseAll = () => setExpandedStageIds({});

  const [localStageProgress, setLocalStageProgress] = useState<Record<string, number>>({});
  const currentStageNum = localStageProgress[activeIncident.id] ?? activeIncident.currentStageNumber;

  const handleSimulateNextStage = () => {
    if (currentStageNum >= 5) return;
    const nextStage = currentStageNum + 1;
    setLocalStageProgress((prev) => ({ ...prev, [activeIncident.id]: nextStage }));
    const nextStageObj = activeIncident.stages.find((s) => s.stageNumber === nextStage);
    if (nextStageObj) {
      setExpandedStageIds((prev) => ({ ...prev, [nextStageObj.id]: true }));
    }
    if (onAdvanceStage) onAdvanceStage(activeIncident.id, nextStage);
  };

  const handleResetStages = () => {
    setLocalStageProgress((prev) => ({
      ...prev,
      [activeIncident.id]: activeIncident.currentStageNumber,
    }));
  };

  const progressPercent = Math.min(100, Math.round(((currentStageNum - 1) / 4) * 100));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Card className="p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <Badge tone="warn">5-stage SOP lifecycle</Badge>
              <span>EHS incident progression tracker</span>
            </div>
            <h2 className="text-base font-semibold text-ink mt-1">Incident progression timeline</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>
              Print timeline
            </Button>
            {isCoordinatorRole && (
              <>
                <Button size="sm" variant="primary" icon={Play} disabled={currentStageNum >= 5} onClick={handleSimulateNextStage}>
                  {currentStageNum >= 5 ? 'All stages complete' : `Advance to stage ${currentStageNum + 1}`}
                </Button>
                {localStageProgress[activeIncident.id] && (
                  <Button size="sm" variant="ghost" icon={RefreshCw} onClick={handleResetStages} title="Reset stage" />
                )}
              </>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-line">
          <div className="text-xs font-medium text-ink-muted mb-2">Select active incident to trace progression</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {timelineItems.map((item) => {
              const isSelected = item.id === activeIncident.id;
              const itemCurrentStage = localStageProgress[item.id] ?? item.currentStageNumber;
              const tone = item.type === 'Accident Report' ? 'danger' : item.type === 'Near Miss' ? 'warn' : 'info';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveIncidentId(item.id);
                    if (onSelectIncident) onSelectIncident(item.id);
                  }}
                  className={`text-left p-3.5 rounded-lg border cursor-pointer ${
                    isSelected ? 'bg-brand-tint/50 border-brand' : 'bg-sunken border-line hover:bg-surface'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-code font-medium text-ink bg-surface px-2 py-0.5 rounded border border-line">
                      {item.referenceNo}
                    </span>
                    <Badge tone={tone}>{item.type}</Badge>
                  </div>
                  <div className="text-xs font-semibold text-ink mt-2 line-clamp-1">{item.title}</div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-line text-xs text-ink-muted">
                    <span>{item.minifactory}</span>
                    <span className="font-semibold text-brand-ink tabular-nums">Stage {itemCurrentStage}/5</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4" stripe={currentStageNum >= 5 ? 'ok' : 'warn'}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="info">{activeIncident.referenceNo}</Badge>
              <span className="text-ink-muted">{activeIncident.type}</span>
              <Badge tone={activeIncident.severity.includes('Cat A') ? 'danger' : 'warn'}>{activeIncident.severity}</Badge>
            </div>
            <h1 className="text-base font-semibold text-ink mt-1">{activeIncident.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-warn" />
                <span>{activeIncident.location}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-brand" />
                <span>{activeIncident.minifactory}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-ok" />
                <span>Reported by: {activeIncident.reportedBy}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-sunken p-3 rounded-lg border border-line">
            <div>
              <div className="text-xs text-ink-muted">Current status</div>
              <div className="text-sm font-semibold text-ink mt-0.5">
                {currentStageNum >= 5
                  ? 'Full closure complete'
                  : `Stage ${currentStageNum}: ${activeIncident.stages[currentStageNum - 1]?.shortName}`}
              </div>
              <div className="text-xs text-ink-muted tabular-nums mt-0.5">{progressPercent}% complete</div>
            </div>
            <div className="px-3 py-2 rounded-lg border border-line bg-surface font-semibold text-xs tabular-nums text-ink">
              {currentStageNum}/5
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
            <span>Stage 1: Logged</span>
            <span>Stage 2: Contained</span>
            <span>Stage 3: 5-Why RCA</span>
            <span>Stage 4: CAPA</span>
            <span>Stage 5: Closure</span>
          </div>
          <div className="w-full bg-sunken rounded-sm h-2 overflow-hidden">
            <div
              className="bg-brand h-2 rounded-sm"
              style={{ width: `${progressPercent === 0 ? 20 : progressPercent}%` }}
            />
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold text-ink">
          Vertical stepper journey ({activeIncident.stages.length} milestones)
        </span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={expandAll}>Expand all</Button>
          <Button size="sm" variant="ghost" onClick={collapseAll}>Collapse all</Button>
        </div>
      </div>

      <div className="relative pl-8 space-y-4 before:absolute before:left-3 before:top-4 before:bottom-4 before:w-0.5 before:bg-line">
        {activeIncident.stages.map((stage) => {
          const isCurrentActive = stage.stageNumber === currentStageNum;
          const isPassed = stage.stageNumber < currentStageNum;
          const isExpanded = Boolean(expandedStageIds[stage.id]);

          return (
            <div key={stage.id} className="relative">
              <div
                className={`absolute -left-8 top-4 w-6 h-6 rounded-md flex items-center justify-center font-semibold text-xs z-10 ${
                  isPassed
                    ? 'bg-ok text-white'
                    : isCurrentActive
                      ? 'bg-warn text-white'
                      : 'bg-surface border border-line text-ink-muted'
                }`}
              >
                {isPassed ? <Check className="w-3.5 h-3.5" /> : stage.stageNumber}
              </div>

              <Card stripe={isPassed ? 'ok' : isCurrentActive ? 'warn' : undefined}>
                <button
                  type="button"
                  onClick={() => toggleExpand(stage.id)}
                  className="w-full p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-left cursor-pointer hover:bg-sunken/50"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge tone={isPassed ? 'ok' : isCurrentActive ? 'warn' : 'neutral'}>
                        {isPassed ? 'Completed' : isCurrentActive ? 'Active stage' : 'Upcoming'}
                      </Badge>
                      <span className="text-ink-muted">SLA: {stage.slaHours}</span>
                      {stage.timestamp && (
                        <span className="inline-flex items-center gap-1 text-ink-muted">
                          <Clock className="w-3 h-3" />
                          <span>{stage.timestamp}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-ink">{stage.title}</h3>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs font-medium text-ink">{stage.responsibleRole}</div>
                      <div className="text-xs text-ink-muted">{stage.responsiblePerson}</div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-ink-muted" /> : <ChevronDown className="w-4 h-4 text-ink-muted" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 border-t border-line space-y-4 text-xs">
                    <div className="bg-sunken border border-line rounded-lg p-3 text-ink">{stage.summary}</div>

                    {stage.actionDetails && stage.actionDetails.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-semibold text-ink">Stage execution checklist</div>
                        {stage.actionDetails.map((action, aIdx) => (
                          <div key={aIdx} className="flex items-start gap-2 text-ink bg-surface p-2 rounded border border-line">
                            <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isPassed || isCurrentActive ? 'text-ok' : 'text-ink-muted'}`} />
                            <span>{action}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {stage.stageNumber === 1 && activeIncident.photoBefore && (
                      <div className="pt-2 border-t border-line space-y-1.5">
                        <div className="font-semibold text-ink">Stage 1 visual evidence (before hazard)</div>
                        <div className="border border-line rounded-lg overflow-hidden max-w-sm aspect-video bg-sunken p-1 flex items-center justify-center">
                          <img src={activeIncident.photoBefore} alt="Stage 1 Hazard Proof" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}

                    {stage.stageNumber === 4 && activeIncident.photoAfter && (
                      <div className="pt-2 border-t border-line space-y-1.5">
                        <div className="font-semibold text-ink">Stage 4 visual verification (after status)</div>
                        <div className="border border-line rounded-lg overflow-hidden max-w-sm aspect-video bg-sunken p-1 flex items-center justify-center">
                          <img src={activeIncident.photoAfter} alt="Stage 4 CAPA Verification" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}

                    {stage.deliverables && stage.deliverables.length > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-1.5">
                        <span className="text-ink-muted mr-1">Deliverables:</span>
                        {stage.deliverables.map((deliv, dIdx) => (
                          <Badge key={dIdx} tone="neutral">{deliv}</Badge>
                        ))}
                      </div>
                    )}

                    {stage.signOff && (
                      <div className="bg-ok-tint border border-ok/30 rounded-lg p-3 flex items-start gap-3">
                        <ShieldCheck className="w-4 h-4 text-ok shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="font-semibold text-ok-ink">
                            Signed off by {stage.signOff.approvedBy} · {stage.signOff.approvedAt}
                          </div>
                          <div className="text-ink-muted italic">"{stage.signOff.remarks}"</div>
                        </div>
                      </div>
                    )}

                    {isCoordinatorRole && isCurrentActive && (
                      <div className="pt-2 border-t border-line flex justify-end">
                        <Button size="sm" variant="primary" icon={Check} onClick={handleSimulateNextStage}>
                          Mark stage {stage.stageNumber} complete
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
