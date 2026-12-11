import React, { useState } from 'react';
import {
  Layers,
  Download,
  Search,
  Calendar
} from 'lucide-react';
import { Badge, Button, Card, Input, Select, Stat } from '../../../../ui';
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
      <Card className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-warn-tint flex items-center justify-center text-warn-ink shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-ink">
              Weekly RM/PM MRP and supply shortage matrix
            </h1>
            <p className="text-sm text-ink-muted">
              Consolidated BOM gross requirements vs current stock vs MB51 101 inward receipts mapped by buyer and vendor
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          icon={Download}
          onClick={() => exportWeeklyRmCsv(filteredSummaries, monthWeeks, selectedMonth)}
        >
          Export MRP matrix
        </Button>
      </Card>

      <Card className="bg-sunken p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-ink flex items-center gap-1.5 whitespace-nowrap">
            <Calendar className="w-4 h-4 text-brand shrink-0" />
            Planning month:
          </label>
          <MonthSelect
            value={selectedMonth}
            onChange={onSelectMonth}
            className="px-3.5 h-9 text-sm font-semibold border border-line rounded-lg bg-surface text-ink focus:outline-none cursor-pointer"
          />
          {onToday && <TodayButton onClick={onToday} />}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted">
          <span>BOM explosion source:</span>
          <Badge tone="neutral">
            <span className="tabular-nums">
              {monthlyPlans.filter((p) => p.month === selectedMonth).length} active FG plans
            </span>
          </Badge>
          <span>|</span>
          <span>Total BOM multipliers:</span>
          <Badge tone="neutral">
            <span className="tabular-nums">{boms.length} relations</span>
          </Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat
          label="Total gross RM/PM requirement"
          value={`${totalGrossReq.toLocaleString()} units`}
          hint="Exploded across all defined weeks"
        />

        <Stat
          label="Critical shortages (deficit)"
          value={`${criticalShortageCount} components`}
          tone="danger"
          hint="Projected balance below zero"
        />

        <Stat
          label="Below safety stock (warning)"
          value={`${warningCount} components`}
          tone="warn"
          hint="Safety buffer breached"
        />

        <Stat
          label="Assigned buyers"
          value={`${uniqueBuyers.length} buyers`}
          hint="From vendor-buyer relationship master"
        />
      </div>

      <Card className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <Input
              type="text"
              placeholder="Search component, description, vendor, buyer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={buyerFilter}
            onChange={(e) => setBuyerFilter(e.target.value)}
            className="w-auto"
          >
            <option value="ALL">All buyers ({uniqueBuyers.length})</option>
            {uniqueBuyers.map((buyer) => (
              <option key={buyer} value={buyer}>
                {buyer}
              </option>
            ))}
          </Select>

          <div className="flex items-center gap-1 bg-sunken border border-line p-1 rounded-lg">
            <Button
              type="button"
              variant={statusFilter === 'ALL' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setStatusFilter('ALL')}
            >
              All status
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'SHORTAGE' ? 'danger' : 'ghost'}
              size="sm"
              onClick={() => setStatusFilter('SHORTAGE')}
            >
              Shortage ({criticalShortageCount})
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'WARNING' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setStatusFilter('WARNING')}
            >
              Warning ({warningCount})
            </Button>
          </div>
        </div>

        <div className="text-xs text-ink-muted font-medium tabular-nums">
          Showing <span className="font-semibold text-ink">{filteredSummaries.length}</span> materials
        </div>
      </Card>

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
