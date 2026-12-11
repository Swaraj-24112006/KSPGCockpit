import React, { useState, useMemo } from 'react';
import {
  VendorDeliverySchedule,
  VendorBuyerItem,
  BOMItem,
  MonthlyPlanItem,
  WeekDefinition,
  StockReportItem,
  MB51TransactionItem,
  FGPlanFreezeItem,
  VendorDeliveryScheduleChangeLog
} from '../../types';
import { pickDefaultWeek } from '../../utils/dateContext';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  Flame
} from 'lucide-react';
import { RiskTier, VendorRiskData, computeVendorRiskList } from './supplyRiskUtils';
import { SupplyRiskVendorView } from './SupplyRiskVendorView';
import { SupplyRiskDetailModal } from './SupplyRiskDetailModal';

export type { RiskTier, VendorRiskData } from './supplyRiskUtils';

interface SupplyRiskHeatmapProps {
  vendorDeliverySchedules: VendorDeliverySchedule[];
  vendorBuyers: VendorBuyerItem[];
  boms: BOMItem[];
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  selectedMonth: string;
  selectedWeekId?: string;
  stockList: StockReportItem[];
  mb51List?: MB51TransactionItem[];
  planFreezeList?: FGPlanFreezeItem[];
  deliveryScheduleChangeLogs?: VendorDeliveryScheduleChangeLog[];
  activeVendorFilter?: string | null;
  onSelectVendorFilter?: (vendorNameOrCode: string | null) => void;
  onOpenHistoryDrawer?: (filter?: {
    vendorName?: string;
    componentCode?: string;
    poNumber?: string;
    title?: string;
  }) => void;
  onOpenDeliveryModal?: (componentCode: string, schedule?: VendorDeliverySchedule) => void;
  onOpenActionModal?: (vendorName: string, componentCode?: string) => void;
  isCompact?: boolean;
}

