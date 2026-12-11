import React from 'react';
import {
  CheckCircle2,
  AlertOctagon,
  Sliders,
  Sparkles,
  Check,
  Zap
} from 'lucide-react';
import {
  ExplodedBOMComponentSummary,
  WeekDefinition,
  VendorDeliverySchedule,
  BOMGanttTimelineResult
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
  component,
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
        <div className="px-3 py-2 bg-rose-50/90 border-t border-rose-200 text-rose-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-rose-600 text-white shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current" />
            </span>
            <div>
              <span className="font-bold text-rose-900 block leading-tight">
                Critical Path Dependency Impact on Final FG Delivery:
              </span>
              <span className="text-rose-800 text-xs">
                {criticalPath.impactOnFinalDelivery}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {criticalPath.delayInFgDays > 0 ? (
              <span className="px-2 py-0.5 rounded bg-rose-200 text-rose-900 font-bold border border-rose-300">
                🚨 FG Delay: +{criticalPath.delayInFgDays} Day(s)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold border border-amber-300">
                ⚠️ Tight Slack: {criticalPath.slackDays}d Float
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsSimulating(true)}
              className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs"
            >
              <Sliders className="w-2.5 h-2.5" />
              <span>Simulate Expedite to Clear Critical Path</span>
            </button>
          </div>
        </div>
      )}

      <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {isFeasible ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Gantt status is Green: Continuous production guaranteed.</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
              <AlertOctagon className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
              <span>Red stockout on {formatGanttDate(firstStockoutDate || '').label}: Vendor arrival delayed.</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSimulating(!isSimulating)}
            className={`px-2 py-0.5 rounded text-xs font-semibold border cursor-pointer inline-flex items-center gap-1 transition-all ${
              isSimulating
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-2.5 h-2.5" />
            <span>{isSimulating ? 'Close Simulator' : 'What-If Expedite'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTimelineTrack(!showTimelineTrack)}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer inline-flex items-center gap-0.5"
          >
            <span>{showTimelineTrack ? 'Hide Timeline Track ▲' : 'Click to View Timeline Track ▼'}</span>
          </button>
        </div>
      </div>

      {isSimulating && (
        <div className="bg-amber-50/90 border-t border-amber-200 p-2 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="font-semibold text-amber-900 text-xs">Expedite PO Date:</span>
            <input
              type="date"
              value={simulatedDate}
              onChange={(e) => setSimulatedDate(e.target.value)}
              className="bg-white border border-amber-300 rounded px-1.5 py-0.5 font-mono text-xs font-bold text-slate-900"
            />
            <input
              type="number"
              value={simulatedQty}
              onChange={(e) => setSimulatedQty(Number(e.target.value))}
              step={50}
              className="bg-white border border-amber-300 rounded px-1.5 py-0.5 font-mono text-xs font-bold text-slate-900 w-20"
              title="Promised quantity"
            />
            <span className="text-xs text-amber-800">
              (Target date to eliminate critical path: <strong>{firstStockoutDate || week.startDate}</strong>)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onUpdateSchedule && primarySched && (
              <button
                type="button"
                onClick={onApplySimulatedSchedule}
                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs cursor-pointer inline-flex items-center gap-1 shadow-2xs"
              >
                <Check className="w-3 h-3" />
                <span>Save to ERP</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSimulatedDate(primarySched ? primarySched.expectedDeliveryDate : (week.startDate || todayISO()));
                setSimulatedQty(primarySched ? primarySched.promisedQty : 1000);
                setIsSimulating(false);
              }}
              className="px-2 py-0.5 bg-white text-amber-900 border border-amber-300 rounded text-xs cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </>
  );
};
