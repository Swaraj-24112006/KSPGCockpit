import { ManagementCriticalLossItem } from '../../types';

export function buildFgLossChartData(criticalItems: ManagementCriticalLossItem[]) {
  const map = new Map<
    string,
    { fgName: string; customer: string; planned: number; buildable: number; lost: number }
  >();
  criticalItems.forEach((item) => {
    item.impactedFGs.forEach((fg) => {
      const existing = map.get(fg.fgCode) || {
        fgName: fg.fgDescription.split(' ')[0] + ' ' + (fg.fgDescription.split(' ')[1] || ''),
        customer: fg.customerName.split(' ')[0],
        planned: fg.weekGrossTarget,
        buildable: fg.maxBuildableWithDeliveries,
        lost: fg.productionLossUnits
      };
      if (fg.maxBuildableWithDeliveries < existing.buildable) {
        existing.buildable = fg.maxBuildableWithDeliveries;
        existing.lost = Math.max(0, existing.planned - existing.buildable);
      }
      map.set(fg.fgCode, existing);
    });
  });
  return Array.from(map.values());
}

export function buildCompLossChartData(criticalItems: ManagementCriticalLossItem[]) {
  return criticalItems.map((item) => ({
    name: item.componentCode,
    desc: item.componentDescription,
    lossLakhs: Math.round((item.totalFinancialLossINR / 100000) * 10) / 10,
    lostUnits: item.totalProductionLossFGUnits
  }));
}

export function exportManagementLossCsv(
  criticalItems: ManagementCriticalLossItem[],
  selectedMonth: string,
  weekLabel: string
) {
  const headers = [
    'Component Code',
    'Component Description',
    'Category',
    'Free Stock (MB52)',
    'Scheduled Inward (PO)',
    'Total Supply',
    'Gross Demand',
    'Net Shortfall',
    'Coverage Days',
    'Vendor Code',
    'Vendor Name',
    'Buyer Name',
    'Delivery Status',
    'Impacted FG Code',
    'Impacted FG Description',
    'OEM Customer',
    'Line',
    'Gross Week Target',
    'Max Buildable with Deliveries',
    'Production Loss Units',
    'Revenue Loss (INR)',
    'Stoppage Day & Shift',
    'Root Cause Diagnosis',
    'Management Decision',
    'Action Owner',
    'Target Date'
  ];

  const rows: string[][] = [];

  criticalItems.forEach((item) => {
    item.impactedFGs.forEach((fg) => {
      rows.push([
        `"${item.componentCode}"`,
        `"${item.componentDescription}"`,
        `"${item.categorySubtype}"`,
        item.availableFreeStock.toString(),
        item.scheduledDeliveriesQty.toString(),
        item.totalAvailableSupply.toString(),
        item.totalGrossRequiredQty.toString(),
        item.netDeficitQty.toString(),
        item.coverageDays.toString(),
        `"${item.vendorCode}"`,
        `"${item.vendorName}"`,
        `"${item.buyerName}"`,
        `"${item.deliveryStatusRating}"`,
        `"${fg.fgCode}"`,
        `"${fg.fgDescription}"`,
        `"${fg.customerName}"`,
        `"${fg.line}"`,
        fg.weekGrossTarget.toString(),
        fg.maxBuildableWithDeliveries.toString(),
        fg.productionLossUnits.toString(),
        fg.financialLossINR.toString(),
        `"${fg.stoppageDayEstimate}"`,
        `"${item.rootCauseDescription.replace(/"/g, '""')}"`,
        `"${item.decisionStatus}"`,
        `"${item.actionOwner || ''}"`,
        `"${item.targetResolutionDate || ''}"`
      ]);
    });
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Management_Critical_Items_Production_Loss_${selectedMonth}_${weekLabel.replace(/\s+/g, '_')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
