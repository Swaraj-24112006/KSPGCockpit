import React, { useState, useMemo } from 'react';
import { Badge, Button, Card, Input, Select } from '../../../../ui';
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
    <Card padding="none" className="space-y-3">
      <div className="p-3.5 bg-sunken text-ink border-b border-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-danger-tint text-danger-ink shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-sm text-ink">Supply risk heatmap</h3>
              <Badge tone="danger">Overdue tracker</Badge>
              {activeVendorFilter && (
                <Badge tone="info">
                  <span className="inline-flex items-center gap-1">
                    <span>Filtered: {activeVendorFilter}</span>
                    <button
                      type="button"
                      onClick={() => onSelectVendorFilter && onSelectVendorFilter(null)}
                      className="hover:opacity-75 ml-1 cursor-pointer"
                      title="Clear vendor filter"
                    >
                      ×
                    </button>
                  </span>
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 bg-surface px-2.5 py-1.5 rounded-lg border border-line">
              <span className="text-ink-muted">Vendors with overdue:</span>
              <span className="tabular-nums font-semibold text-danger-ink">
                {metrics.vendorsWithOverdue} / {metrics.totalVendors}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-danger-tint px-2.5 py-1.5 rounded-lg border border-line text-danger-ink font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Overdue POs:</span>
              <span className="tabular-nums font-semibold">{metrics.totalOverdueSchedules} lines</span>
            </div>

            <div className="flex items-center gap-1.5 bg-surface px-2.5 py-1.5 rounded-lg border border-line">
              <span className="text-ink-muted">Delayed units:</span>
              <span className="tabular-nums font-semibold text-warn-ink">
                {metrics.totalOverdueQty.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-ink-muted font-medium mr-1">Risk tiers:</span>

            <Button
              type="button"
              variant={tierFilter === 'ALL' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTierFilter('ALL')}
            >
              All vendors ({metrics.totalVendors})
            </Button>

            <Button
              type="button"
              variant={tierFilter === 'CRITICAL' ? 'danger' : 'secondary'}
              size="sm"
              onClick={() => setTierFilter('CRITICAL')}
            >
              Critical overdue ({metrics.criticalCount})
            </Button>

            <Button
              type="button"
              variant={tierFilter === 'HIGH' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTierFilter('HIGH')}
            >
              High risk ({metrics.highCount})
            </Button>

            <Button
              type="button"
              variant={tierFilter === 'MEDIUM' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTierFilter('MEDIUM')}
            >
              Moderate watch ({metrics.mediumCount})
            </Button>

            <Button
              type="button"
              variant={tierFilter === 'LOW' ? 'primary' : 'secondary'}
              size="sm"
              icon={CheckCircle2}
              onClick={() => setTierFilter('LOW')}
            >
              Safe / on-track ({metrics.lowCount})
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-faint absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                placeholder="Search vendor / part..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-6 w-44"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink text-xs cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <Select
              value={buyerFilter}
              onChange={(e) => setBuyerFilter(e.target.value)}
              className="w-auto"
            >
              <option value="ALL">All buyers</option>
              {buyerOptions.map((b) => (
                <option key={b} value={b}>
                  {b.split('(')[0]}
                </option>
              ))}
            </Select>

            <div className="flex items-center bg-surface p-0.5 rounded-lg border border-line gap-0.5">
              <Button
                type="button"
                variant={viewMode === 'HEATMAP_GRID' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('HEATMAP_GRID')}
                title="Heatmap tiles view"
              >
                Tiles
              </Button>
              <Button
                type="button"
                variant={viewMode === 'TABLE' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('TABLE')}
                title="Detailed table view"
              >
                Table
              </Button>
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
    </Card>
  );
};
