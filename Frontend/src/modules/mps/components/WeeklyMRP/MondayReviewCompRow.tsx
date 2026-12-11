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
  handleOpenDeliveryModal: (comp: ExplodedBOMComponentSummary, existingSched?: VendorDeliverySchedule) => void;
  handleDeleteSchedule: (scheduleId: string) => void;
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleOpenDiscussModal: (fg: FGWeekProductionCockpitItem, comp?: ExplodedBOMComponentSummary) => void;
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

  return (
    <React.Fragment>
      {/* Main Table Row */}
      <tr
        className={`transition-colors hover:bg-slate-50/80 ${
          isExpanded ? 'bg-blue-50/20' : ''
        } ${
          comp.stockDeficit < 0
            ? 'bg-rose-50/30'
            : comp.hasNextWeekRisk
            ? 'bg-amber-50/20'
            : ''
        }`}
      >
        {/* 1. Expand/Collapse Chevron Dropdown */}
        <td className="py-3 px-2.5 text-center align-middle">
          <button
            type="button"
            onClick={() => toggleCompExpand(comp.id)}
            className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer inline-flex items-center justify-center transition-transform"
            title={isExpanded ? 'Collapse schedule details' : 'Dropdown: Expand full delivery schedules & audit trail'}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-blue-600 font-bold" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </td>

        {/* 2. Part No & Description */}
        <td className="py-2 px-2.5 align-middle">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono font-bold text-slate-900 text-sm">
                {comp.componentCode}
              </span>
              {comp.isCommonPart && (
                <button
                  type="button"
                  onClick={() => setIsCommonPartsModalOpen(true)}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                  title={`Common Part shared in ${comp.sharedInFGsCount} FGs. Click to view allocation.`}
                >
                  <Share2 className="w-2.5 h-2.5" />
                  Shared ({comp.sharedInFGsCount})
                </button>
              )}
            </div>
            <span className="text-sm text-slate-800 font-medium line-clamp-1" title={comp.componentDescription}>
              {comp.componentDescription}
            </span>
          </div>
        </td>

        {/* 3. BOM Usage */}
        <td className="py-3 px-2.5 text-center align-middle font-mono text-xs text-slate-700">
          <span className="bg-slate-100 px-1.5 py-0.5 rounded font-medium">
            {comp.bomQty} {comp.uom}
          </span>
        </td>

        {/* 4. MB52 Stock (Total / Reserved / Avail) */}
        <td className="py-3 px-3 align-middle font-mono text-sm">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-500 text-xs" title="Total physical stock in MB52">
              {comp.totalPhysicalStock.toLocaleString()}
            </span>
            <span className="text-slate-300">/</span>
            <span
              className={`text-xs ${comp.reservedStock > 0 ? 'text-blue-700 font-semibold' : 'text-slate-400'}`}
              title="Reserved stock by frozen production plans"
            >
              {comp.reservedStock.toLocaleString()}
            </span>
            <span className="text-slate-300">/</span>
            <span
              className="px-1.5 py-0.5 rounded font-bold bg-slate-100 text-slate-900 border border-slate-200"
              title="Available unreserved physical stock"
            >
              {comp.currentStock.toLocaleString()}
            </span>
          </div>
        </td>

        {/* 5. Gross Requirement */}
        <td className="py-3 px-2.5 text-right align-middle font-mono font-bold text-slate-900 text-sm">
          {comp.totalRequiredForWeekWithBacklog.toLocaleString()}
        </td>

        {/* 6. Balance (Deficit / Surplus) */}
        <td className="py-3 px-2.5 text-center align-middle font-mono text-sm">
          <span
            className={`inline-block px-1.5 py-0.5 rounded font-bold text-xs ${
              comp.stockDeficit < 0
                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}
          >
            {comp.stockDeficit > 0 ? `+${comp.stockDeficit.toLocaleString()}` : comp.stockDeficit.toLocaleString()}
          </span>
        </td>

        {/* 7. Next Week Outlook */}
        <td className="py-3 px-2.5 text-center align-middle text-xs">
          {comp.hasNextWeekRisk ? (
            <span
              className="inline-flex items-center gap-1 font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200"
              title={`Next Week (W${comp.nextWeekNo}) Deficit: ${comp.nextWeekDeficit?.toLocaleString()} ${comp.uom}`}
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              -{comp.nextWeekDeficit?.toLocaleString()}
            </span>
          ) : comp.nextWeekGrossReq && comp.nextWeekGrossReq > 0 ? (
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              OK (+{comp.nextWeekClosingStock?.toLocaleString()})
            </span>
          ) : (
            <span className="text-slate-400 font-mono">-</span>
          )}
        </td>

        {/* 8. Primary Vendor & Buyer */}
        <td className="py-3 px-3 align-middle">
          <div className="flex flex-col gap-0.5 text-sm">
            <span className="font-semibold text-slate-900 truncate max-w-[170px]" title={primarySchedule ? primarySchedule.vendorName : comp.vendorName}>
              {primarySchedule ? primarySchedule.vendorName : comp.vendorName}
            </span>
            <span className="text-xs text-blue-700 font-medium flex items-center gap-1">
              <span>Buyer: {primarySchedule?.buyerName || comp.buyerName}</span>
            </span>
          </div>
        </td>

        {/* 9. Expected Arrival & Inward Qty */}
        <td className="py-2 px-2.5 align-middle font-mono text-xs">
          {comp.deliverySchedules.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-slate-800 font-semibold text-xs">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>{formatDateDisplay(primarySchedule.expectedDeliveryDate)}</span>
              </div>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-emerald-700 font-bold">
                  +{comp.totalScheduledInward.toLocaleString()} {comp.uom}
                </span>
                {hasMultipleSchedules && (
                  <span
                    onClick={() => toggleCompExpand(comp.id)}
                    className="text-xs font-sans font-bold bg-blue-100 text-blue-800 px-1 rounded cursor-pointer"
                    title="Multiple split batches. Click to view all."
                  >
                    {comp.deliverySchedules.length} splits
                  </span>
                )}
              </div>
            </div>
          ) : (
            <span className="text-xs text-rose-600 font-medium">No Schedule</span>
          )}
        </td>

        {/* 10. Delivery Status */}
        <td className="py-2 px-2 text-center align-middle">
          {primarySchedule ? (
            <span
              className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold whitespace-nowrap ${
                primarySchedule.deliveryStatus === 'CONFIRMED_ON_TRACK'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : primarySchedule.deliveryStatus === 'IN_TRANSIT'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : primarySchedule.deliveryStatus === 'PARTIAL_PROMISE'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {primarySchedule.deliveryStatus.replace(/_/g, ' ')}
            </span>
          ) : (
            <span className="text-xs text-slate-400 font-medium">Pending PO</span>
          )}
        </td>

        {/* 11. Buildable FGs */}
        <td className="py-3 px-2.5 text-right align-middle font-mono text-sm">
          <span
            className={`font-bold ${
              comp.projectedCoverageFgUnits < fg.totalWeekGrossTarget
                ? 'text-rose-700'
                : 'text-emerald-700'
            }`}
          >
            {comp.projectedCoverageFgUnits.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 ml-0.5">FG</span>
        </td>

        {/* 12. Actions & Dropdown Option */}
        <td className="py-3 px-3.5 text-right align-middle">
          <div className="flex items-center justify-end gap-1.5">
            {/* Direct Quick Gantt Timeline Button */}
            <button
              type="button"
              onClick={() => {
                if (!isExpanded) toggleCompExpand(comp.id);
                setComponentSubTab(comp.id, 'GANTT');
              }}
              title="Show Date-Scale Daily Production Requirement & Expected Arrival Gantt Chart"
              className={`px-2 py-1 rounded text-xs font-semibold shadow-2xs cursor-pointer inline-flex items-center gap-1 transition-colors ${
                comp.stockDeficit < 0
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : isExpanded && activeSubTab === 'GANTT'
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  : 'bg-slate-800 hover:bg-slate-900 text-white'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              <span>Gantt</span>
            </button>

            {/* Direct Quick 1-Click Action Button */}
            <button
              type="button"
              onClick={() => handleOpenDeliveryModal(comp, primarySchedule)}
              title="Edit / Reschedule delivery date & quantity"
              className="px-2 py-1 rounded text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-2xs cursor-pointer inline-flex items-center gap-1 transition-colors"
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit</span>
            </button>

            {/* Dropdown Options Selector for this Row */}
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
                      title: `Change History: ${comp.componentCode}`
                    });
                  } else if (val === 'discuss') {
                    handleOpenDiscussModal(fg, comp);
                  } else if (val === 'toggle_expand') {
                    toggleCompExpand(comp.id);
                  }
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded text-xs font-medium py-1 px-1.5 pr-5 cursor-pointer appearance-none outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="" disabled>
                  Options ▾
                </option>
                <option value="gantt">📊 Show Date-Scale Gantt</option>
                <option value="edit">✏️ Edit Delivery</option>
                <option value="add_split">➕ Add Split Batch</option>
                {primarySchedule && <option value="cancel">🗑️ Cancel Commitment</option>}
                <option value="audit">📜 View Audit Log</option>
                <option value="discuss">💬 Discuss / Action</option>
                <option value="toggle_expand">
                  {isExpanded ? '▲ Collapse Details' : '▼ Expand Delivery & Gantt'}
                </option>
              </select>
              <ChevronDown className="w-2.5 h-2.5 text-slate-500 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </td>
      </tr>

      {/* Expanded Details Sub-Row (Dropdown Accordion) */}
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
