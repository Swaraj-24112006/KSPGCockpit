import React from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sliders,
  Zap
} from 'lucide-react';
import { Badge, Button, Input } from '../../../../ui';
import {
  BOMGanttTimelineResult,
  ExplodedBOMComponentSummary,
  VendorDeliverySchedule,
  WeekDefinition
} from '../../types';
import { formatGanttDate } from '../../utils/bomGanttEngine';
import { todayISO } from '../../utils/dateContext';

interface BOMGanttSimulatorBarProps {
  component: ExplodedBOMComponentSummary;
  week: WeekDefinition;
  highlightCriticalPath: boolean;
  isCriticalPathComp: boolean;
  criticalPath: BOMGanttTimelineResult['criticalPath'];
  isFeasible: boolean;
  firstStockoutDate?: string;
  isSimulating: boolean;
  setIsSimulating: (val: boolean) => void;
  showTimelineTrack: boolean;
  setShowTimelineTrack: (val: boolean) => void;
  simulatedDate: string;
  setSimulatedDate: (val: string) => void;
  simulatedQty: number;
  setSimulatedQty: (val: number) => void;
  primarySched?: VendorDeliverySchedule;
  onUpdateSchedule?: (updatedSchedule: VendorDeliverySchedule) => void;
  onApplySimulatedSchedule: () => void;
}

export const BOMGanttSimulatorBar: React.FC<BOMGanttSimulatorBarProps> = ({
  week,
  highlightCriticalPath,
  isCriticalPathComp,
  criticalPath,
  isFeasible,
  firstStockoutDate,
  isSimulating,
  setIsSimulating,
  showTimelineTrack,
  setShowTimelineTrack,
  simulatedDate,
  setSimulatedDate,
  simulatedQty,
  setSimulatedQty,
  primarySched,
  onUpdateSchedule,
  onApplySimulatedSchedule
}) => {
  return (
    <>
      {highlightCriticalPath && isCriticalPathComp && criticalPath && (
        <div className="px-3 py-2 bg-danger-tint border-t border-line text-ink flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-danger text-white shrink-0">
              <Zap className="w-3.5 h-3.5" />
            </span>
            <div>
              <span className="font-semibold text-danger-ink block leading-tight">
                Critical path dependency impact on final FG delivery
              </span>
              <span className="text-danger-ink text-xs">
                {criticalPath.impactOnFinalDelivery}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {criticalPath.delayInFgDays > 0 ? (
              <Badge tone="danger">FG delay: +{criticalPath.delayInFgDays} day(s)</Badge>
            ) : (
              <Badge tone="warn">Tight slack: {criticalPath.slackDays}d float</Badge>
            )}

            <Button
              type="button"
              variant="danger"
              size="sm"
              icon={Sliders}
              onClick={() => setIsSimulating(true)}
            >
              Simulate expedite to clear critical path
            </Button>
          </div>
        </div>
      )}

      <div className="px-2.5 py-1.5 bg-sunken border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {isFeasible ? (
            <span className="inline-flex items-center gap-1 text-ok-ink font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-ok-ink" />
              <span>Gantt status is OK: continuous production covered.</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-danger-ink font-semibold">
              <AlertOctagon className="w-3.5 h-3.5 text-danger-ink" />
              <span>
                Stockout on {formatGanttDate(firstStockoutDate || '').label}: vendor arrival delayed.
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={isSimulating ? 'primary' : 'secondary'}
            size="sm"
            icon={Sliders}
            onClick={() => setIsSimulating(!isSimulating)}
          >
            {isSimulating ? 'Close simulator' : 'What-if expedite'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowTimelineTrack(!showTimelineTrack)}
          >
            <span>{showTimelineTrack ? 'Hide timeline track' : 'View timeline track'}</span>
            {showTimelineTrack ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </Button>
        </div>
      </div>

      {isSimulating && (
        <div className="bg-warn-tint border-t border-line p-2.5 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Sliders className="w-3.5 h-3.5 text-warn-ink shrink-0" />
            <span className="font-semibold text-warn-ink text-xs">Expedite PO date:</span>
            <Input
              type="date"
              value={simulatedDate}
              onChange={(e) => setSimulatedDate(e.target.value)}
              className="w-36 tabular-nums"
            />
            <Input
              type="number"
              value={simulatedQty}
              onChange={(e) => setSimulatedQty(Number(e.target.value))}
              step={50}
              className="w-24 tabular-nums"
              title="Promised quantity"
            />
            <span className="text-xs text-warn-ink">
              (Target date to clear critical path:{' '}
              <span className="font-semibold tabular-nums">
                {firstStockoutDate || week.startDate}
              </span>
              )
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onUpdateSchedule && primarySched && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Check}
                onClick={onApplySimulatedSchedule}
              >
                Save to ERP
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSimulatedDate(
                  primarySched ? primarySched.expectedDeliveryDate : week.startDate || todayISO()
                );
                setSimulatedQty(primarySched ? primarySched.promisedQty : 1000);
                setIsSimulating(false);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      )}
    </>
  );
};
