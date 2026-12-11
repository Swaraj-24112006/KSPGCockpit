import React from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  Calendar,
  Layers,
  CheckCircle2,
  Plus,
  Search,
  Filter,
  Truck,
  Users,
  Zap,
  ShieldCheck,
  ChevronDown,
  FileCheck,
  X,
  History,
  Flame,
  Info
} from 'lucide-react';
import { VendorDeliverySchedule, WeekDefinition } from '../../types';
import { ConsolidatedComponentRow } from './vendorScheduleModels';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { VendorScheduleKpiStrip } from './VendorScheduleKpiStrip';

interface VendorScheduleHeaderAndKpisProps {
  notification: { message: string; type: 'success' | 'info' | 'error' } | null;
  onDismissNotification: () => void;
  effectiveCanManage: boolean;
  handleDownloadPrefilledTemplate: () => void;
  handleDownloadBlankTemplate: () => void;
  handleExportConsolidatedReport: () => void;
  onOpenHistoryDrawer: () => void;
  deliveryScheduleChangeLogsCount: number;
  onOpenUploadModal: () => void;
  onOpenAddSingleModal: () => void;
  handleAutoFillAllDeficits: () => void;
  summaryMetrics: {
    totalComponents: number;
    commonPartsCount: number;
    shortagesCount: number;
    totalGrossReq: number;
    totalInwardPromised: number;
    totalDeficitQty: number;
  };
  scopeMode: 'WEEK' | 'MONTH';
  setScopeMode: (mode: 'WEEK' | 'MONTH') => void;
  activeWeek?: WeekDefinition;
  activeWeekId: string;
  setActiveWeekId: (id: string) => void;
  monthWeeks: WeekDefinition[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onToday?: () => void;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  activeTab: 'supply_risk_heatmap' | 'consolidated_matrix' | 'schedules_list';
  setActiveTab: (tab: 'supply_risk_heatmap' | 'consolidated_matrix' | 'schedules_list') => void;
  filteredRowsCount: number;
  consolidatedRows: ConsolidatedComponentRow[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectedBuyer: string;
  setSelectedBuyer: (val: string) => void;
  buyerOptions: string[];
  selectedCategory: 'ALL' | 'RM' | 'PM';
  setSelectedCategory: (val: 'ALL' | 'RM' | 'PM') => void;
  criticalityFilter: 'ALL' | 'SHORTAGES_ONLY' | 'COMMON_ONLY' | 'SCHEDULED_ONLY';
  setCriticalityFilter: (val: 'ALL' | 'SHORTAGES_ONLY' | 'COMMON_ONLY' | 'SCHEDULED_ONLY') => void;
}

export const VendorScheduleHeaderAndKpis: React.FC<VendorScheduleHeaderAndKpisProps> = ({
  notification,
  onDismissNotification,
  effectiveCanManage,
  handleDownloadPrefilledTemplate,
  handleDownloadBlankTemplate,
  handleExportConsolidatedReport,
  onOpenHistoryDrawer,
  deliveryScheduleChangeLogsCount,
  onOpenUploadModal,
  onOpenAddSingleModal,
  handleAutoFillAllDeficits,
  summaryMetrics,
  scopeMode,
  setScopeMode,
  activeWeek,
  activeWeekId,
  setActiveWeekId,
  monthWeeks,
  selectedMonth,
  onSelectMonth,
  onToday,
  vendorDeliverySchedules,
  activeTab,
  setActiveTab,
  filteredRowsCount,
  consolidatedRows,
  searchTerm,
  setSearchTerm,
  selectedBuyer,
  setSelectedBuyer,
  buyerOptions,
  selectedCategory,
  setSelectedCategory,
  criticalityFilter,
  setCriticalityFilter
}) => {
  return (
    <>
      {notification && (
        <div
          className={`p-3 rounded-lg border flex items-center justify-between text-xs font-semibold shadow-md transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-700'
              : notification.type === 'error'
              ? 'bg-rose-950/90 text-rose-200 border-rose-700'
              : 'bg-blue-950/90 text-blue-200 border-blue-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{notification.message}</span>
          </div>
          <button onClick={onDismissNotification} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!effectiveCanManage && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading delivery schedule spreadsheets, creating PO entries, and modifying vendor commitments are restricted to Supply Planners / Buyers and Administrators. All supplier schedules and requirements remain fully visible.</span>
        </div>
      )}

      <div className="bg-slate-900 text-white p-3.5 rounded-xl border border-slate-800 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-bold shadow-md">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">
                  Vendor Delivery Schedule Updation & Consolidated RM Matrix
                </h1>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                  Supply / Buyer Mode
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative inline-block group">
              <button
                type="button"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Download Template</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              <div className="absolute right-0 top-full mt-1 w-64 bg-slate-900 border border-slate-700 rounded-lg shadow-xl py-1 z-30 hidden group-hover:block divide-y divide-slate-800">
                <button
                  type="button"
                  onClick={handleDownloadPrefilledTemplate}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-white flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-emerald-400 flex items-center gap-1">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Pre-filled Template (.xlsx)
                  </span>
                  <span className="text-xs text-slate-400">
                    Pre-populated with current week/month RM requirements & shortages
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlankTemplate}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-white flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-blue-400 flex items-center gap-1">
                    <FileCheck className="w-3.5 h-3.5" />
                    Blank Standard Template (.xlsx)
                  </span>
                  <span className="text-xs text-slate-400">
                    Empty template with standard SAP columns & sample rows
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportConsolidatedReport}
                  className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 hover:text-white flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-amber-400 flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    Export Full RM Matrix (.xlsx)
                  </span>
                  <span className="text-xs text-slate-400">
                    Full weekly gross demand & scheduled inward report
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenHistoryDrawer}
              title="Open change history drawer with previous vs current values and planner signatures"
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-300 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 rounded-lg shadow-sm cursor-pointer transition-colors"
            >
              <History className="w-3.5 h-3.5 text-indigo-400" />
              <span>Change History ({deliveryScheduleChangeLogsCount})</span>
            </button>

            {effectiveCanManage && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Excel / CSV Schedule</span>
              </button>
            )}

            {effectiveCanManage && (
              <button
                type="button"
                onClick={onOpenAddSingleModal}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Manual PO Entry</span>
              </button>
            )}

            {effectiveCanManage && summaryMetrics.shortagesCount > 0 && (
              <button
                type="button"
                onClick={handleAutoFillAllDeficits}
                title="1-Click auto-fill delivery schedules for all uncovered shortages"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-300 bg-amber-950/70 hover:bg-amber-900/80 border border-amber-700/60 rounded-lg shadow-sm cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Auto-Fill {summaryMetrics.shortagesCount} Shortages</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Planning Horizon:</span>
            <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setScopeMode('WEEK')}
                className={`px-3 py-1 rounded-md font-semibold text-xs transition-colors cursor-pointer ${
                  scopeMode === 'WEEK' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Weekly Scope ({activeWeek?.weekLabel || 'Current Week'})
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('MONTH')}
                className={`px-3 py-1 rounded-md font-semibold text-xs transition-colors cursor-pointer ${
                  scopeMode === 'MONTH' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Complete Month Overview ({selectedMonth})
              </button>
            </div>

            {scopeMode === 'WEEK' && (
              <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <select
                  value={activeWeekId}
                  onChange={(e) => setActiveWeekId(e.target.value)}
                  className="bg-transparent border-none text-white text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  {monthWeeks.map((w) => (
                    <option key={w.id} value={w.id} className="bg-slate-900 text-white">
                      {w.weekLabel} ({w.startDate} to {w.endDate}, {w.daysCount}d)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1">
              <span className="text-slate-400 font-medium">Month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent font-bold text-white focus:outline-hidden cursor-pointer text-xs font-mono"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <div className="flex items-center gap-1.5 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Persona: </span>
              <strong className="text-slate-200">Supply Planner / Buyer</strong>
            </div>
          </div>
        </div>
      </div>

      <VendorScheduleKpiStrip
        summaryMetrics={summaryMetrics}
        scopeMode={scopeMode}
        activeWeek={activeWeek}
        vendorDeliverySchedules={vendorDeliverySchedules}
      />

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 border-b md:border-b-0 pb-2 md:pb-0 border-slate-200 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('supply_risk_heatmap')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'supply_risk_heatmap'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 ${activeTab === 'supply_risk_heatmap' ? 'text-white animate-pulse' : 'text-rose-600'}`} />
              <span>Supply Risk Heatmap</span>
              {vendorDeliverySchedules.some((s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO') && (
                <span className={`ml-1 px-1.5 py-0.2 rounded-full text-xs font-bold ${activeTab === 'supply_risk_heatmap' ? 'bg-white text-rose-800' : 'bg-rose-600 text-white'}`}>
                  {vendorDeliverySchedules.filter((s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO').length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('consolidated_matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'consolidated_matrix'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Consolidated RM Requirements & Matrix</span>
              <span className="ml-1 px-1.5 py-0.2 rounded text-xs bg-white/20">
                {filteredRowsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('schedules_list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'schedules_list'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>All Active PO Delivery Schedules</span>
              <span className="ml-1 px-1.5 py-0.2 rounded text-xs bg-slate-200 text-slate-800 font-mono">
                {vendorDeliverySchedules.filter((s) => s.deliveryStatus !== 'CANCELLED').length}
              </span>
            </button>
          </div>

          <div className="relative min-w-[260px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by part number, name, vendor, buyer, FG..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500 font-medium">Buyer:</span>
              <select
                value={selectedBuyer}
                onChange={(e) => setSelectedBuyer(e.target.value)}
                className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Buyers</option>
                {buyerOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
              <span className="text-slate-500 font-medium">Category:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as any)}
                className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="ALL">All RM & PM</option>
                <option value="RM">RM Only (Raw Materials)</option>
                <option value="PM">PM Only (Packaging Materials)</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500 font-medium">Filter:</span>
              <select
                value={criticalityFilter}
                onChange={(e) => setCriticalityFilter(e.target.value as any)}
                className="bg-transparent border-none text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Items ({consolidatedRows.length})</option>
                <option value="SHORTAGES_ONLY">Shortages & Deficits Only ({summaryMetrics.shortagesCount})</option>
                <option value="COMMON_ONLY">Common / Shared Items Only ({summaryMetrics.commonPartsCount})</option>
                <option value="SCHEDULED_ONLY">With Scheduled Inward Deliveries</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Showing <strong className="text-slate-800">{filteredRowsCount}</strong> of{' '}
            {consolidatedRows.length} components
          </div>
        </div>
      </div>
    </>
  );
};
