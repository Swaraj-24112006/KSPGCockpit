import React, { useState } from 'react';
import {
  Layers,
  Download,
  Search,
  Calendar
} from 'lucide-react';
import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  RMWeeklyRequirementSummary
} from '../../types';
import { computeRMWeeklyRequirements } from '../../utils/weeklyMrpEngine';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { exportWeeklyRmCsv, WeeklyRMTable } from './WeeklyRMTable';
import { WeeklyRMDetailModal } from './WeeklyRMDetailModal';

interface WeeklyRMSupplyViewProps {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  openingStockDate?: string;
  globalSearchTerm?: string;
  vendorDeliverySchedules?: any[];
  onNavigateToDeliverySchedule?: () => void;
  onToday?: () => void;
}

export const WeeklyRMSupplyView: React.FC<WeeklyRMSupplyViewProps> = ({
  monthlyPlans,
  weeks,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  selectedMonth,
  onSelectMonth,
  openingStockDate,
  globalSearchTerm = '',
  onToday
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [buyerFilter, setBuyerFilter] = useState<string>('ALL');
  const [categoryFilter] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SHORTAGE' | 'WARNING' | 'OK'>('ALL');
  const [selectedCompForDetail, setSelectedCompForDetail] = useState<RMWeeklyRequirementSummary | null>(null);

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const summaries = computeRMWeeklyRequirements(
    selectedMonth,
    monthlyPlans,
    weeks,
    boms,
    vendorBuyers,
    mb51List,
    stockList,
    openingStockDate
  );

  const uniqueBuyers = Array.from(new Set(summaries.map((s) => s.buyerName))).filter(Boolean);

  const filteredSummaries = summaries.filter((s) => {
    const term = searchTerm.trim().toLowerCase();
    const globalTerm = globalSearchTerm.trim().toLowerCase();

    const matchesSearch =
      !term ||
      s.componentCode.toLowerCase().includes(term) ||
      s.componentDescription.toLowerCase().includes(term) ||
      s.vendorName.toLowerCase().includes(term) ||
      s.buyerName.toLowerCase().includes(term);

    const matchesGlobal =
      !globalTerm ||
      s.componentCode.toLowerCase().includes(globalTerm) ||
      s.componentDescription.toLowerCase().includes(globalTerm) ||
      s.vendorName.toLowerCase().includes(globalTerm) ||
      s.buyerName.toLowerCase().includes(globalTerm);

    const matchesBuyer = buyerFilter === 'ALL' || s.buyerName === buyerFilter;
    const matchesCategory = categoryFilter === 'ALL' || s.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || s.overallStatus === statusFilter;

    return matchesSearch && matchesGlobal && matchesBuyer && matchesCategory && matchesStatus;
  });

  const criticalShortageCount = summaries.filter((s) => s.overallStatus === 'SHORTAGE').length;
  const warningCount = summaries.filter((s) => s.overallStatus === 'WARNING').length;
  const totalGrossReq = filteredSummaries.reduce((sum, s) => sum + s.totalGrossRequirement, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Weekly RM/PM MRP & Supply Shortage Matrix</h1>
            <p className="text-sm text-slate-500">
              Consolidated BOM gross requirements vs current stock vs MB51 101 inward receipts mapped by Buyer & Vendor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportWeeklyRmCsv(filteredSummaries, monthWeeks, selectedMonth)}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export MRP Matrix
          </button>
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
            <Calendar className="w-4 h-4 text-amber-600" />
            Planning Month:
          </label>
          <MonthSelect
            value={selectedMonth}
            onChange={onSelectMonth}
            className="px-3.5 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono"
          />
          {onToday && <TodayButton onClick={onToday} />}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="text-slate-500">BOM Explosion Source:</span>
          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded text-slate-800 font-mono">
            {monthlyPlans.filter((p) => p.month === selectedMonth).length} Active FG Plans
          </span>
          <span className="text-slate-400">|</span>
          <span className="text-slate-500">Total BOM Multipliers:</span>
          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded text-slate-800 font-mono">
            {boms.length} Relations
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Gross RM/PM Requirement</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {totalGrossReq.toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Exploded across all defined weeks</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-red-200 shadow-sm">
          <div className="text-xs text-red-600 font-medium">Critical Shortages (Deficit)</div>
          <div className="text-2xl font-bold text-red-600 mt-1 font-mono">
            {criticalShortageCount} Components
          </div>
          <div className="text-xs text-red-500 mt-1">Projected balance below zero</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm">
          <div className="text-xs text-amber-600 font-medium">Below Safety Stock (Warning)</div>
          <div className="text-2xl font-bold text-amber-600 mt-1 font-mono">
            {warningCount} Components
          </div>
          <div className="text-xs text-amber-600 mt-1">Safety buffer breached</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Assigned Buyers</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {uniqueBuyers.length} Buyers
          </div>
          <div className="text-xs text-slate-500 mt-1">From Vendor-Buyer relationship master</div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search component, description, vendor, buyer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <select
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-medium"
          >
            <option value="ALL">All Buyers ({uniqueBuyers.length})</option>
            {uniqueBuyers.map((buyer) => (
              <option key={buyer} value={buyer}>
                {buyer}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setStatusFilter('SHORTAGE')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                statusFilter === 'SHORTAGE'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-red-700'
              }`}
            >
              Shortage ({criticalShortageCount})
            </button>
            <button
              onClick={() => setStatusFilter('WARNING')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                statusFilter === 'WARNING'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-amber-700'
              }`}
            >
              Warning ({warningCount})
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-900">{filteredSummaries.length}</span> Materials
        </div>
      </div>

      <WeeklyRMTable
        filteredSummaries={filteredSummaries}
        monthWeeks={monthWeeks}
        onSelectComp={setSelectedCompForDetail}
      />

      {selectedCompForDetail && (
        <WeeklyRMDetailModal
          selectedComp={selectedCompForDetail}
          onClose={() => setSelectedCompForDetail(null)}
        />
      )}
    </div>
  );
};
