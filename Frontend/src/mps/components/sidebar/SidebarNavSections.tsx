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
  Zap,
  Truck,
  History,
  BarChart3,
  Flame,
  Gauge,
  Activity,
  ShieldAlert
} from 'lucide-react';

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
          onClick={() => toggleSection('reports')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1 hover:text-white"
        >
          <span className="flex items-center gap-1.5 text-rose-400">
            <BarChart3 className="w-3.5 h-3.5" />
            Reports & Dashboards
          </span>
          {expandedSections.reports ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.reports) && (
        <div className="mt-1 space-y-1">
          <button
            id="sidebar-btn-supply-chain-one-pager"
            onClick={() => onSelectSubView('supply_chain_one_pager')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeSubView === 'supply_chain_one_pager'
                ? 'bg-rose-700 text-white font-bold shadow-md ring-1 ring-rose-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Critical Material Shortages Report (Current Week)"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Flame className="w-4.5 h-4.5 shrink-0 text-amber-400" />
              {!isCollapsed && <span className="font-bold text-amber-200">Critical Material Shortages</span>}
            </div>
            {!isCollapsed && (
              <span className="px-2 py-0.5 rounded text-xs font-black bg-rose-500/30 text-rose-200 border border-rose-500/50 uppercase tracking-wider">
                Current Wk
              </span>
            )}
          </button>

          <button
            id="sidebar-btn-management-loss-report"
            onClick={() => onSelectSubView('management_loss_report')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'management_loss_report'
                ? 'bg-rose-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Management Report: Critical Items & Weekly Production Loss End-to-End Trace"
          >
            <div className="flex items-center gap-2.5 truncate">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              {!isCollapsed && <span className="font-bold text-rose-200">Critical Items Loss Report</span>}
            </div>
            {!isCollapsed && (
              <span className="px-1.5 py-0.2 rounded text-xs font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 uppercase">
                Loss Matrix
              </span>
            )}
          </button>

          <button
            id="sidebar-btn-performance-dashboard"
            onClick={() => onSelectSubView('performance_dashboard')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'performance_dashboard'
                ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Performance Dashboard (Fulfillment Rates, RM Availability Trends & Stock Accuracy)"
          >
            <div className="flex items-center gap-2.5 truncate">
              <TrendingUp className="w-4 h-4 shrink-0 text-indigo-400" />
              {!isCollapsed && <span className="font-semibold">Performance Dashboard</span>}
            </div>
            {!isCollapsed && (
              <span className="px-1.5 py-0.2 rounded text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 uppercase">
                KPIs
              </span>
            )}
          </button>
        </div>
      )}
    </div>

    {/* Section 2: Day-to-Day Operations & Weekly MRP */}
    <div>
      {!isCollapsed && (
        <button
          onClick={() => toggleSection('mrp')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1 hover:text-white"
        >
          <span className="flex items-center gap-1.5 text-blue-400">
            <Layers className="w-3.5 h-3.5" />
            Day-to-Day Operations
          </span>
          {expandedSections.mrp ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.mrp) && (
        <div className="mt-1 space-y-1">
          <button
            onClick={() => onSelectSubView('monday_review_cockpit')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'monday_review_cockpit'
                ? 'bg-blue-600 text-white font-semibold shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-slate-800/80 bg-slate-800/40'
              }`}
            title="Monday Review Cockpit (Backlog, Exploded BOM & Delivery Schedules)"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Zap className="w-4 h-4 shrink-0 text-amber-300" />
              {!isCollapsed && <span className="font-bold">Monday Review Cockpit</span>}
            </div>
            {!isCollapsed && (
              <span className="px-1.5 py-0.2 rounded text-xs font-extrabold bg-amber-400 text-slate-950 uppercase">
                Primary
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectSubView('update_delivery_schedule')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'update_delivery_schedule'
                ? 'bg-amber-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Update Delivery Schedule (Excel Upload & Consolidated RM Matrix)"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Truck className="w-4 h-4 shrink-0 text-amber-400" />
              {!isCollapsed && <span className="font-semibold">Update Delivery Schedule</span>}
            </div>
            {!isCollapsed && (
              <span className="px-1.5 py-0.2 rounded text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                Buyer
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectSubView('weekly_fg_matrix')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'weekly_fg_matrix'
                ? 'bg-blue-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Weekly Finished Goods (FG) Supply Matrix"
          >
            <Factory className="w-4 h-4 shrink-0 text-blue-400" />
            {!isCollapsed && <span>FG Weekly Supply Matrix</span>}
          </button>

          <button
            onClick={() => onSelectSubView('weekly_rm_matrix')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'weekly_rm_matrix'
                ? 'bg-blue-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Consolidated RM/PM MRP & Shortages"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Layers className="w-4 h-4 shrink-0 text-amber-400" />
              {!isCollapsed && <span className="truncate">RM/PM MRP & Shortages</span>}
            </div>
            {!isCollapsed && criticalShortagesCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-xs font-bold bg-red-600 text-white">
                {criticalShortagesCount}
              </span>
            )}
          </button>

          <button
            id="sidebar-btn-operational-line-capacity"
            onClick={() => onSelectSubView('operational_line_capacity')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'operational_line_capacity'
                ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Operational Line Capacity Heatmap (Shifts/Day & Sunday Toggles)"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Activity className="w-4 h-4 shrink-0 text-indigo-400" />
              {!isCollapsed && <span className="truncate">Line Capacity Heatmap</span>}
            </div>
            {!isCollapsed && overThreeShiftsCount > 0 && (
              <span
                id="sidebar-badge-over-three-shifts"
                className="px-1.5 py-0.2 rounded-full text-xs font-bold bg-red-600 text-white"
                title={`${overThreeShiftsCount} line(s) over 3 shifts/day`}
              >
                {overThreeShiftsCount}
              </span>
            )}
          </button>
        </div>
      )}
    </div>

    {/* Section 3: Monthly Upload */}
    <div>
      {!isCollapsed && (
        <button
          onClick={() => toggleSection('monthly')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1 hover:text-white"
        >
          <span className="flex items-center gap-1.5 text-indigo-400">
            <CalendarRange className="w-3.5 h-3.5" />
            Monthly Upload
          </span>
          {expandedSections.monthly ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.monthly) && (
        <div className="mt-1 space-y-1">
          <button
            onClick={() => onSelectSubView('monthly_define_weeks')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'monthly_define_weeks'
                ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Define Week No. (Calendar Buckets & Days Count)"
          >
            <Calendar className="w-4 h-4 shrink-0 text-indigo-400" />
            {!isCollapsed && <span>Define Week No.</span>}
          </button>

          <button
            onClick={() => onSelectSubView('monthly_plan_upload')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'monthly_plan_upload'
                ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Upload Monthly Plan & Auto-Divide by Days"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-400" />
            {!isCollapsed && <span>Monthly Plan & Prorating</span>}
          </button>
        </div>
      )}
    </div>

    {/* Section 4: Monday Upload */}
    <div>
      {!isCollapsed && (
        <button
          onClick={() => toggleSection('monday')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1 hover:text-white"
        >
          <span className="flex items-center gap-1.5 text-teal-400">
            <FileText className="w-3.5 h-3.5" />
            Monday Upload
          </span>
          {expandedSections.monday ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.monday) && (
        <div className="mt-1 space-y-1">
          <button
            onClick={() => onSelectSubView('monday_mb51_report')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'monday_mb51_report'
                ? 'bg-blue-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="SAP MB51 Movement Report (101 FG/RM & 601 Dispatches)"
          >
            <FileText className="w-4 h-4 shrink-0 text-blue-400" />
            {!isCollapsed && <span>SAP MB51 Report</span>}
          </button>

          <button
            onClick={() => onSelectSubView('monday_stock_report')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'monday_stock_report'
                ? 'bg-teal-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Stock Report (SAP MB52 Unrestricted Balances)"
          >
            <Boxes className="w-4 h-4 shrink-0 text-teal-400" />
            {!isCollapsed && <span>Stock Report (MB52)</span>}
          </button>
        </div>
      )}
    </div>

    {/* Section 5: Master Data */}
    <div>
      {!isCollapsed && (
        <button
          onClick={() => toggleSection('masters')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1 hover:text-white"
        >
          <span className="flex items-center gap-1.5 text-amber-400">
            <Building2 className="w-3.5 h-3.5" />
            Master Data
          </span>
          {expandedSections.masters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      )}

      {(isCollapsed || expandedSections.masters) && (
        <div className="mt-1 space-y-1">
          <button
            onClick={() => onSelectSubView('master_bom')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'master_bom'
                ? 'bg-amber-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="BOM Master (Finished Goods & Components)"
          >
            <Layers className="w-4 h-4 shrink-0 text-amber-400" />
            {!isCollapsed && <span>1. BOM Master Lines</span>}
          </button>

          <button
            onClick={() => onSelectSubView('master_vendor_buyer')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'master_vendor_buyer'
                ? 'bg-amber-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Vendor and Buyer Relationship Master"
          >
            <Users className="w-4 h-4 shrink-0 text-amber-400" />
            {!isCollapsed && <span>2. Vendor & Buyer Master</span>}
          </button>

          <button
            id="sidebar-btn-master-line-capacity"
            onClick={() => onSelectSubView('master_line_capacity')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'master_line_capacity'
                ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            title="Line Capacity Master (FG Output/Hr, Efficiency % & Shift Defaults)"
          >
            <Gauge className="w-4 h-4 shrink-0 text-emerald-400" />
            {!isCollapsed && <span>3. Line Capacity Master</span>}
          </button>
        </div>
      )}
    </div>

    {/* Section 6: System */}
    <div className="pt-2">
      {!isCollapsed && (
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1">System</div>
      )}
      <button
        onClick={() => onSelectSubView('audit_log')}
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${activeSubView === 'audit_log'
            ? 'bg-slate-600 text-white font-semibold shadow-sm'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        title="System Audit Log"
      >
        <History className="w-4 h-4 shrink-0 text-slate-400" />
        {!isCollapsed && <span>Audit Log</span>}
      </button>
    </div>
  </div>
);
