import React from 'react';
import { History, ShieldAlert } from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Dialog,
  EmptyState,
  Table,
  Td,
  Th,
  Tr
} from '../../../../ui';
import { VendorDeliverySchedule } from '../../types';
import { VendorRiskData } from './supplyRiskUtils';

interface SupplyRiskDetailModalProps {
  vendor: VendorRiskData;
  onClose: () => void;
  onOpenDeliveryModal?: (componentCode: string, schedule?: VendorDeliverySchedule) => void;
  onOpenHistoryDrawer?: (filter?: {
    vendorName?: string;
    componentCode?: string;
    poNumber?: string;
    title?: string;
  }) => void;
  onOpenActionModal?: (vendorName: string, componentCode?: string) => void;
  onSelectVendorFilter?: (vendorNameOrCode: string | null) => void;
}

export const SupplyRiskDetailModal: React.FC<SupplyRiskDetailModalProps> = ({
  vendor,
  onClose,
  onOpenDeliveryModal,
  onOpenHistoryDrawer,
  onOpenActionModal,
  onSelectVendorFilter
}) => {
  const tierTone =
    vendor.riskTier === 'CRITICAL'
      ? 'danger'
      : vendor.riskTier === 'HIGH' || vendor.riskTier === 'MEDIUM'
      ? 'warn'
      : 'ok';

  const statusLabel = (s: string) => {
    const raw = s.replace(/_/g, ' ').toLowerCase();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <Dialog
      open={true}
      onClose={onClose}
      size="lg"
      title={`${vendor.vendorName} (${vendor.vendorCode})`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenHistoryDrawer && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={History}
                onClick={() => {
                  onClose();
                  onOpenHistoryDrawer({
                    vendorName: vendor.vendorName,
                    title: `Change history: ${vendor.vendorName}`
                  });
                }}
              >
                View change history
              </Button>
            )}

            {onOpenActionModal && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                icon={ShieldAlert}
                onClick={() => {
                  onClose();
                  onOpenActionModal(vendor.vendorName);
                }}
              >
                Escalate vendor issue
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSelectVendorFilter && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  onSelectVendorFilter(vendor.vendorName);
                  onClose();
                }}
              >
                Filter cockpit by vendor
              </Button>
            )}
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted tabular-nums">
            Buyer: <span className="font-semibold text-ink">{vendor.buyerName}</span> ·{' '}
            {vendor.totalSchedules} delivery commitment(s) · Risk score: {vendor.riskScore}/100
          </p>
          <Badge tone={tierTone}>
            {vendor.riskTier.charAt(0) + vendor.riskTier.slice(1).toLowerCase()} risk
          </Badge>
        </div>

        <Banner tone="warn" title="Primary risk factors and bottlenecks">
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            {vendor.riskReasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </Banner>

        <div className="space-y-2">
          <h4 className="font-semibold text-xs text-ink tabular-nums">
            Delivery commitments and PO schedule status ({vendor.allSchedules.length} lines)
          </h4>

          {vendor.allSchedules.length === 0 ? (
            <EmptyState
              title="No delivery commitments logged"
              body="No delivery commitments have been logged for this vendor yet."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>PO number</Th>
                  <Th>Component</Th>
                  <Th numeric>Promised qty</Th>
                  <Th className="text-center">Expected date</Th>
                  <Th className="text-center">Status</Th>
                  <Th>Carrier / notes</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {vendor.allSchedules.map((s) => {
                  const isOverdue =
                    s.deliveryStatus === 'DELAYED_AT_RISK' ||
                    s.deliveryStatus === 'CANCELLED' ||
                    s.deliveryStatus === 'CRITICAL_NO_PO' ||
                    s.delayDays > 0;

                  return (
                    <Tr key={s.id} status={isOverdue ? 'danger' : undefined}>
                      <Td className="font-code font-semibold text-ink">{s.poNumber}</Td>
                      <Td>
                        <div className="font-code font-semibold text-ink">{s.componentCode}</div>
                        <div className="text-xs text-ink-muted truncate max-w-[150px]">
                          {s.componentDescription}
                        </div>
                      </Td>
                      <Td numeric className="font-semibold text-ink">
                        {s.promisedQty.toLocaleString()}
                      </Td>
                      <Td className="text-center tabular-nums">
                        <div className={isOverdue ? 'text-danger-ink font-semibold' : 'text-ink'}>
                          {s.expectedDeliveryDate}
                        </div>
                        {isOverdue && s.delayDays > 0 && (
                          <div className="text-xs text-danger-ink font-semibold">
                            +{s.delayDays} days late
                          </div>
                        )}
                      </Td>
                      <Td className="text-center">
                        <Badge
                          tone={
                            s.deliveryStatus === 'CONFIRMED_ON_TRACK'
                              ? 'ok'
                              : s.deliveryStatus === 'IN_TRANSIT'
                              ? 'info'
                              : 'danger'
                          }
                        >
                          {statusLabel(s.deliveryStatus)}
                        </Badge>
                      </Td>
                      <Td className="text-ink-muted text-xs">
                        {s.carrierOrTracking && (
                          <div className="font-medium text-ink">{s.carrierOrTracking}</div>
                        )}
                        {s.notes && <div className="text-ink-muted text-xs">{s.notes}</div>}
                      </Td>
                      <Td className="text-right">
                        {onOpenDeliveryModal && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              onClose();
                              onOpenDeliveryModal(s.componentCode, s);
                            }}
                          >
                            Reschedule
                          </Button>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </div>
      </div>
    </Dialog>
  );
};
