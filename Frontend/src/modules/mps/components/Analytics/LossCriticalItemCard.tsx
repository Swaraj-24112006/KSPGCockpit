import React from 'react';
import {
  AlertTriangle,
  Building,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Factory,
  Info,
  Package,
  PhoneCall,
  Truck,
  User,
  Zap
} from 'lucide-react';
import { Badge, Banner, Button, Card, Input, Select, Textarea } from '../../../../ui';
import { ManagementCriticalLossItem } from '../../types';

interface LossCriticalItemCardProps {
  item: ManagementCriticalLossItem;
  isExpanded: boolean;
  selectedWeekNo: number;
  onToggle: () => void;
  onUpdateDecision: (compCode: string, update: Partial<ManagementCriticalLossItem>) => void;
  onNavigateToVendorSchedule?: (compCode?: string) => void;
  onNavigateToCockpitFirstFg?: (fgCode?: string) => void;
}

export const LossCriticalItemCard: React.FC<LossCriticalItemCardProps> = ({
  item,
  isExpanded,
  selectedWeekNo,
  onToggle,
  onUpdateDecision,
  onNavigateToVendorSchedule,
  onNavigateToCockpitFirstFg
}) => {
  const isSeverest = item.criticalityLevel === 'SEVEREST_IMMEDIATE_STOPPAGE';

  const decisionTone = (status: string): 'ok' | 'danger' | 'info' => {
    if (status === 'EXPEDITE_APPROVED') return 'ok';
    if (status === 'PENDING_EXECUTIVE_DECISION') return 'danger';
    return 'info';
  };

  const decisionLabel = (status: string) => {
    if (status === 'EXPEDITE_APPROVED') return 'Expedite approved';
    if (status === 'PENDING_EXECUTIVE_DECISION') return 'Pending executive decision';
    const raw = status.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  const deliveryLabel = (rating: string) => {
    const raw = rating.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <Card padding="none" stripe={isSeverest ? 'danger' : 'warn'}>
      <div
        onClick={onToggle}
        className="p-4 cursor-pointer hover:bg-sunken/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 select-none"
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isSeverest ? 'bg-danger-tint text-danger-ink' : 'bg-warn-tint text-warn-ink'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-code font-semibold text-ink text-base">
                {item.componentCode}
              </span>
              <span className="text-sm font-medium text-ink">
                {item.componentDescription}
              </span>
              <Badge tone="neutral">{item.categorySubtype}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted mt-1">
              <span className="flex items-center gap-1 text-ink">
                <Building className="w-3.5 h-3.5 text-brand" />
                Vendor: <span className="font-semibold">{item.vendorName}</span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1 text-ink">
                <User className="w-3.5 h-3.5 text-warn-ink" />
                Buyer: <span className="font-semibold">{item.buyerName}</span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1 text-danger-ink font-semibold">
                <Clock className="w-3.5 h-3.5" />
                Worst stoppage: {item.worstStoppageDay}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 justify-between lg:justify-end border-t lg:border-t-0 pt-2 lg:pt-0 border-line">
          <div className="text-left lg:text-right">
            <div className="text-xs font-medium text-ink-muted">Production loss</div>
            <div className="text-lg font-semibold text-danger-ink tabular-nums">
              -{item.totalProductionLossFGUnits.toLocaleString()} FGs
            </div>
          </div>

          <div className="text-left lg:text-right">
            <div className="text-xs font-medium text-ink-muted">Value at risk</div>
            <div className="text-lg font-semibold text-warn-ink tabular-nums">
              ₹ {(item.totalFinancialLossINR / 100000).toFixed(2)} L
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={decisionTone(item.decisionStatus)}>
              {decisionLabel(item.decisionStatus)}
            </Badge>

            <div className="p-1 rounded-lg text-ink-muted hover:text-ink">
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-line bg-sunken p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-brand-ink flex items-center gap-1.5 border-b border-line pb-2">
                <Package className="w-3.5 h-3.5" />
                1. Stock and supply equation
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Physical stock (MB52):</span>
                  <span className="tabular-nums text-ink font-medium">
                    {item.currentPhysicalStock.toLocaleString()} {item.uom}
                  </span>
                </div>

                {item.reservedStock > 0 && (
                  <div className="flex justify-between text-warn-ink">
                    <span>Reserved for frozen:</span>
                    <span className="tabular-nums font-medium">
                      -{item.reservedStock.toLocaleString()} {item.uom}
                    </span>
                  </div>
                )}

                <div className="flex justify-between font-semibold border-t border-line pt-1">
                  <span className="text-ink">Free available stock:</span>
                  <span className="tabular-nums text-ink">
                    {item.availableFreeStock.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between text-ok-ink">
                  <span>PO promised inward:</span>
                  <span className="tabular-nums font-medium">
                    +{item.scheduledDeliveriesQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between font-semibold border-t border-line pt-1 text-ink">
                  <span>Total available supply:</span>
                  <span className="tabular-nums">
                    {item.totalAvailableSupply.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between text-ink-muted">
                  <span>Weekly gross demand:</span>
                  <span className="tabular-nums font-medium text-ink">
                    {item.totalGrossRequiredQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between font-semibold text-sm border-t border-danger pt-1.5 text-danger-ink">
                  <span>Net shortfall / deficit:</span>
                  <span className="tabular-nums">
                    -{item.netDeficitQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="text-xs text-ink-muted pt-1 flex items-center justify-between">
                  <span>Stock runout buffer:</span>
                  <span className="font-semibold text-warn-ink tabular-nums">
                    {item.coverageDays} days of production
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-warn-ink flex items-center gap-1.5 border-b border-line pb-2">
                <Truck className="w-3.5 h-3.5" />
                2. Procurement and vendor trace
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <div className="text-ink-muted text-xs">Primary vendor</div>
                  <div className="font-semibold text-ink">
                    {item.vendorName}{' '}
                    <span className="font-code text-ink-muted font-normal">
                      ({item.vendorCode})
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted flex items-center gap-1 mt-0.5">
                    <span>{item.vendorCity}</span> ·{' '}
                    <span className="tabular-nums">Lead time: {item.leadTimeDays}d</span>
                  </div>
                </div>

                <div className="border-t border-line pt-1.5">
                  <div className="text-ink-muted text-xs">Category buyer</div>
                  <div className="font-semibold text-ink flex items-center gap-1.5">
                    <User className="w-3 h-3 text-warn-ink" />
                    {item.buyerName}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-brand-ink font-medium mt-0.5">
                    <span className="flex items-center gap-1 tabular-nums">
                      <PhoneCall className="w-3 h-3" /> {item.buyerPhone}
                    </span>
                  </div>
                </div>

                <div className="border-t border-line pt-1.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Active PO commitments</span>
                    <Badge tone={item.deliveryStatusRating === 'NO_PO_ISSUED' ? 'danger' : 'info'}>
                      {deliveryLabel(item.deliveryStatusRating)}
                    </Badge>
                  </div>

                  {item.activeDeliverySchedules.length === 0 ? (
                    <Banner tone="danger">
                      No vendor delivery schedule committed in SAP for Week {selectedWeekNo}.
                    </Banner>
                  ) : (
                    <div className="space-y-1">
                      {item.activeDeliverySchedules.map((s) => (
                        <div
                          key={s.id}
                          className="p-1.5 rounded bg-sunken border border-line flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-code font-semibold text-ink">{s.poNumber}</span>
                            <span className="text-ink-muted ml-1.5 tabular-nums">
                              {s.expectedDeliveryDate.slice(5)}
                            </span>
                          </div>
                          <span className="tabular-nums font-semibold text-ok-ink">
                            +{s.promisedQty.toLocaleString()} {item.uom}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {onNavigateToVendorSchedule && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={ExternalLink}
                      className="w-full justify-center mt-1"
                      onClick={() => onNavigateToVendorSchedule(item.componentCode)}
                    >
                      Open vendor schedule manager
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-danger-ink flex items-center gap-1.5 border-b border-line pb-2">
                <Factory className="w-3.5 h-3.5" />
                3. Finished goods and line loss
              </div>

              <div className="space-y-2 text-xs">
                {item.impactedFGs.map((fg) => (
                  <div
                    key={fg.fgCode}
                    className="p-2.5 rounded-lg bg-sunken border border-line space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-ink truncate max-w-[150px]">
                        {fg.fgDescription}
                      </div>
                      <Badge tone="info">{fg.line}</Badge>
                    </div>

                    <div className="text-xs text-ink-muted flex items-center justify-between">
                      <span>OEM client:</span>
                      <span className="font-medium text-ink">{fg.customerName}</span>
                    </div>

                    <div className="text-xs text-ink-muted flex items-center justify-between">
                      <span>Gross week target:</span>
                      <span className="tabular-nums text-ink font-medium">
                        {fg.weekGrossTarget.toLocaleString()} units
                      </span>
                    </div>

                    <div className="text-xs text-ink-muted flex items-center justify-between">
                      <span>Max buildable (stock+deliv):</span>
                      <span className="tabular-nums text-ok-ink font-medium">
                        {fg.maxBuildableWithDeliveries.toLocaleString()} units
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-1 text-danger-ink font-semibold">
                      <span>Production loss:</span>
                      <span className="tabular-nums">
                        -{fg.productionLossUnits.toLocaleString()} units
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-warn-ink font-semibold text-xs">
                      <span>Revenue at risk:</span>
                      <span className="tabular-nums">
                        ₹ {(fg.financialLossINR / 100000).toFixed(2)} L
                      </span>
                    </div>

                    <div className="text-xs text-danger-ink bg-danger-tint p-1.5 rounded border border-line flex items-center gap-1 font-medium">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>Line stoppage: {fg.stoppageDayEstimate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-3.5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-ok-ink flex items-center gap-1.5 border-b border-line pb-2">
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  4. Root cause and action sign-off
                </div>

                <div className="p-2.5 rounded-lg bg-sunken border border-line space-y-1">
                  <div className="text-xs font-semibold text-ink-muted flex items-center gap-1">
                    <Info className="w-3 h-3 text-brand" />
                    Technical root cause
                  </div>
                  <p className="text-xs text-ink leading-relaxed">{item.rootCauseDescription}</p>
                </div>

                <div className="p-2.5 rounded-lg bg-ok-tint border border-line space-y-1">
                  <div className="text-xs font-semibold text-ok-ink flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    Recommended intervention
                  </div>
                  <div className="text-xs font-semibold text-ink">
                    {item.recommendedActions[0]?.title}
                  </div>
                  <p className="text-xs text-ink-muted">
                    {item.recommendedActions[0]?.description}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-line tabular-nums">
                    <span className="text-ink-muted">
                      Expedite cost: ₹{item.recommendedActions[0]?.costINR.toLocaleString()}
                    </span>
                    <span className="text-ok-ink font-semibold">
                      Saves: ₹
                      {(item.recommendedActions[0]?.financialValueSavedINR / 100000).toFixed(2)} L
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-2 space-y-2">
                <div className="text-xs font-semibold text-ink">Plant management decision</div>

                <Select
                  value={item.decisionStatus}
                  onChange={(e) =>
                    onUpdateDecision(item.componentCode, {
                      decisionStatus: e.target.value as any
                    })
                  }
                >
                  <option value="PENDING_EXECUTIVE_DECISION">Pending executive decision</option>
                  <option value="EXPEDITE_APPROVED">
                    Authorize dedicated air freight / hot-shot
                  </option>
                  <option value="STOCK_REALLOCATED">
                    Reallocate buffer stock from other line
                  </option>
                  <option value="SECOND_SOURCE_ACTIVATED">
                    Activate fast-track second source
                  </option>
                  <option value="LINE_RESCHEDULED">Reschedule assembly line to Shift 3</option>
                </Select>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-ink-muted text-xs block mb-1">Action owner</span>
                    <Input
                      type="text"
                      value={item.actionOwner || ''}
                      onChange={(e) =>
                        onUpdateDecision(item.componentCode, {
                          actionOwner: e.target.value
                        })
                      }
                      placeholder="e.g. Rajesh Kumar"
                    />
                  </div>
                  <div>
                    <span className="text-ink-muted text-xs block mb-1">Target date</span>
                    <Input
                      type="date"
                      value={item.targetResolutionDate || ''}
                      onChange={(e) =>
                        onUpdateDecision(item.componentCode, {
                          targetResolutionDate: e.target.value
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <span className="text-ink-muted text-xs block mb-1">
                    Management directives / notes
                  </span>
                  <Textarea
                    rows={2}
                    value={item.managementNotes || ''}
                    onChange={(e) =>
                      onUpdateDecision(item.componentCode, {
                        managementNotes: e.target.value
                      })
                    }
                    placeholder="Directives for supply chain and buyer..."
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-ok-ink font-medium pt-0.5">
                  <span className="flex items-center gap-1">
                    <Check className="w-3 h-3" /> Auto-saved in system
                  </span>
                  {onNavigateToCockpitFirstFg && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onNavigateToCockpitFirstFg(item.impactedFGs[0]?.fgCode)}
                    >
                      View in Monday cockpit →
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </Card>
  );
};
