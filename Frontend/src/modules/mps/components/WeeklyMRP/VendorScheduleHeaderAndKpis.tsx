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
import { Badge, Banner, Button, Card, Input, Select, Tabs } from '../../../../ui';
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
  const delayedCount = vendorDeliverySchedules.filter(
    (s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO'
  ).length;
  const activeSchedulesCount = vendorDeliverySchedules.filter(
    (s) => s.deliveryStatus !== 'CANCELLED'
  ).length;

  return (
    <>
      {notification && (
        <Banner
          tone={
            notification.type === 'success'
              ? 'ok'
              : notification.type === 'error'
              ? 'danger'
              : 'info'
          }
          action={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDismissNotification}
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          }
        >
          {notification.message}
        </Banner>
      )}

      {!effectiveCanManage && (
        <Banner tone="info" title="Read-only view">
          Uploading delivery schedule spreadsheets, creating PO entries, and modifying vendor commitments are restricted to Supply Planners / Buyers and Administrators. All supplier schedules and requirements remain visible.
        </Banner>
      )}

      <Card className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-9 h-9 rounded-lg bg-brand-tint flex items-center justify-center text-brand-ink shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-ink">
                Vendor delivery schedule updation and consolidated RM matrix
              </h1>
              <Badge tone="info">Supply / buyer mode</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative inline-block group">
              <Button type="button" variant="secondary" size="sm" icon={Download}>
                <span>Download template</span>
                <ChevronDown className="w-3 h-3" />
              </Button>
              <div className="absolute right-0 top-full mt-1 w-64 bg-surface border border-line rounded-lg shadow-sm py-1 z-30 hidden group-hover:block divide-y divide-line">
                <button
                  type="button"
                  onClick={handleDownloadPrefilledTemplate}
                  className="w-full text-left px-3 py-2 text-xs text-ink hover:bg-sunken flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-ok-ink flex items-center gap-1">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Pre-filled template (.xlsx)
                  </span>
                  <span className="text-xs text-ink-muted">
                    Pre-populated with current week/month RM requirements and shortages
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlankTemplate}
                  className="w-full text-left px-3 py-2 text-xs text-ink hover:bg-sunken flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-brand-ink flex items-center gap-1">
                    <FileCheck className="w-3.5 h-3.5" />
                    Blank standard template (.xlsx)
                  </span>
                  <span className="text-xs text-ink-muted">
                    Empty template with standard SAP columns and sample rows
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportConsolidatedReport}
                  className="w-full text-left px-3 py-2 text-xs text-ink hover:bg-sunken flex flex-col gap-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-warn-ink flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    Export full RM matrix (.xlsx)
                  </span>
                  <span className="text-xs text-ink-muted">
                    Full weekly gross demand and scheduled inward report
                  </span>
                </button>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={History}
              onClick={onOpenHistoryDrawer}
              title="Open change history drawer with previous vs current values and planner signatures"
            >
              Change history ({deliveryScheduleChangeLogsCount})
            </Button>

            {effectiveCanManage && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={onOpenUploadModal}
              >
                Upload Excel / CSV schedule
              </Button>
            )}

            {effectiveCanManage && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={onOpenAddSingleModal}
              >
                Manual PO entry
              </Button>
            )}

            {effectiveCanManage && summaryMetrics.shortagesCount > 0 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Zap}
                onClick={handleAutoFillAllDeficits}
                title="1-click auto-fill delivery schedules for all uncovered shortages"
              >
                Auto-fill {summaryMetrics.shortagesCount} shortages
              </Button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-ink-muted font-medium">Planning horizon:</span>
            <div className="bg-sunken p-1 rounded-lg border border-line flex items-center gap-1">
              <Button
                type="button"
                variant={scopeMode === 'WEEK' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setScopeMode('WEEK')}
              >
                Weekly scope ({activeWeek?.weekLabel || 'Current week'})
              </Button>
              <Button
                type="button"
                variant={scopeMode === 'MONTH' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setScopeMode('MONTH')}
              >
                Complete month overview ({selectedMonth})
              </Button>
            </div>

            {scopeMode === 'WEEK' && (
              <div className="flex items-center gap-1.5 bg-sunken border border-line rounded-lg px-2.5 h-8">
                <Calendar className="w-3.5 h-3.5 text-brand shrink-0" />
                <select
                  value={activeWeekId}
                  onChange={(e) => setActiveWeekId(e.target.value)}
                  className="bg-transparent border-none text-ink text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  {monthWeeks.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.weekLabel} ({w.startDate} to {w.endDate}, {w.daysCount}d)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 bg-sunken border border-line rounded-lg px-2.5 h-8">
              <span className="text-ink-muted font-medium">Month:</span>
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer text-xs tabular-nums"
              />
              {onToday && <TodayButton onClick={onToday} />}
            </div>

            <div className="flex items-center gap-1.5 text-ink-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
              <span>Persona: </span>
              <span className="font-semibold text-ink">Supply planner / buyer</span>
            </div>
          </div>
        </div>
      </Card>

      <VendorScheduleKpiStrip
        summaryMetrics={summaryMetrics}
        scopeMode={scopeMode}
        activeWeek={activeWeek}
        vendorDeliverySchedules={vendorDeliverySchedules}
      />

      <Card className="p-3 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <Tabs
            tabs={[
              {
                id: 'supply_risk_heatmap',
                label: 'Supply risk heatmap',
                count: delayedCount > 0 ? delayedCount : undefined
              },
              {
                id: 'consolidated_matrix',
                label: 'Consolidated RM requirements and matrix',
                count: filteredRowsCount
              },
              {
                id: 'schedules_list',
                label: 'All active PO delivery schedules',
                count: activeSchedulesCount
              }
            ]}
            value={activeTab}
            onChange={(id) =>
              setActiveTab(
                id as 'supply_risk_heatmap' | 'consolidated_matrix' | 'schedules_list'
              )
            }
          />

          <div className="relative min-w-[260px]">
            <Search className="w-3.5 h-3.5 text-ink-faint absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by part number, name, vendor, buyer, FG..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-ink-faint shrink-0" />
              <span className="text-ink-muted font-medium">Buyer:</span>
              <Select
                value={selectedBuyer}
                onChange={(e) => setSelectedBuyer(e.target.value)}
                className="w-auto"
              >
                <option value="ALL">All buyers</option>
                {buyerOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted font-medium">Category:</span>
              <Select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as any)}
                className="w-auto"
              >
                <option value="ALL">All RM and PM</option>
                <option value="RM">RM only (raw materials)</option>
                <option value="PM">PM only (packaging materials)</option>
              </Select>
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-ink-faint shrink-0" />
              <span className="text-ink-muted font-medium">Filter:</span>
              <Select
                value={criticalityFilter}
                onChange={(e) => setCriticalityFilter(e.target.value as any)}
                className="w-auto"
              >
                <option value="ALL">All items ({consolidatedRows.length})</option>
                <option value="SHORTAGES_ONLY">
                  Shortages and deficits only ({summaryMetrics.shortagesCount})
                </option>
                <option value="COMMON_ONLY">
                  Common / shared items only ({summaryMetrics.commonPartsCount})
                </option>
                <option value="SCHEDULED_ONLY">With scheduled inward deliveries</option>
              </Select>
            </div>
          </div>

          <div className="text-xs text-ink-muted tabular-nums">
            Showing <span className="font-semibold text-ink">{filteredRowsCount}</span> of{' '}
            {consolidatedRows.length} components
          </div>
        </div>
      </Card>
    </>
  );
};
