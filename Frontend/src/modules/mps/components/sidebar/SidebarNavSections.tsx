import React from 'react';
import {
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Layers,
  Users,
  Calendar,
  FileSpreadsheet,
  FileText,
  Boxes,
  Factory,
  Building2,
  TrendingUp,
  SlidersHorizontal,
  Truck,
  History,
  BarChart3,
  AlertCircle,
  Gauge,
  Activity,
  ShieldAlert
} from 'lucide-react';
import { Badge } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export type SubViewTab =
  | 'supply_chain_one_pager'
  | 'monday_review_cockpit'
  | 'management_loss_report'
  | 'performance_dashboard'
  | 'update_delivery_schedule'
  | 'operational_line_capacity'
  | 'weekly_fg_matrix'
  | 'weekly_rm_matrix'
  | 'monthly_define_weeks'
  | 'monthly_plan_upload'
  | 'monday_mb51_report'
  | 'monday_stock_report'
  | 'master_bom'
  | 'master_fg_headers'
  | 'master_components'
  | 'master_common_components'
  | 'master_vendor_buyer'
  | 'master_line_capacity'
  | 'audit_log';

interface SidebarNavSectionsProps {
  isCollapsed: boolean;
  expandedSections: Record<string, boolean>;
  toggleSection: (section: string) => void;
  activeSubView: SubViewTab;
  onSelectSubView: (tab: SubViewTab) => void;
  criticalShortagesCount: number;
  overThreeShiftsCount: number;
}

const navItemClass = (active: boolean) =>
  cx(
    'w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer',
    active ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink hover:bg-surface'
  );

