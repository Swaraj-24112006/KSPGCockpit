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
import { Badge, Banner, Button, Card, Input } from '../../../../ui';
import { UserRole, VendorDeliverySchedule, WeekDefinition } from '../../types';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { formatMiniFactoryLabel } from '../../utils/lineCapacityEngine';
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
  const overdueCount = vendorDeliverySchedules.filter(
    (s) =>
      s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO'
  ).length;

  return (
    <Card className="p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {onToggleSidebar && (
            <Button
              type="button"
              variant={isSidebarCollapsed ? 'primary' : 'secondary'}
              size="sm"
              icon={isSidebarCollapsed ? Maximize2 : PanelLeftClose}
              onClick={onToggleSidebar}
              title={
                isSidebarCollapsed
                  ? 'Expand navigation sidebar'
                  : 'Hide navigation sidebar (max full screen)'
              }
            >
              {isSidebarCollapsed ? 'Full screen' : 'Hide panel'}
            </Button>
          )}

          <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-3 h-9 text-sm text-ink">
            <Calendar className="w-4 h-4 text-ink-faint shrink-0" />
            <span className="font-medium text-xs text-ink-muted">Month:</span>
            <MonthSelect
              value={selectedMonth}
              onChange={onSelectMonth}
              className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer text-sm"
            />
            {onToday && <TodayButton onClick={onToday} />}
          </div>

          <div className="flex items-center bg-sunken p-1 rounded-lg border border-line text-sm gap-1">
            {monthWeeks.map((w) => {
              const isSelected = w.id === selectedWeek.id;
              const isCur = !!findWeekForDate([w], todayISO());
              return (
                <Button
                  key={w.id}
                  type="button"
                  variant={isSelected ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setSelectedWeekId(w.id)}
                >
                  <span>{w.weekLabel}</span>
                  {isCur && <span className="ml-1 text-xs opacity-85 font-normal">(Current)</span>}
                </Button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-3 h-9 text-sm text-ink">
            <Radio className="w-4 h-4 text-ink-faint shrink-0" />
            <span className="font-medium text-xs text-ink-muted">Horizon:</span>
            <select
              value={horizonFilter}
              onChange={(e) => setHorizonFilter(e.target.value as any)}
              className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer text-xs"
            >
              <option value="CURRENT_WEEK">Current week (W{selectedWeek.weekNo} focus)</option>
              <option value="NEXT_WEEK_AT_RISK">
                Next week radar ({nextWeekCriticalFGsCount} deficits)
              </option>
              <option value="ALL_WEEKS">Full month (W1–W4)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-3 h-9 text-sm text-ink">
            <Factory className="w-4 h-4 text-ink-faint shrink-0" />
            <span className="font-medium text-xs text-ink-muted">Factory:</span>
            <select
              value={selectedMiniFactory}
              onChange={(e) => setSelectedMiniFactory(e.target.value)}
              className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer text-xs"
            >
              {miniFactories.map((mf) => (
                <option key={mf} value={mf}>
                  {mf === 'ALL' ? 'All mini-factories' : formatMiniFactoryLabel(mf)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-sunken border border-line rounded-lg px-3 h-9 text-sm text-ink">
            <Filter className="w-4 h-4 text-ink-faint shrink-0" />
            <span className="font-medium text-xs text-ink-muted">Filter:</span>
            <select
              value={criticalityFilter}
              onChange={(e) => setCriticalityFilter(e.target.value as any)}
              className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer text-xs"
            >
              <option value="ALL">All lines ({cockpitTotalCount})</option>
              <option value="CRITICAL_ONLY">Current week deficits ({criticalFGsCount})</option>
              <option value="NEXT_WEEK_RISK">Next week deficits ({nextWeekCriticalFGsCount})</option>
              <option value="INADEQUATE_ONLY">Inadequate inward ({inadequateDeliveryCount})</option>
              <option value="READY_ONLY">Clear and seamless</option>
              <option value="FROZEN_ONLY">Frozen plans ({frozenFGsCount})</option>
              <option value="ESCALATIONS_ONLY">Escalations ({activeEscalationsCount})</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 border-t border-line pt-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border bg-sunken text-ink border-line"
            title={`Assigned operating role: ${currentRoleLabel}`}
          >
            <Info className="w-4 h-4 text-brand shrink-0" />
            <span className="font-medium text-ink-muted">Role:</span>
            <span className="font-semibold text-ink">{currentRoleLabel}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant={isNotificationExpanded ? 'primary' : 'secondary'}
              size="sm"
              icon={Bell}
              onClick={() => setIsNotificationExpanded(!isNotificationExpanded)}
              title="Toggle role notification radar"
            >
              <span>Immediate attention ({roleTasks.length} tasks)</span>
              {isNotificationExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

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

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Filter FG / Part / Buyer / Vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-7 w-64"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink text-sm cursor-pointer"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <Button
            type="button"
            variant={hideOkMaterials ? 'danger' : 'secondary'}
            size="sm"
            icon={hideOkMaterials ? Zap : EyeOff}
            onClick={() => setHideOkMaterials(!hideOkMaterials)}
          >
            {hideOkMaterials ? 'Showing shortages only' : 'Hide OK parts'}
          </Button>

          {okFGsCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Zap}
              onClick={handleAutoFreezeAllOkPlans}
              title="System auto-freeze: automatically lock all finished goods with 100% component availability."
            >
              Auto-freeze OK plans ({okFGsCount})
            </Button>
          )}

          <Button
            type="button"
            variant={isHeatmapExpanded ? 'danger' : 'secondary'}
            size="sm"
            icon={Flame}
            onClick={() => setIsHeatmapExpanded(!isHeatmapExpanded)}
            title="Toggle supply risk heatmap highlighting vendors with overdue delivery schedules"
          >
            <span>Supply risk heatmap</span>
            {overdueCount > 0 && (
              <Badge tone={isHeatmapExpanded ? 'neutral' : 'danger'}>
                <span className="tabular-nums">{overdueCount} overdue</span>
              </Badge>
            )}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Gauge}
            onClick={() => setIsCapacityModalOpen(true)}
            title="Inspect line capacity utilization, >3 shift overloads, and late-material lost working days"
          >
            <span>Line capacity</span>
            {overThreeShiftsCount > 0 || materialDelayedLinesCount > 0 ? (
              <Badge tone="danger">
                <span className="tabular-nums">
                  {capacityAlertCount} alert{capacityAlertCount !== 1 ? 's' : ''}
                </span>
              </Badge>
            ) : (
              <Badge tone="neutral">
                <span className="tabular-nums">{filteredCapacityLinesCount}</span>
              </Badge>
            )}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Share2}
            onClick={() => setIsCommonPartsModalOpen(true)}
            title="Inspect stock reserved for common parts across multiple frozen FGs"
          >
            Common parts matrix ({commonPartsCount})
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={History}
            onClick={() =>
              handleOpenHistoryDrawer({
                title: 'System-wide delivery schedule and plan audit log'
              })
            }
            title="View all critical schedule changes, date shifts, and author modification logs"
          >
            Change history ({deliveryScheduleChangeLogsCount})
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={handleExportCSV}
            title="Download Monday review cockpit table as CSV"
          >
            Export CSV
          </Button>

          <div className="flex items-center bg-sunken p-0.5 rounded-lg border border-line text-sm gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleExpandAll(true)}
              title="Explode all FG BOMs"
            >
              Expand all
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleExpandAll(false)}
              title="Collapse all BOMs"
            >
              Collapse
            </Button>
          </div>
        </div>
      </div>

      {(horizonFilter === 'NEXT_WEEK_AT_RISK' || criticalityFilter === 'NEXT_WEEK_RISK') && (
        <Banner
          tone="warn"
          title={`Next week (Week ${selectedWeek.weekNo + 1}) early warning radar`}
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setHorizonFilter('CURRENT_WEEK');
                setCriticalityFilter('ALL');
              }}
            >
              Reset to current week
            </Button>
          }
        >
          Showing {filteredCockpitItemsCount} finished goods with impending raw material deficits in Week{' '}
          {selectedWeek.weekNo + 1}. Reviewing next week in advance helps prevent assembly line starvation.
        </Banner>
      )}
    </Card>
  );
};
