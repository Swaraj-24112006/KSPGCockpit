import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  MessageSquare,
  Truck,
  Unlock,
  Zap
} from 'lucide-react';
import {
  FGWeekProductionCockpitItem,
  LineCapacityFGLoadItem,
  LineCapacitySummary,
  WeekDefinition
} from '../../types';
import { normalizeCapacityLineName } from '../../utils/lineCapacityEngine';

interface MondayReviewFGRowProps {
  fg: FGWeekProductionCockpitItem;
  isExpanded: boolean;
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  capacityFgByCode: Map<string, { line: LineCapacitySummary; fg: LineCapacityFGLoadItem }>;
  lineCapacityByName: Map<string, LineCapacitySummary>;
  onToggleFGExpand: (fgCode: string) => void;
  onOpenCapacityModal: () => void;
  onAutoFreezeSingleFG: (fg: FGWeekProductionCockpitItem) => void;
  onOpenDiscussModal: (fg: FGWeekProductionCockpitItem) => void;
  onOpenFreezeModal: (fg: FGWeekProductionCockpitItem) => void;
}

export const MondayReviewFGRow: React.FC<MondayReviewFGRowProps> = ({
  fg,
  isExpanded,
  selectedWeek,
  monthWeeks,
  capacityFgByCode,
  lineCapacityByName,
  onToggleFGExpand,
  onOpenCapacityModal,
  onAutoFreezeSingleFG,
  onOpenDiscussModal,
  onOpenFreezeModal
}) => {
  const isFrozen = fg.freezeStatus === 'FROZEN';
  const netGap = Math.max(0, fg.totalWeekGrossTarget - fg.maxBuildableFGWithDeliveries);

  // Prior Weeks Plan, Actual 101, and Backlog calculations
  const priorPlanSum = fg.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.planTarget, 0);
  const priorActualSum = fg.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.actualProd, 0);
  const priorBacklogSum = fg.priorBacklog;

  // Total Month Plan & Cumulative Completed 101 Production
  const totalMonthlyPlan = fg.monthlyTarget || fg.allWeeksDetail.reduce((sum, w) => sum + w.planTarget, 0) || 1;
  const totalCompletedActual = priorActualSum + (fg.currentWeekActualProd || 0);
  const monthlyProgressPercent = Math.min(100, Math.round((totalCompletedActual / totalMonthlyPlan) * 100));
  const progressExact = ((totalCompletedActual / totalMonthlyPlan) * 100).toFixed(1);
  const remainingMonthlyTarget = Math.max(0, totalMonthlyPlan - totalCompletedActual);

  // Future weeks and working days
  const w3 = fg.allWeeksDetail.find((w) => w.weekNo === 3);
  const w4 = fg.allWeeksDetail.find((w) => w.weekNo === 4);
  const priorWeeksList = monthWeeks.filter((w) => w.weekNo < selectedWeek.weekNo);
  const priorWorkingDays = priorWeeksList.reduce((sum, w) => sum + (w.workingDays || w.daysCount || 6), 0) || 6;

  return (
    <tr
      className={`hover:bg-slate-50 transition-colors ${
        isExpanded ? 'bg-slate-50/70 border-b border-slate-200' : ''
      } ${isFrozen ? 'bg-emerald-50/20' : ''}`}
    >
      {/* Expand Button */}
      <td className="py-3.5 px-3 text-center">
        <button
          onClick={() => onToggleFGExpand(fg.fgCode)}
          title={isExpanded ? 'Collapse BOM' : 'Explode BOM & Schedules'}
          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-800" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>
      </td>

      {/* FG Part Number (Separate Column) */}
      <td className="py-3.5 px-3.5 font-mono font-bold text-slate-900 text-sm">
        {(() => {
          const fgCap = capacityFgByCode.get(fg.fgCode);
          const lineCap = fgCap?.line || lineCapacityByName.get(normalizeCapacityLineName(fg.line));
          const lostDays = fgCap?.fg.materialLostDays || 0;
          const bottleneck = fgCap?.fg.bottleneckComponentCode;
          return (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold">{fg.fgCode}</span>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-semibold">
                {fg.line}
              </span>
              {lostDays > 0 && (
                <button
                  type="button"
                  onClick={onOpenCapacityModal}
                  title={`Material shortage cuts ${lostDays} working day(s) on ${fg.line}${bottleneck ? ` (Bottleneck: ${bottleneck})` : ''}. Click for capacity pop-up.`}
                  className="text-xs px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 font-semibold cursor-pointer hover:bg-rose-200"
                >
                  -{lostDays}d RM{bottleneck ? `: ${bottleneck}` : ''}
                </button>
              )}
              {lineCap && lineCap.criticality === 'CRITICAL' && (
                <button
                  type="button"
                  onClick={onOpenCapacityModal}
                  title={`${lineCap.line} is CRITICAL (${lineCap.requiredShiftsPerDay.toFixed(1)}/${lineCap.shiftsPerDay} shifts/day, ${lineCap.utilizationPct.toFixed(0)}%)`}
                  className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-semibold cursor-pointer hover:bg-amber-200"
                >
                  {lineCap.requiredShiftsPerDay.toFixed(1)}s/d
                </button>
              )}
              {fg.customerName && (
                <span
                  className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold truncate max-w-[100px]"
                  title={`Customer: ${fg.customerName}`}
                >
                  {fg.customerName}
                </span>
              )}
            </div>
          );
        })()}
      </td>

      {/* FG Description (Separate Column) */}
      <td className="py-3.5 px-3.5 text-slate-800 font-medium text-sm truncate max-w-[220px]" title={fg.fgDescription}>
        {fg.fgDescription}
      </td>

      {/* Monthly Production Plan Completion Progress Bar */}
      <td className="py-3.5 px-3.5 min-w-[160px] max-w-[190px]">
        <div
          className="flex flex-col gap-1.5 cursor-help"
          title={`Monthly Plan Completion Summary for ${fg.fgCode}:\n• Total Monthly Target: ${totalMonthlyPlan.toLocaleString()} units\n• Mvt 101 Completed to Date: ${totalCompletedActual.toLocaleString()} units (${progressExact}%)\n• Remaining to Build: ${remainingMonthlyTarget.toLocaleString()} units\n• Prior Weeks Actual (101): ${priorActualSum.toLocaleString()} units\n• Current Week Actual (101): ${(fg.currentWeekActualProd || 0).toLocaleString()} units\n• Breakdown: ${fg.allWeeksDetail.map((w) => `W${w.weekNo}: ${w.actualProd.toLocaleString()} / ${w.planTarget.toLocaleString()}`).join(' | ')}`}
        >
          <div className="flex items-center justify-between text-xs font-mono leading-tight">
            <span className="text-slate-700 font-bold truncate">
              {totalCompletedActual.toLocaleString()} / {totalMonthlyPlan.toLocaleString()}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded font-bold text-xs ${
                monthlyProgressPercent >= 75
                  ? 'bg-emerald-100 text-emerald-800'
                  : monthlyProgressPercent >= 30
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {monthlyProgressPercent}%
            </span>
          </div>

          {/* Progress Track & Fill */}
          <div className="w-full bg-slate-200/90 h-2.5 rounded-full overflow-hidden flex shadow-inner relative">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                monthlyProgressPercent >= 75
                  ? 'bg-emerald-500'
                  : monthlyProgressPercent >= 30
                  ? 'bg-indigo-600'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, monthlyProgressPercent))}%` }}
            />
          </div>

          {/* Velocity Takt Summary */}
          <div className="flex items-center justify-between text-xs font-mono text-slate-500 leading-none pt-0.5">
            <span title={`Current Run Rate: ${fg.currentDailyRate} units/day`}>
              Cur: <strong className="text-slate-800">{fg.currentDailyRate > 0 ? `${fg.currentDailyRate}/d` : '-'}</strong>
            </span>
            <span
              title={`Asking Run Rate: ${fg.askingDailyRate} units/day`}
              className={fg.ratePaceGap > 0 ? 'text-amber-800 font-semibold' : 'text-emerald-700 font-semibold'}
            >
              Ask: {fg.askingDailyRate}/d
            </span>
          </div>
        </div>
      </td>

      {/* Prior Plan */}
      <td className="py-3.5 px-2.5 text-right font-mono text-slate-700 text-sm">
        <span
          className="cursor-help"
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown.map((pw) => `W${pw.weekNo} Plan: ${pw.planTarget.toLocaleString()} units`).join('\n')
              : 'No prior weeks in current month'
          }
        >
          {priorPlanSum > 0 ? priorPlanSum.toLocaleString() : '-'}
        </span>
      </td>

      {/* Prior Actual (101 Production Movement) */}
      <td className="py-3.5 px-2.5 text-right font-mono text-slate-800 font-medium text-sm">
        <span
          className="cursor-help font-medium"
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown
                  .map((pw) => `W${pw.weekNo} Actual 101 Receipts: ${pw.actualProd.toLocaleString()} units`)
                  .join('\n')
              : 'No prior week 101 receipts'
          }
        >
          {priorActualSum > 0 ? priorActualSum.toLocaleString() : '-'}
        </span>
      </td>

      {/* Prior Backlog (Carry Forward) */}
      <td className="py-3.5 px-2.5 text-right text-sm">
        <span
          className={`font-mono font-bold cursor-help px-2 py-0.5 rounded ${
            priorBacklogSum > 0 ? 'text-amber-800 bg-amber-100' : 'text-slate-500'
          }`}
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown
                  .map(
                    (pw) =>
                      `W${pw.weekNo}: Plan ${pw.planTarget.toLocaleString()} - Actual ${pw.actualProd.toLocaleString()} = Backlog ${pw.backlog.toLocaleString()}`
                  )
                  .join('\n')
              : 'No prior week backlog in current month'
          }
        >
          {priorBacklogSum > 0 ? priorBacklogSum.toLocaleString() : '0'}
        </span>
      </td>

      {/* Selected Week Plan Target */}
      <td className="py-3.5 px-2.5 text-right font-mono text-slate-800 font-medium text-sm">
        {fg.currentWeekPlanTarget.toLocaleString()}
      </td>

      {/* Total Gross Target (Week Plan + Prior Backlog) */}
      <td className="py-3.5 px-2.5 text-right font-mono font-bold text-slate-900 bg-slate-100/70 text-sm">
        {fg.totalWeekGrossTarget.toLocaleString()}
      </td>

      {/* Current Rate (Actual Run Rate based on 101 receipts) */}
      <td className="py-3.5 px-2.5 text-right bg-blue-50/30 border-x border-slate-200/50">
        <div
          className="flex flex-col items-end cursor-help"
          title={`Current Run Rate for ${fg.fgCode}:\n• Produced to Date (101): ${totalCompletedActual.toLocaleString()} units\n• Operating Days Elapsed: ${priorWorkingDays} days\n• Daily Run Rate: ${fg.currentDailyRate.toLocaleString()} units/day\n• Weekly Pace: ${priorActualSum.toLocaleString()} units/wk`}
        >
          <div className="flex items-baseline gap-1">
            <span className="font-mono font-bold text-slate-900 text-sm">
              {fg.currentDailyRate > 0 ? fg.currentDailyRate.toLocaleString() : '-'}
            </span>
            <span className="text-xs text-slate-500 font-normal">/day</span>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {priorActualSum > 0 ? `${priorActualSum.toLocaleString()}/wk` : 'No output'}
          </span>
        </div>
      </td>

      {/* Asking Rate (Target Run Rate needed to achieve Gross Target) */}
      <td className="py-3.5 px-2.5 text-right bg-amber-50/30 border-r border-slate-200/50">
        <div
          className="flex flex-col items-end cursor-help"
          title={`Asking Rate for ${fg.fgCode}:\n• Week ${selectedWeek.weekNo} Gross Target: ${fg.totalWeekGrossTarget.toLocaleString()} units\n• Week Operating Days: ${selectedWeek.workingDays || selectedWeek.daysCount || 6} days\n• Weekly Asking Rate: ${fg.askingDailyRate.toLocaleString()} units/day\n• Monthly Balance Target: ${remainingMonthlyTarget.toLocaleString()} units\n• Month Asking Rate: ${fg.monthlyAskingDailyRate.toLocaleString()} units/day\n• Pace Gap: ${fg.ratePaceGap > 0 ? `Shortfall of +${fg.ratePaceGap.toLocaleString()}/day vs current pace` : 'Current pace is on track'}`}
        >
          <div className="flex items-baseline gap-1">
            <span className="font-mono font-bold text-slate-900 text-sm">
              {fg.askingDailyRate.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 font-normal">/day</span>
          </div>
          {fg.currentDailyRate === 0 ? (
            <span className="text-xs px-1.5 py-0.5 rounded font-semibold bg-rose-100 text-rose-800">
              Line Idle
            </span>
          ) : fg.ratePaceGap > 0 ? (
            <span className="text-xs px-1.5 py-0.5 rounded font-semibold bg-amber-100 text-amber-800">
              ▲ +{fg.ratePaceGap.toLocaleString()}/d
            </span>
          ) : (
            <span className="text-xs px-1.5 py-0.5 rounded font-semibold bg-emerald-100 text-emerald-800">
              ✓ On Track
            </span>
          )}
        </div>
      </td>

      {/* Net Shortage Gap */}
      <td className="py-3.5 px-2.5 text-right">
        <span
          className={`font-mono font-bold text-sm ${
            netGap > 0 ? 'text-rose-700 bg-rose-50 px-2 py-0.5 rounded' : 'text-emerald-700'
          }`}
          title={
            netGap > 0
              ? `Shortage Gap: Vendor delivery commitments leave an unfulfilled gap of ${netGap.toLocaleString()} units.`
              : 'No deficit gap: On-hand stock + scheduled inward fully fulfills weekly gross target.'
          }
        >
          {netGap > 0 ? `-${netGap.toLocaleString()}` : '0'}
        </span>
      </td>

      {/* W3 Forward Plan */}
      <td className="py-3.5 px-2.5 text-center font-mono text-slate-700 text-sm" title={`Week 3 Plan: ${w3?.planTarget.toLocaleString()} units`}>
        <div className="flex flex-col items-center">
          <span>{w3 ? w3.planTarget.toLocaleString() : '-'}</span>
          {fg.hasNextWeekRisk && (
            <span
              className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-sans font-semibold cursor-help mt-1"
              title={`Next Week (W3) Shortage Alert: ${fg.nextWeekCriticalCount} component(s) face deficits next week! Bottleneck: ${fg.nextWeekBottleneckDesc}`}
            >
              ⚠️ Deficit
            </span>
          )}
        </div>
      </td>

      {/* W4 Forward Plan */}
      <td className="py-3.5 px-2.5 text-center font-mono text-slate-700 text-sm" title={`Week 4 Plan: ${w4?.planTarget.toLocaleString()} units`}>
        <span>{w4 ? w4.planTarget.toLocaleString() : '-'}</span>
      </td>

      {/* Health Badge */}
      <td className="py-3.5 px-2.5 text-center">
        {fg.fgHealthStatus === 'CLEAR_SEAMLESS' && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-help"
            title="Stock on-hand + confirmed vendor delivery is 100% adequate. Line ready for seamless production."
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Seamless
          </span>
        )}
        {fg.fgHealthStatus === 'SCHEDULE_ON_TRACK' && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 cursor-help"
            title="Stock is short, but confirmed vendor inward arrives in time to fulfill 100% of weekly target."
          >
            <Truck className="w-3.5 h-3.5" />
            On-Track
          </span>
        )}
        {fg.fgHealthStatus === 'INADEQUATE_SCHEDULE' && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
            title={`Inadequate Delivery: Shortfall of ${netGap.toLocaleString()} units. Requires immediate Monday review escalation!`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Inadequate
          </span>
        )}
      </td>

      {/* Freeze Status */}
      <td className="py-3.5 px-2.5 text-center">
        {isFrozen ? (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold text-white cursor-help ${
              fg.frozenBy?.includes('System Auto') ? 'bg-emerald-700' : 'bg-slate-900'
            }`}
            title={`Plan Frozen by ${fg.frozenBy || 'Planner'} at ${fg.frozenAt || '08:30'}. Shared BOM components reserved.`}
          >
            <Lock className="w-3 h-3 text-emerald-300" />
            {fg.frozenBy?.includes('System Auto') ? 'Auto-Frozen' : 'FROZEN'}
          </span>
        ) : fg.criticalComponentsCount === 0 && fg.maxBuildableFGWithDeliveries >= fg.totalWeekGrossTarget ? (
          <button
            onClick={() => onAutoFreezeSingleFG(fg)}
            title="System Rule: 100% components available. 1-click auto freeze without review discussion."
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs cursor-pointer"
          >
            <Zap className="w-3 h-3" />
            Auto-Freeze
          </button>
        ) : (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200"
            title="Plan is in DRAFT review state. Click 'Freeze' to lock."
          >
            Draft
          </span>
        )}
      </td>

      {/* Actions */}
      <td className="py-3.5 px-3.5 text-right">
        <div className="flex items-center justify-end gap-2">
          {/* Discuss / Escalate Button */}
          <button
            onClick={() => onOpenDiscussModal(fg)}
            title="Record discussion minutes, category buyer actions, or plant escalation"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
            <span>Discuss</span>
          </button>

          {/* Freeze / Unfreeze Button */}
          <button
            onClick={() => onOpenFreezeModal(fg)}
            title={isFrozen ? 'Unfreeze this plan' : 'Freeze plan and reserve common parts'}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              isFrozen
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}
          >
            {isFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{isFrozen ? 'Unfreeze' : 'Freeze'}</span>
          </button>
        </div>
      </td>
    </tr>
  );
};