export const SidebarNavSections: React.FC<SidebarNavSectionsProps> = ({
  isCollapsed,
  expandedSections,
  toggleSection,
  activeSubView,
  onSelectSubView,
  criticalShortagesCount,
  overThreeShiftsCount
}) => (
  <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
    {/* Section 1: Reports & Executive Dashboards */}
    <div>
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => toggleSection('reports')}
          className="w-full flex items-center justify-between text-xs font-medium text-ink-muted px-2 py-1 hover:text-ink cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Reports &amp; dashboards</span>
          </span>
          {expandedSections.reports ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.reports) && (
        <div className="mt-1 space-y-1">
          <button
            type="button"
            id="sidebar-btn-supply-chain-one-pager"
            onClick={() => onSelectSubView('supply_chain_one_pager')}
            className={navItemClass(activeSubView === 'supply_chain_one_pager')}
            title="Critical Material Shortages Report (Current Week)"
          >
            <div className="flex items-center gap-2 truncate">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Critical material shortages</span>}
            </div>
            {!isCollapsed && <Badge tone="neutral">Current wk</Badge>}
          </button>

          <button
            type="button"
            id="sidebar-btn-management-loss-report"
            onClick={() => onSelectSubView('management_loss_report')}
            className={navItemClass(activeSubView === 'management_loss_report')}
            title="Management Report: Critical Items & Weekly Production Loss End-to-End Trace"
          >
            <div className="flex items-center gap-2 truncate">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Critical items loss report</span>}
            </div>
            {!isCollapsed && <Badge tone="neutral">Loss matrix</Badge>}
          </button>

          <button
            type="button"
            id="sidebar-btn-performance-dashboard"
            onClick={() => onSelectSubView('performance_dashboard')}
            className={navItemClass(activeSubView === 'performance_dashboard')}
            title="Performance Dashboard (Fulfillment Rates, RM Availability Trends & Stock Accuracy)"
          >
            <div className="flex items-center gap-2 truncate">
              <TrendingUp className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Performance dashboard</span>}
            </div>
            {!isCollapsed && <Badge tone="neutral">KPIs</Badge>}
          </button>
        </div>
      )}
    </div>

    {/* Section 2: Day-to-Day Operations & Weekly MRP */}
    <div>
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => toggleSection('mrp')}
          className="w-full flex items-center justify-between text-xs font-medium text-ink-muted px-2 py-1 hover:text-ink cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Day-to-day operations</span>
          </span>
          {expandedSections.mrp ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.mrp) && (
        <div className="mt-1 space-y-1">
          <button
            type="button"
            onClick={() => onSelectSubView('monday_review_cockpit')}
            className={navItemClass(activeSubView === 'monday_review_cockpit')}
            title="Monday Review Cockpit (Backlog, Exploded BOM & Delivery Schedules)"
          >
            <div className="flex items-center gap-2 truncate">
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Monday review cockpit</span>}
            </div>
            {!isCollapsed && <Badge tone="info">Primary</Badge>}
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('update_delivery_schedule')}
            className={navItemClass(activeSubView === 'update_delivery_schedule')}
            title="Update Delivery Schedule (Excel Upload & Consolidated RM Matrix)"
          >
            <div className="flex items-center gap-2 truncate">
              <Truck className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Update delivery schedule</span>}
            </div>
            {!isCollapsed && <Badge tone="neutral">Buyer</Badge>}
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('weekly_fg_matrix')}
            className={navItemClass(activeSubView === 'weekly_fg_matrix')}
            title="Weekly Finished Goods (FG) Supply Matrix"
          >
            <div className="flex items-center gap-2 truncate">
              <Factory className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">FG weekly supply matrix</span>}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('weekly_rm_matrix')}
            className={navItemClass(activeSubView === 'weekly_rm_matrix')}
            title="Consolidated RM/PM MRP & Shortages"
          >
            <div className="flex items-center gap-2 truncate">
              <Layers className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">RM/PM MRP &amp; shortages</span>}
            </div>
            {!isCollapsed && criticalShortagesCount > 0 && (
              <Badge tone="danger">{criticalShortagesCount}</Badge>
            )}
          </button>

          <button
            type="button"
            id="sidebar-btn-operational-line-capacity"
            onClick={() => onSelectSubView('operational_line_capacity')}
            className={navItemClass(activeSubView === 'operational_line_capacity')}
            title="Operational Line Capacity Heatmap (Shifts/Day & Sunday Toggles)"
          >
            <div className="flex items-center gap-2 truncate">
              <Activity className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Line capacity heatmap</span>}
            </div>
            {!isCollapsed && overThreeShiftsCount > 0 && (
              <Badge
                id="sidebar-badge-over-three-shifts"
                tone="danger"
                title={`${overThreeShiftsCount} line(s) over 3 shifts/day`}
              >
                {overThreeShiftsCount}
              </Badge>
            )}
          </button>
        </div>
      )}
    </div>

    {/* Section 3: Monthly Upload */}
    <div>
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => toggleSection('monthly')}
          className="w-full flex items-center justify-between text-xs font-medium text-ink-muted px-2 py-1 hover:text-ink cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Monthly upload</span>
          </span>
          {expandedSections.monthly ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.monthly) && (
        <div className="mt-1 space-y-1">
          <button
            type="button"
            onClick={() => onSelectSubView('monthly_define_weeks')}
            className={navItemClass(activeSubView === 'monthly_define_weeks')}
            title="Define Week No. (Calendar Buckets & Days Count)"
          >
            <div className="flex items-center gap-2 truncate">
              <Calendar className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Define week no.</span>}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('monthly_plan_upload')}
            className={navItemClass(activeSubView === 'monthly_plan_upload')}
            title="Upload Monthly Plan & Auto-Divide by Days"
          >
            <div className="flex items-center gap-2 truncate">
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Monthly plan &amp; prorating</span>}
            </div>
          </button>
        </div>
      )}
    </div>

    {/* Section 4: Monday Upload */}
    <div>
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => toggleSection('monday')}
          className="w-full flex items-center justify-between text-xs font-medium text-ink-muted px-2 py-1 hover:text-ink cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Monday upload</span>
          </span>
          {expandedSections.monday ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.monday) && (
        <div className="mt-1 space-y-1">
          <button
            type="button"
            onClick={() => onSelectSubView('monday_mb51_report')}
            className={navItemClass(activeSubView === 'monday_mb51_report')}
            title="SAP MB51 Movement Report (101 FG/RM & 601 Dispatches)"
          >
            <div className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>SAP MB51 report</span>}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('monday_stock_report')}
            className={navItemClass(activeSubView === 'monday_stock_report')}
            title="Stock Report (SAP MB52 Unrestricted Balances)"
          >
            <div className="flex items-center gap-2 truncate">
              <Boxes className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Stock report (MB52)</span>}
            </div>
          </button>
        </div>
      )}
    </div>

    {/* Section 5: Master Data */}
    <div>
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => toggleSection('masters')}
          className="w-full flex items-center justify-between text-xs font-medium text-ink-muted px-2 py-1 hover:text-ink cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Master data</span>
          </span>
          {expandedSections.masters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.masters) && (
        <div className="mt-1 space-y-1">
          <button
            type="button"
            onClick={() => onSelectSubView('master_bom')}
            className={navItemClass(activeSubView === 'master_bom')}
            title="BOM Master (Finished Goods & Components)"
          >
            <div className="flex items-center gap-2 truncate">
              <Layers className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>BOM master lines</span>}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubView('master_vendor_buyer')}
            className={navItemClass(activeSubView === 'master_vendor_buyer')}
            title="Vendor and Buyer Relationship Master"
          >
            <div className="flex items-center gap-2 truncate">
              <Users className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Vendor &amp; buyer master</span>}
            </div>
          </button>

          <button
            type="button"
            id="sidebar-btn-master-line-capacity"
            onClick={() => onSelectSubView('master_line_capacity')}
            className={navItemClass(activeSubView === 'master_line_capacity')}
            title="Line Capacity Master (FG Output/Hr, Efficiency % & Shift Defaults)"
          >
            <div className="flex items-center gap-2 truncate">
              <Gauge className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span>Line capacity master</span>}
            </div>
          </button>
        </div>
      )}
    </div>

    {/* Section 6: System */}
    <div className="pt-2 border-t border-line">
      {!isCollapsed && (
        <div className="text-xs font-medium text-ink-muted px-2 py-1">System</div>
      )}
      <button
        type="button"
        onClick={() => onSelectSubView('audit_log')}
        className={navItemClass(activeSubView === 'audit_log')}
        title="System Audit Log"
      >
        <div className="flex items-center gap-2 truncate">
          <History className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Audit log</span>}
        </div>
      </button>
    </div>
  </div>
);
