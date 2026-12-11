import React from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  EyeOff,
  Factory,
  Filter,
  Flame,
  Gauge,
  History,
  Info,
  Maximize2,
  PanelLeftClose,
  Radio,
  Search,
  Share2,
  Zap
} from 'lucide-react';
import { UserRole, VendorDeliverySchedule, WeekDefinition } from '../../types';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { findWeekForDate, todayISO } from '../../utils/dateContext';
import { HistoryDrawerFilter } from './HistoryDrawer';
import {
  CriticalityFilterType,
  HorizonFilterType,
  RoleTaskItem
} from './mondayReviewModels';
import { MondayReviewRoleRadar } from './MondayReviewRoleRadar';

interface MondayReviewHeaderBarProps {
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onToday?: () => void;
  monthWeeks: WeekDefinition[];
  selectedWeek: WeekDefinition;
  setSelectedWeekId: (id: string) => void;
  horizonFilter: HorizonFilterType;
  setHorizonFilter: (val: HorizonFilterType) => void;
  nextWeekCriticalFGsCount: number;
  selectedMiniFactory: string;
  setSelectedMiniFactory: (mf: string) => void;
  miniFactories: string[];
  criticalityFilter: CriticalityFilterType;
  setCriticalityFilter: (val: CriticalityFilterType) => void;
  cockpitTotalCount: number;
  criticalFGsCount: number;
  inadequateDeliveryCount: number;
  frozenFGsCount: number;
  activeEscalationsCount: number;
  currentRole: UserRole;
  currentRoleLabel: string;
  onSelectRole?: (role: UserRole) => void;
  isNotificationExpanded: boolean;
  setIsNotificationExpanded: (val: boolean) => void;
  roleTasks: RoleTaskItem[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  hideOkMaterials: boolean;
  setHideOkMaterials: (val: boolean) => void;
  okFGsCount: number;
  handleAutoFreezeAllOkPlans: () => void;
  isHeatmapExpanded: boolean;
  setIsHeatmapExpanded: (val: boolean) => void;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  setIsCapacityModalOpen: (val: boolean) => void;
  capacityAlertCount: number;
  overThreeShiftsCount: number;
  materialDelayedLinesCount: number;
  filteredCapacityLinesCount: number;
  setIsCommonPartsModalOpen: (val: boolean) => void;
  commonPartsCount: number;
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  deliveryScheduleChangeLogsCount: number;
  handleExportCSV: () => void;
  handleExpandAll: (expand: boolean) => void;
  filteredCockpitItemsCount: number;
}

export const MondayReviewHeaderBar: React.FC<MondayReviewHeaderBarProps> = ({
  isSidebarCollapsed = true,
  onToggleSidebar,
  selectedMonth,
  onSelectMonth,
  onToday,
  monthWeeks,
  selectedWeek,
  setSelectedWeekId,
  horizonFilter,
  setHorizonFilter,
  nextWeekCriticalFGsCount,
  selectedMiniFactory,
  setSelectedMiniFactory,
  miniFactories,
  criticalityFilter,
  setCriticalityFilter,
  cockpitTotalCount,
  criticalFGsCount,
  inadequateDeliveryCount,
  frozenFGsCount,
  activeEscalationsCount,
  currentRole,
  currentRoleLabel,
  onSelectRole,
  isNotificationExpanded,
  setIsNotificationExpanded,
  roleTasks,
  searchTerm,
  setSearchTerm,
  hideOkMaterials,
  setHideOkMaterials,
  okFGsCount,
  handleAutoFreezeAllOkPlans,
  isHeatmapExpanded,
  setIsHeatmapExpanded,
  vendorDeliverySchedules,
  setIsCapacityModalOpen,
  capacityAlertCount,
  overThreeShiftsCount,
  materialDelayedLinesCount,
  filteredCapacityLinesCount,
  setIsCommonPartsModalOpen,
  commonPartsCount,
  handleOpenHistoryDrawer,
  deliveryScheduleChangeLogsCount,
  handleExportCSV,
  handleExpandAll,
  filteredCockpitItemsCount
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3.5 shadow-xs">
      {/* ROW 1: Navigation, Horizon, Factory, Status, and Role */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Toggle Left Navigation Panel for Full-Screen */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              title={isSidebarCollapsed ? 'Expand Navigation Sidebar' : 'Hide Navigation Sidebar (Max Full Screen)'}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold border transition-all cursor-pointer ${
                isSidebarCollapsed
                  ? 'bg-slate-900 text-white border-slate-900 shadow-2xs hover:bg-slate-800'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {isSidebarCollapsed ? (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span>Full Screen</span>
                </>
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4" />
                  <span>Hide Panel</span>
                </>
              )}
            </button>
          )}

          {/* Month Dropdown */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span className="font-medium text-xs text-slate-500">Month:</span>
            <MonthSelect
              value={selectedMonth}
              onChange={onSelectMonth}
              className="bg-transparent font-bold text-slate-900 focus:outline-hidden cursor-pointer text-sm"
            />
            {onToday && <TodayButton onClick={onToday} />}
          </div>

          {/* Week Selector Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-sm">
            {monthWeeks.map((w) => {
              const isSelected = w.id === selectedWeek.id;
              const isCur = !!findWeekForDate([w], todayISO());
              return (
                <button
                  key={w.id}
                  onClick={() => setSelectedWeekId(w.id)}
                  className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {w.weekLabel}
                  {isCur && (
                    <span className="ml-1 text-xs opacity-90 font-normal">(Current)</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Review Horizon Selector */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700">
            <Radio className="w-4 h-4 text-slate-500" />
            <span className="font-medium text-xs text-slate-500">Horizon:</span>
            <select
              value={horizonFilter}
              onChange={(e) => setHorizonFilter(e.target.value as any)}
              className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer text-sm"
            >
              <option value="CURRENT_WEEK">Current Week (W{selectedWeek.weekNo} Focus)</option>
              <option value="NEXT_WEEK_AT_RISK">
                ⚡ Next Week Radar ({nextWeekCriticalFGsCount} Deficits)
              </option>
              <option value="ALL_WEEKS">Full Month (W1-W4)</option>
            </select>
          </div>

          {/* Mini-Factory Filter */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700">
            <Factory className="w-4 h-4 text-slate-500" />
            <span className="font-medium text-xs text-slate-500">Factory:</span>
            <select
              value={selectedMiniFactory}
              onChange={(e) => setSelectedMiniFactory(e.target.value)}
              className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer text-sm"
            >
              {miniFactories.map((mf) => (
                <option key={mf} value={mf}>
                  {mf === 'ALL' ? 'All Divisions' : mf.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          {/* Criticality / Status Filter */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="font-medium text-xs text-slate-500">Filter:</span>
            <select
              value={criticalityFilter}
              onChange={(e) => setCriticalityFilter(e.target.value as any)}
              className="bg-transparent font-semibold text-slate-900 focus:outline-hidden cursor-pointer text-sm"
            >
              <option value="ALL">All Lines ({cockpitTotalCount})</option>
              <option value="CRITICAL_ONLY">Current Week Deficits ({criticalFGsCount})</option>
              <option value="NEXT_WEEK_RISK">⚠️ Next Week Deficits ({nextWeekCriticalFGsCount})</option>
              <option value="INADEQUATE_ONLY">Inadequate Inward ({inadequateDeliveryCount})</option>
              <option value="READY_ONLY">Clear & Seamless</option>
              <option value="FROZEN_ONLY">Frozen Plans ({frozenFGsCount})</option>
              <option value="ESCALATIONS_ONLY">Escalations ({activeEscalationsCount})</option>
            </select>
          </div>
        </div>
      </div>

      {/* ROW 2: RBAC Role & Notification Radar Banner */}
      <div className="space-y-2.5 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          {/* RBAC Role Indicator Pill (Read-only) */}
          <div>
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border bg-slate-50 text-slate-800 border-slate-200 shadow-2xs"
              title={`Assigned Operating Role: ${currentRoleLabel}`}
            >
              <Info className="w-4 h-4 text-blue-600" />
              <span className="font-medium text-xs text-slate-500">Role:</span>
              <span className="font-bold text-slate-900">{currentRoleLabel}</span>
            </div>
          </div>

          {/* Notification Toggle & Attention Summary Chip */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsNotificationExpanded(!isNotificationExpanded)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold border transition-all cursor-pointer ${
                isNotificationExpanded
                  ? 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs hover:bg-amber-100'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Toggle Role Notification Radar"
            >
              <Bell className={`w-4 h-4 ${isNotificationExpanded ? 'text-amber-600 fill-amber-500' : 'text-slate-500'}`} />
              <span>
                Immediate Attention ({roleTasks.length} Tasks)
              </span>
              {isNotificationExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {/* Prominent Notification Section (Role Attention Radar) */}
        {isNotificationExpanded && (
          <MondayReviewRoleRadar
            currentRole={currentRole}
            currentRoleLabel={currentRoleLabel}
            weekNo={selectedWeek.weekNo}
            roleTasks={roleTasks}
            onSelectRole={onSelectRole}
            onClose={() => setIsNotificationExpanded(false)}
          />
        )}
      </div>

      {/* ROW 2: Action Tools, Search, Toggles, Audit Log, Export, Expand/Collapse */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter FG / Part / Buyer / Vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-7 py-1.5 text-sm border border-slate-200 rounded-lg w-56 focus:w-72 transition-all focus:outline-hidden focus:border-slate-400 bg-slate-50 focus:bg-white text-slate-900 placeholder-slate-400"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ×
              </button>
            )}
          </div>

          {/* 1-Click Critical Materials Toggle */}
          <button
            onClick={() => setHideOkMaterials(!hideOkMaterials)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              hideOkMaterials
                ? 'bg-rose-50 border border-rose-300 text-rose-800 shadow-2xs'
                : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {hideOkMaterials ? (
              <>
                <Zap className="w-4 h-4 text-rose-600" />
                <span>Showing Shortages Only</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 text-slate-500" />
                <span>Hide OK Parts</span>
              </>
            )}
          </button>

          {/* SYSTEM GENERATED FREEZE FOR OK FG (No discussion needed) */}
          {okFGsCount > 0 && (
            <button
              onClick={handleAutoFreezeAllOkPlans}
              title="System Auto-Freeze: Automatically lock all Finished Goods with 100% component availability."
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Zap className="w-4 h-4 text-emerald-200" />
              <span>Auto-Freeze OK Plans ({okFGsCount})</span>
            </button>
          )}

          {/* Supply Risk Heatmap Button */}
          <button
            onClick={() => setIsHeatmapExpanded(!isHeatmapExpanded)}
            title="Toggle Supply Risk Heatmap highlighting vendors with overdue delivery schedules"
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-all cursor-pointer shadow-2xs ${
              isHeatmapExpanded
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-rose-50 border border-rose-300 text-rose-800 hover:bg-rose-100'
            }`}
          >
            <Flame className={`w-4 h-4 ${isHeatmapExpanded ? 'text-white animate-pulse' : 'text-rose-600'}`} />
            <span>Supply Risk Heatmap</span>
            {vendorDeliverySchedules.some((s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO') && (
              <span
                className={`px-2 py-0.5 rounded-full font-mono text-xs font-extrabold ${
                  isHeatmapExpanded ? 'bg-white text-rose-800' : 'bg-rose-600 text-white'
                }`}
              >
                {
                  vendorDeliverySchedules.filter(
                    (s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO'
                  ).length
                }{' '}
                Overdue
              </span>
            )}
          </button>

          {/* Line Capacity & Material Delay Pop-Up Button */}
          <button
            onClick={() => setIsCapacityModalOpen(true)}
            title="Inspect Line Capacity utilization, >3 shift overloads, and late-material lost working days"
            className={`flex items-center gap-2 px-3 py-1.5 border rounded-lg text-sm font-semibold transition-colors cursor-pointer shadow-2xs ${
              capacityAlertCount > 0
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Gauge className={`w-4 h-4 ${capacityAlertCount > 0 ? 'text-amber-600' : 'text-slate-600'}`} />
            <span>Line Capacity</span>
            {(overThreeShiftsCount > 0 || materialDelayedLinesCount > 0) ? (
              <span className="px-1.5 py-0.5 rounded-full font-mono text-xs font-extrabold bg-rose-600 text-white">
                {capacityAlertCount} Alert{capacityAlertCount !== 1 ? 's' : ''}
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-full font-mono text-xs font-bold bg-slate-200 text-slate-700">
                {filteredCapacityLinesCount}
              </span>
            )}
          </button>

          {/* Common Parts Inspector Button */}
          <button
            onClick={() => setIsCommonPartsModalOpen(true)}
            title="Inspect stock reserved for common parts across multiple frozen FGs"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-slate-600" />
            <span>Common Parts Matrix ({commonPartsCount})</span>
          </button>

          {/* Audit Trail Log Button */}
          <button
            onClick={() => handleOpenHistoryDrawer({ title: 'System-wide Delivery Schedule & Plan Audit Log' })}
            title="View all critical schedule changes, date shifts, and author modification logs"
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-800 hover:bg-indigo-100 rounded-lg text-sm font-semibold transition-colors cursor-pointer shadow-2xs"
          >
            <History className="w-4 h-4 text-indigo-600" />
            <span>Change History ({deliveryScheduleChangeLogsCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            title="Download Monday review cockpit table as CSV"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export CSV</span>
          </button>

          {/* Expand / Collapse All Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-sm">
            <button
              onClick={() => handleExpandAll(true)}
              title="Explode all FG BOMs"
              className="px-2.5 py-1 text-slate-700 hover:text-slate-900 rounded font-medium text-xs cursor-pointer"
            >
              Expand All
            </button>
            <button
              onClick={() => handleExpandAll(false)}
              title="Collapse all BOMs"
              className="px-2.5 py-1 text-slate-700 hover:text-slate-900 rounded font-medium text-xs cursor-pointer"
            >
              Collapse
            </button>
          </div>
        </div>
      </div>

      {/* Next Week Early Warning Radar Banner (Shown only when horizon is active) */}
      {(horizonFilter === 'NEXT_WEEK_AT_RISK' || criticalityFilter === 'NEXT_WEEK_RISK') && (
        <div className="mt-2 bg-amber-50/90 border border-amber-300 rounded-lg p-2.5 flex items-center justify-between text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-amber-200/70 rounded-full text-amber-800">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div>
              <span className="font-bold">Next Week (Week {selectedWeek.weekNo + 1}) Early Warning Radar:</span>{' '}
              <span>
                Showing {filteredCockpitItemsCount} Finished Goods with impending raw material deficits in Week {selectedWeek.weekNo + 1}. Reviewing next week in advance prevents assembly line starvation before it occurs!
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              setHorizonFilter('CURRENT_WEEK');
              setCriticalityFilter('ALL');
            }}
            className="px-2.5 py-1 bg-white border border-amber-300 text-amber-800 rounded font-medium hover:bg-amber-100 whitespace-nowrap cursor-pointer"
          >
            Reset to Current Week
          </button>
        </div>
      )}
    </div>
  );
};