export const SupplyRiskHeatmap: React.FC<SupplyRiskHeatmapProps> = ({
  vendorDeliverySchedules,
  vendorBuyers,
  boms,
  monthlyPlans,
  weeks,
  selectedMonth,
  selectedWeekId,
  stockList,
  planFreezeList = [],
  activeVendorFilter,
  onSelectVendorFilter,
  onOpenHistoryDrawer,
  onOpenDeliveryModal,
  onOpenActionModal
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | RiskTier>('ALL');
  const [buyerFilter, setBuyerFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'HEATMAP_GRID' | 'TABLE' | 'COMPACT'>('HEATMAP_GRID');
  const [selectedVendorDetail, setSelectedVendorDetail] = useState<VendorRiskData | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const selectedWeek = useMemo(() => {
    const monthWeeks = weeks.filter((w) => w.month === selectedMonth);
    return monthWeeks.find((w) => w.id === selectedWeekId) || pickDefaultWeek(monthWeeks, selectedMonth) || monthWeeks[0];
  }, [weeks, selectedMonth, selectedWeekId]);

  const vendorRiskList = useMemo<VendorRiskData[]>(
    () =>
      computeVendorRiskList({
        vendorBuyers,
        vendorDeliverySchedules,
        boms,
        monthlyPlans,
        selectedMonth,
        selectedWeek,
        stockList,
        planFreezeList
      }),
    [vendorBuyers, vendorDeliverySchedules, boms, monthlyPlans, selectedMonth, selectedWeek, stockList, planFreezeList]
  );

  const buyerOptions = useMemo(() => {
    const buyers = new Set<string>();
    vendorRiskList.forEach((v) => {
      if (v.buyerName) buyers.add(v.buyerName);
    });
    return Array.from(buyers);
  }, [vendorRiskList]);

  const metrics = useMemo(() => {
    const totalVendors = vendorRiskList.length;
    const criticalCount = vendorRiskList.filter((v) => v.riskTier === 'CRITICAL').length;
    const highCount = vendorRiskList.filter((v) => v.riskTier === 'HIGH').length;
    const mediumCount = vendorRiskList.filter((v) => v.riskTier === 'MEDIUM').length;
    const lowCount = vendorRiskList.filter((v) => v.riskTier === 'LOW').length;

    const totalOverdueSchedules = vendorRiskList.reduce((sum, v) => sum + v.overdueSchedulesCount, 0);
    const totalOverdueQty = vendorRiskList.reduce((sum, v) => sum + v.totalOverdueQty, 0);
    const vendorsWithOverdue = vendorRiskList.filter((v) => v.overdueSchedulesCount > 0).length;

    return {
      totalVendors,
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      totalOverdueSchedules,
      totalOverdueQty,
      vendorsWithOverdue
    };
  }, [vendorRiskList]);

  const filteredVendors = useMemo(() => {
    return vendorRiskList.filter((v) => {
      const matchesSearch =
        searchTerm === '' ||
        v.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.vendorCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.suppliedComponents.some((c) => c.includes(searchTerm));

      const matchesTier = tierFilter === 'ALL' || v.riskTier === tierFilter;
      const matchesBuyer = buyerFilter === 'ALL' || v.buyerName === buyerFilter;

      return matchesSearch && matchesTier && matchesBuyer;
    });
  }, [vendorRiskList, searchTerm, tierFilter, buyerFilter]);

  const handleOpenDetailModal = (vendor: VendorRiskData) => {
    setSelectedVendorDetail(vendor);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden space-y-3">
      <div className="p-3.5 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white border-b border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <Flame className="w-5 h-5 animate-pulse text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white tracking-tight flex items-center gap-1.5">
                  Supply Risk Heatmap
                </h3>
                <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-rose-500 text-white uppercase tracking-wider">
                  Overdue Tracker
                </span>
                {activeVendorFilter && (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-indigo-500 text-white flex items-center gap-1">
                    <span>Filtered: {activeVendorFilter}</span>
                    <button
                      onClick={() => onSelectVendorFilter && onSelectVendorFilter(null)}
                      className="hover:text-rose-200 ml-1 cursor-pointer"
                      title="Clear vendor filter"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Vendors with Overdue:</span>
              <span className="font-mono font-bold text-rose-400 text-xs">
                {metrics.vendorsWithOverdue} / {metrics.totalVendors}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-rose-950/60 px-2.5 py-1.5 rounded-lg border border-rose-800/60 text-rose-200 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span>Overdue POs:</span>
              <span className="font-mono font-bold text-white text-xs">{metrics.totalOverdueSchedules} Lines</span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              <span className="text-slate-400 text-xs">Delayed Units:</span>
              <span className="font-mono font-bold text-amber-300 text-xs">
                {metrics.totalOverdueQty.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium mr-1">Risk Tiers:</span>

            <button
              onClick={() => setTierFilter('ALL')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${tierFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
            >
              All Vendors ({metrics.totalVendors})
            </button>

            <button
              onClick={() => setTierFilter('CRITICAL')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${tierFilter === 'CRITICAL'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'bg-rose-950/50 text-rose-300 border border-rose-800/60 hover:bg-rose-900/60'
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping inline-block" />
              <span>Critical Overdue ({metrics.criticalCount})</span>
            </button>

            <button
              onClick={() => setTierFilter('HIGH')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${tierFilter === 'HIGH'
                ? 'bg-orange-500 text-white shadow-xs'
                : 'bg-orange-950/50 text-orange-300 border border-orange-800/60 hover:bg-orange-900/60'
                }`}
            >
              <span>High Risk ({metrics.highCount})</span>
            </button>

            <button
              onClick={() => setTierFilter('MEDIUM')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${tierFilter === 'MEDIUM'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-amber-950/50 text-amber-300 border border-amber-800/60 hover:bg-amber-900/60'
                }`}
            >
              <span>Moderate Watch ({metrics.mediumCount})</span>
            </button>

            <button
              onClick={() => setTierFilter('LOW')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${tierFilter === 'LOW'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-950/50 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/60'
                }`}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Safe / On-Track ({metrics.lowCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search vendor / part..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-6 pr-5 py-1 text-xs bg-slate-800 border border-slate-700 text-white rounded focus:outline-none focus:border-blue-400 w-36 focus:w-48 transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <select
              value={buyerFilter}
              onChange={(e) => setBuyerFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Buyers</option>
              {buyerOptions.map((b) => (
                <option key={b} value={b}>
                  {b.split('(')[0]}
                </option>
              ))}
            </select>

            <div className="flex items-center bg-slate-800 p-0.5 rounded border border-slate-700 text-xs">
              <button
                onClick={() => setViewMode('HEATMAP_GRID')}
                className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${viewMode === 'HEATMAP_GRID' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                title="Heatmap Tiles View"
              >
                Tiles
              </button>
              <button
                onClick={() => setViewMode('TABLE')}
                className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${viewMode === 'TABLE' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                title="Detailed Table View"
              >
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 pt-0">
        <SupplyRiskVendorView
          filteredVendors={filteredVendors}
          viewMode={viewMode}
          activeVendorFilter={activeVendorFilter}
          onOpenDetailModal={handleOpenDetailModal}
          onSelectVendorFilter={onSelectVendorFilter}
          onOpenHistoryDrawer={onOpenHistoryDrawer}
        />
      </div>

      {isDetailModalOpen && selectedVendorDetail && (
        <SupplyRiskDetailModal
          vendor={selectedVendorDetail}
          onClose={() => setIsDetailModalOpen(false)}
          onOpenDeliveryModal={onOpenDeliveryModal}
          onOpenHistoryDrawer={onOpenHistoryDrawer}
          onOpenActionModal={onOpenActionModal}
          onSelectVendorFilter={onSelectVendorFilter}
        />
      )}
    </div>
  );
};
