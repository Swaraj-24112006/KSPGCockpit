import React from 'react';
import { Stat } from '../../../../ui';
import { VendorDeliverySchedule, WeekDefinition } from '../../types';

interface VendorScheduleKpiStripProps {
  summaryMetrics: {
    totalComponents: number;
    commonPartsCount: number;
    shortagesCount: number;
    totalGrossReq: number;
    totalInwardPromised: number;
    totalDeficitQty: number;
  };
  scopeMode: 'WEEK' | 'MONTH';
  activeWeek?: WeekDefinition;
  vendorDeliverySchedules: VendorDeliverySchedule[];
}

export const VendorScheduleKpiStrip: React.FC<VendorScheduleKpiStripProps> = ({
  summaryMetrics,
  scopeMode,
  activeWeek,
  vendorDeliverySchedules
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      <Stat
        label="Total components"
        value={`${summaryMetrics.totalComponents} items`}
        hint="Across all finished goods"
      />

      <Stat
        label="Common parts (multi-FG)"
        value={`${summaryMetrics.commonPartsCount} shared`}
        hint="Shared in multiple FGs"
      />

      <Stat
        label={
          scopeMode === 'WEEK'
            ? `Gross req (${activeWeek?.weekLabel})`
            : 'Total month gross req'
        }
        value={summaryMetrics.totalGrossReq.toLocaleString()}
        hint="Production requirement"
      />

      <Stat
        label="Scheduled inward"
        value={`+${summaryMetrics.totalInwardPromised.toLocaleString()}`}
        tone="ok"
        hint="Promised by vendors"
      />

      <Stat
        label="Deficit / shortages"
        value={`${summaryMetrics.shortagesCount} ${
          summaryMetrics.shortagesCount === 1 ? 'part' : 'parts'
        }`}
        tone={summaryMetrics.shortagesCount > 0 ? 'danger' : 'ok'}
        hint={
          summaryMetrics.shortagesCount > 0
            ? `-${summaryMetrics.totalDeficitQty.toLocaleString()} units net gap`
            : '100% adequate coverage'
        }
      />

      <Stat
        label="Active PO schedules"
        value={`${
          vendorDeliverySchedules.filter((s) => s.deliveryStatus !== 'CANCELLED').length
        } batches`}
        hint="Tracked in system"
      />
    </div>
  );
};
