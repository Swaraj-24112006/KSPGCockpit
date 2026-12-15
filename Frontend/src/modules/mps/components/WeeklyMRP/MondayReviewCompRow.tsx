import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  Edit3,
  Share2
} from 'lucide-react';
import { Badge, Button, Td, Tr } from '../../../../ui';
import {
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  WeekDefinition
} from '../../types';
import { HistoryDrawerFilter } from './HistoryDrawer';
import { ComponentSubTabType } from './mondayReviewModels';
import { formatDateDisplay } from './mondayReviewCalc';
import { MondayReviewCompExpandedSubRow } from './MondayReviewCompExpandedSubRow';

interface MondayReviewCompRowProps {
  comp: ExplodedBOMComponentSummary;
  fg: FGWeekProductionCockpitItem;
  isExpanded: boolean;
  activeSubTab: ComponentSubTabType;
  selectedWeek: WeekDefinition;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  stockList: StockReportItem[];
  openingStockDate?: string;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  toggleCompExpand: (compId: string) => void;
  setComponentSubTab: (compId: string, tab: ComponentSubTabType) => void;
  setIsCommonPartsModalOpen: (val: boolean) => void;
  handleOpenDeliveryModal: (
    comp: ExplodedBOMComponentSummary,
    existingSched?: VendorDeliverySchedule
  ) => void;
  handleDeleteSchedule: (scheduleId: string) => void;
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleOpenDiscussModal: (
    fg: FGWeekProductionCockpitItem,
    comp?: ExplodedBOMComponentSummary
  ) => void;
  handleUpdateSingleDeliverySchedule: (updated: VendorDeliverySchedule) => void;
}

