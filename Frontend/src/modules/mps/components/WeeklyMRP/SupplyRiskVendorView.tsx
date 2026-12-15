import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Factory,
  History,
  Lock
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { RiskTier, VendorRiskData } from './supplyRiskUtils';

interface SupplyRiskVendorViewProps {
  filteredVendors: VendorRiskData[];
  viewMode: 'HEATMAP_GRID' | 'TABLE' | 'COMPACT';
  activeVendorFilter?: string | null;
  onOpenDetailModal: (vendor: VendorRiskData) => void;
  onSelectVendorFilter?: (vendorNameOrCode: string | null) => void;
  onOpenHistoryDrawer?: (filter?: {
    vendorName?: string;
    componentCode?: string;
    poNumber?: string;
    title?: string;
  }) => void;
}

const tierTone = (tier: RiskTier): 'danger' | 'warn' | 'ok' => {
  if (tier === 'CRITICAL') return 'danger';
  if (tier === 'HIGH' || tier === 'MEDIUM') return 'warn';
  return 'ok';
};

const tierLabel = (tier: RiskTier) =>
  tier.charAt(0) + tier.slice(1).toLowerCase();

export const SupplyRiskVendorView: React.FC<SupplyRiskVendorViewProps> = ({
  filteredVendors,
  viewMode,
  activeVendorFilter,
  onOpenDetailModal,
  onSelectVendorFilter,
  onOpenHistoryDrawer
}) => {
  if (filteredVendors.length === 0) {
    return (
      <EmptyState
        title="No vendors matched your filter criteria"
        body="Try resetting the search or tier filter."
      />
    );
  }

  if (viewMode === 'HEATMAP_GRID') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredVendors.map((vendor, idx) => {
          const isSelected =
            activeVendorFilter === vendor.vendorName ||
            activeVendorFilter === vendor.vendorCode;
          const hasOverdue = vendor.overdueSchedulesCount > 0;
          const stripe = isSelected
            ? 'brand'
            : vendor.riskTier === 'CRITICAL'
            ? 'danger'
            : vendor.riskTier === 'HIGH' || vendor.riskTier === 'MEDIUM'
            ? 'warn'
            : undefined;

          return (
            <Card
              key={vendor.vendorCode}
              stripe={stripe}
              className={`p-3.5 flex flex-col justify-between ${
                isSelected ? 'ring-2 ring-brand bg-brand-tint/30' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="neutral">
                      <span className="tabular-nums">#{idx + 1}</span>
                    </Badge>
                    <Badge tone={tierTone(vendor.riskTier)}>{tierLabel(vendor.riskTier)}</Badge>
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-xs text-ink-muted font-medium">Risk:</span>
                    <Badge tone={tierTone(vendor.riskTier)}>
                      <span className="tabular-nums">{vendor.riskScore}</span>
                    </Badge>
                  </div>
                </div>

                <div className="space-y-0.5 mb-2.5">
                  <h4 className="font-semibold text-xs text-ink leading-snug flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-ink-faint shrink-0" />
                    <span className="truncate" title={vendor.vendorName}>
                      {vendor.vendorName}
                    </span>
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <span className="font-code bg-sunken px-1.5 py-0.5 rounded border border-line text-ink">
                      {vendor.vendorCode}
                    </span>
                    <span>· {vendor.buyerName.split('(')[0]}</span>
                  </div>
                </div>

                <div
                  className={`rounded-lg p-2 mb-2.5 text-xs border border-line ${
                    hasOverdue
                      ? 'bg-danger-tint text-danger-ink'
                      : 'bg-ok-tint text-ok-ink'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="flex items-center gap-1">
                      {hasOverdue ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {hasOverdue
                          ? `${vendor.overdueSchedulesCount} overdue schedule(s)`
                          : 'All schedules on track'}
                      </span>
                    </span>
                    {hasOverdue && (
                      <span className="tabular-nums font-semibold">
                        {vendor.totalOverdueQty.toLocaleString()} units
                      </span>
                    )}
                  </div>

                  {hasOverdue ? (
                    <div className="text-xs mt-1 flex flex-wrap items-center gap-1">
                      <span>
                        Max delay: <span className="font-semibold">+{vendor.maxDaysOverdue}d</span>
                      </span>
                      <span>
                        · Affected:{' '}
                        <span className="font-code font-medium">
                          {vendor.overdueSchedules.map((s) => s.componentCode).join(', ')}
                        </span>
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs mt-0.5 tabular-nums">
                      {vendor.totalSchedules} total commitment(s) verified on schedule.
                    </div>
                  )}
                </div>

                {vendor.impactedFGs.length > 0 && (
                  <div className="mb-3 text-xs text-ink-muted bg-sunken border border-line rounded p-1.5">
                    <div className="font-semibold text-ink flex items-center justify-between mb-1 text-xs">
                      <span className="flex items-center gap-1">
                        <Factory className="w-3 h-3 text-ink-faint" />
                        <span>Downstream FG impact</span>
                      </span>
                      <span className="tabular-nums">{vendor.impactedFGs.length} FG lines</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {vendor.impactedFGs.slice(0, 3).map((fg) => (
                        <Badge key={fg.fgCode} tone={fg.isFrozen ? 'danger' : 'neutral'}>
                          <span
                            className="inline-flex items-center gap-1 font-code"
                            title={`${fg.fgCode}: ${fg.fgDescription} (${fg.line}) ${fg.isFrozen ? '[FROZEN PLAN]' : ''}`}
                          >
                            {fg.fgCode}
                            {fg.isFrozen && <Lock className="w-2.5 h-2.5" />}
                          </span>
                        </Badge>
                      ))}
                      {vendor.impactedFGs.length > 3 && (
                        <span className="text-xs text-ink-muted font-medium">
                          +{vendor.impactedFGs.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-line flex items-center justify-between gap-1.5 mt-auto">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenDetailModal(vendor)}
                  title="Inspect all PO lines and overdue delivery batches"
                >
                  <span>Inspect POs ({vendor.totalSchedules})</span>
                  <ChevronRight className="w-3 h-3" />
                </Button>

                <div className="flex items-center gap-1">
                  {onSelectVendorFilter && (
                    <Button
                      type="button"
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => onSelectVendorFilter(isSelected ? null : vendor.vendorName)}
                      title={
                        isSelected
                          ? 'Clear filter from cockpit'
                          : `Filter Monday Review Cockpit to ${vendor.vendorName}`
                      }
                    >
                      {isSelected ? 'Filtered' : 'Filter cockpit'}
                    </Button>
                  )}

                  {onOpenHistoryDrawer && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onOpenHistoryDrawer({
                          vendorName: vendor.vendorName,
                          title: `Change history: ${vendor.vendorName}`
                        })
                      }
                      title="View revision audit trail for this vendor"
                      aria-label="View revision audit trail for this vendor"
                    >
                      <History className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <Table>
      <thead>
        <tr>
          <Th className="w-10 text-center">Rank</Th>
          <Th className="min-w-[180px]">Vendor name and code</Th>
          <Th className="min-w-[140px]">Responsible buyer</Th>
          <Th className="text-center w-28">Risk tier and score</Th>
          <Th numeric className="w-28">Overdue schedules</Th>
          <Th numeric className="w-28">Overdue qty</Th>
          <Th className="text-center w-24">Max delay</Th>
          <Th className="min-w-[150px]">Downstream FG impact</Th>
          <Th className="text-right w-44">Actions</Th>
        </tr>
      </thead>
      <tbody>
        {filteredVendors.map((vendor, idx) => {
          const isSelected =
            activeVendorFilter === vendor.vendorName ||
            activeVendorFilter === vendor.vendorCode;
          const hasOverdue = vendor.overdueSchedulesCount > 0;
          const status =
            vendor.riskTier === 'CRITICAL'
              ? 'danger'
              : vendor.riskTier === 'HIGH'
              ? 'warn'
              : undefined;

          return (
            <Tr
              key={vendor.vendorCode}
              status={status}
              className={isSelected ? 'bg-brand-tint/40' : ''}
            >
              <Td numeric className="text-center font-semibold text-ink-muted">
                #{idx + 1}
              </Td>

              <Td>
                <div className="font-semibold text-ink">{vendor.vendorName}</div>
                <div className="text-xs text-ink-muted flex items-center gap-1.5">
                  <span className="font-code">{vendor.vendorCode}</span>
                  <span>· {vendor.category}</span>
                  {vendor.city && <span>· {vendor.city}</span>}
                </div>
              </Td>

              <Td className="text-ink">
                <div className="font-medium">{vendor.buyerName.split('(')[0]}</div>
                <div className="text-xs text-ink-faint">
                  {vendor.buyerName.split('(')[1]?.replace(')', '') || ''}
                </div>
              </Td>

              <Td className="text-center">
                <div className="flex flex-col items-center gap-1">
                  <Badge tone={tierTone(vendor.riskTier)}>{tierLabel(vendor.riskTier)}</Badge>
                  <span className="text-xs text-ink-muted tabular-nums font-medium">
                    Score: {vendor.riskScore}
                  </span>
                </div>
              </Td>

              <Td numeric>
                {hasOverdue ? (
                  <Badge tone="danger">
                    <span className="tabular-nums">{vendor.overdueSchedulesCount} POs</span>
                  </Badge>
                ) : (
                  <span className="text-ok-ink font-medium">0 (All OK)</span>
                )}
              </Td>

              <Td numeric className="font-semibold text-ink">
                {hasOverdue ? (
                  <span className="text-danger-ink">{vendor.totalOverdueQty.toLocaleString()}</span>
                ) : (
                  <span className="text-ink-faint">-</span>
                )}
              </Td>

              <Td className="text-center">
                {vendor.maxDaysOverdue > 0 ? (
                  <Badge tone="danger">
                    <span className="tabular-nums">+{vendor.maxDaysOverdue} days</span>
                  </Badge>
                ) : (
                  <span className="text-ok-ink text-xs font-medium">On time</span>
                )}
              </Td>

              <Td>
                <div className="flex flex-wrap gap-1">
                  {vendor.impactedFGs.slice(0, 2).map((fg) => (
                    <Badge key={fg.fgCode} tone={fg.isFrozen ? 'danger' : 'neutral'}>
                      <span className="font-code" title={`${fg.fgCode}: ${fg.fgDescription}`}>
                        {fg.fgCode}
                      </span>
                    </Badge>
                  ))}
                  {vendor.impactedFGs.length > 2 && (
                    <span className="text-xs text-ink-muted">
                      +{vendor.impactedFGs.length - 2} more
                    </span>
                  )}
                </div>
              </Td>

              <Td className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenDetailModal(vendor)}
                  >
                    Inspect POs
                  </Button>

                  {onSelectVendorFilter && (
                    <Button
                      type="button"
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => onSelectVendorFilter(isSelected ? null : vendor.vendorName)}
                    >
                      {isSelected ? 'Filtered' : 'Filter'}
                    </Button>
                  )}
                </div>
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
};