export const MondayReviewCompRow: React.FC<MondayReviewCompRowProps> = ({
  comp,
  fg,
  isExpanded,
  activeSubTab,
  selectedWeek,
  vendorDeliverySchedules,
  stockList,
  openingStockDate,
  deliveryScheduleChangeLogs,
  toggleCompExpand,
  setComponentSubTab,
  setIsCommonPartsModalOpen,
  handleOpenDeliveryModal,
  handleDeleteSchedule,
  handleOpenHistoryDrawer,
  handleOpenDiscussModal,
  handleUpdateSingleDeliverySchedule
}) => {
  const primarySchedule = comp.deliverySchedules[0];
  const hasMultipleSchedules = comp.deliverySchedules.length > 1;

  const statusTone = (s: string): 'ok' | 'info' | 'warn' | 'danger' => {
    if (s === 'CONFIRMED_ON_TRACK') return 'ok';
    if (s === 'IN_TRANSIT') return 'info';
    if (s === 'PARTIAL_PROMISE') return 'warn';
    return 'danger';
  };

  const statusLabel = (s: string) => {
    const raw = s.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <React.Fragment>
      <Tr
        status={
          comp.stockDeficit < 0 ? 'danger' : comp.hasNextWeekRisk ? 'warn' : undefined
        }
        className={isExpanded ? 'bg-brand-tint/20' : ''}
      >
        <Td className="text-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => toggleCompExpand(comp.id)}
            title={
              isExpanded
                ? 'Collapse schedule details'
                : 'Dropdown: expand full delivery schedules and audit trail'
            }
            aria-label={isExpanded ? 'Collapse schedule details' : 'Expand schedule details'}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-brand" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-ink-faint" />
            )}
          </Button>
        </Td>

        <Td>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-code font-semibold text-ink text-sm">
                {comp.componentCode}
              </span>
              {comp.isCommonPart && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={Share2}
                  onClick={() => setIsCommonPartsModalOpen(true)}
                  title={`Common part shared in ${comp.sharedInFGsCount} FGs. Click to view allocation.`}
                >
                  Shared ({comp.sharedInFGsCount})
                </Button>
              )}
            </div>
            <span
              className="text-sm text-ink font-medium line-clamp-1"
              title={comp.componentDescription}
            >
              {comp.componentDescription}
            </span>
          </div>
        </Td>

        <Td className="text-center tabular-nums text-xs text-ink-muted">
          <Badge tone="neutral">
            <span className="tabular-nums">
              {comp.bomQty} {comp.uom}
            </span>
          </Badge>
        </Td>

        <Td className="tabular-nums text-sm">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-ink-muted text-xs" title="Total physical stock in MB52">
              {comp.totalPhysicalStock.toLocaleString()}
            </span>
            <span className="text-ink-faint">/</span>
            <span
              className={`text-xs ${
                comp.reservedStock > 0 ? 'text-brand-ink font-semibold' : 'text-ink-faint'
              }`}
              title="Reserved stock by frozen production plans"
            >
              {comp.reservedStock.toLocaleString()}
            </span>
            <span className="text-ink-faint">/</span>
            <Badge tone="neutral">
              <span
                className="font-semibold tabular-nums"
                title="Available unreserved physical stock"
              >
                {comp.currentStock.toLocaleString()}
              </span>
            </Badge>
          </div>
        </Td>

        <Td numeric className="font-semibold text-ink text-sm">
          {comp.totalRequiredForWeekWithBacklog.toLocaleString()}
        </Td>

        <Td className="text-center">
          <Badge tone={comp.stockDeficit < 0 ? 'danger' : 'ok'}>
            <span className="tabular-nums">
              {comp.stockDeficit > 0
                ? `+${comp.stockDeficit.toLocaleString()}`
                : comp.stockDeficit.toLocaleString()}
            </span>
          </Badge>
        </Td>

        <Td className="text-center text-xs">
          {comp.hasNextWeekRisk ? (
            <Badge tone="danger">
              <span
                className="inline-flex items-center gap-1 tabular-nums"
                title={`Next week (W${comp.nextWeekNo}) deficit: ${comp.nextWeekDeficit?.toLocaleString()} ${comp.uom}`}
              >
                <AlertTriangle className="w-2.5 h-2.5" />-{comp.nextWeekDeficit?.toLocaleString()}
              </span>
            </Badge>
          ) : comp.nextWeekGrossReq && comp.nextWeekGrossReq > 0 ? (
            <Badge tone="ok">
              <span className="tabular-nums">
                OK (+{comp.nextWeekClosingStock?.toLocaleString()})
              </span>
            </Badge>
          ) : (
            <span className="text-ink-faint">-</span>
          )}
        </Td>

        <Td>
          <div className="flex flex-col gap-0.5 text-sm">
            <span
              className="font-semibold text-ink truncate max-w-[170px]"
              title={primarySchedule ? primarySchedule.vendorName : comp.vendorName}
            >
              {primarySchedule ? primarySchedule.vendorName : comp.vendorName}
            </span>
            <span className="text-xs text-brand-ink font-medium">
              Buyer: {primarySchedule?.buyerName || comp.buyerName}
            </span>
          </div>
        </Td>

        <Td className="tabular-nums text-xs">
          {comp.deliverySchedules.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-ink font-semibold text-xs">
                <Calendar className="w-3 h-3 text-ink-faint shrink-0" />
                <span>{formatDateDisplay(primarySchedule.expectedDeliveryDate)}</span>
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-ok-ink font-semibold">
                  +{comp.totalScheduledInward.toLocaleString()} {comp.uom}
                </span>
                {hasMultipleSchedules && (
                  <button
                    type="button"
                    onClick={() => toggleCompExpand(comp.id)}
                    className="text-xs font-semibold bg-brand-tint text-brand-ink px-1.5 py-0.5 rounded cursor-pointer"
                    title="Multiple split batches. Click to view all."
                  >
                    {comp.deliverySchedules.length} splits
                  </button>
                )}
              </div>
            </div>
          ) : (
            <span className="text-xs text-danger-ink font-medium">No schedule</span>
          )}
        </Td>

        <Td className="text-center">
          {primarySchedule ? (
            <Badge tone={statusTone(primarySchedule.deliveryStatus)}>
              {statusLabel(primarySchedule.deliveryStatus)}
            </Badge>
          ) : (
            <span className="text-xs text-ink-faint font-medium">Pending PO</span>
          )}
        </Td>

        <Td numeric className="text-sm">
          <span
            className={`font-semibold tabular-nums ${
              comp.projectedCoverageFgUnits < fg.totalWeekGrossTarget
                ? 'text-danger-ink'
                : 'text-ok-ink'
            }`}
          >
            {comp.projectedCoverageFgUnits.toLocaleString()}
          </span>
          <span className="text-xs text-ink-faint ml-0.5">FG</span>
        </Td>

        <Td className="text-right">
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant={
                comp.stockDeficit < 0
                  ? 'danger'
                  : isExpanded && activeSubTab === 'GANTT'
                  ? 'primary'
                  : 'secondary'
              }
              size="sm"
              icon={BarChart3}
              onClick={() => {
                if (!isExpanded) toggleCompExpand(comp.id);
                setComponentSubTab(comp.id, 'GANTT');
              }}
              title="Show date-scale daily production requirement and expected arrival Gantt chart"
            >
              Gantt
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Edit3}
              onClick={() => handleOpenDeliveryModal(comp, primarySchedule)}
              title="Edit / reschedule delivery date and quantity"
            >
              Edit
            </Button>

            <div className="relative inline-block">
              <select
                aria-label={`Options for ${comp.componentCode}`}
                value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'gantt') {
                    if (!isExpanded) toggleCompExpand(comp.id);
                    setComponentSubTab(comp.id, 'GANTT');
                  } else if (val === 'edit') {
                    handleOpenDeliveryModal(comp, primarySchedule);
                  } else if (val === 'add_split') {
                    handleOpenDeliveryModal(comp);
                  } else if (val === 'cancel') {
                    if (primarySchedule) {
                      handleDeleteSchedule(primarySchedule.id);
                    } else {
                      alert('No active delivery commitment to cancel.');
                    }
                  } else if (val === 'audit') {
                    handleOpenHistoryDrawer({
                      componentCode: comp.componentCode,
                      componentDescription: comp.componentDescription,
                      vendorName: comp.vendorName,
                      title: `Change history: ${comp.componentCode}`
                    });
                  } else if (val === 'discuss') {
                    handleOpenDiscussModal(fg, comp);
                  } else if (val === 'toggle_expand') {
                    toggleCompExpand(comp.id);
                  }
                }}
                className="bg-surface hover:bg-sunken text-ink border border-line rounded-lg text-xs font-medium h-7 px-2 pr-6 cursor-pointer appearance-none focus:outline-none focus:ring-1 focus:ring-brand"
              >
                <option value="" disabled>
                  Options
                </option>
                <option value="gantt">Show date-scale Gantt</option>
                <option value="edit">Edit delivery</option>
                <option value="add_split">Add split batch</option>
                {primarySchedule && <option value="cancel">Cancel commitment</option>}
                <option value="audit">View audit log</option>
                <option value="discuss">Discuss / action</option>
                <option value="toggle_expand">
                  {isExpanded ? 'Collapse details' : 'Expand delivery and Gantt'}
                </option>
              </select>
              <ChevronDown className="w-3 h-3 text-ink-faint absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </Td>
      </Tr>

      {isExpanded && (
        <MondayReviewCompExpandedSubRow
          comp={comp}
          fg={fg}
          activeSubTab={activeSubTab}
          setComponentSubTab={setComponentSubTab}
          selectedWeek={selectedWeek}
          vendorDeliverySchedules={vendorDeliverySchedules}
          stockList={stockList}
          openingStockDate={openingStockDate}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          handleUpdateSingleDeliverySchedule={handleUpdateSingleDeliverySchedule}
          handleOpenDeliveryModal={handleOpenDeliveryModal}
          handleOpenDiscussModal={handleOpenDiscussModal}
          handleOpenHistoryDrawer={handleOpenHistoryDrawer}
          handleDeleteSchedule={handleDeleteSchedule}
        />
      )}
    </React.Fragment>
  );
};
