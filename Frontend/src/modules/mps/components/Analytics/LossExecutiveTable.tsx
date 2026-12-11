import React from 'react';
import { Layers } from 'lucide-react';
import { Badge, Card } from '../../../../ui';
import { ManagementCriticalLossItem, WeekDefinition } from '../../types';

interface LossExecutiveTableProps {
  criticalItems: ManagementCriticalLossItem[];
  selectedWeek: WeekDefinition;
}

export const LossExecutiveTable: React.FC<LossExecutiveTableProps> = ({
  criticalItems,
  selectedWeek
}) => {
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

  return (
    <Card padding="none">
      <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-2 bg-sunken">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand shrink-0" />
          <h3 className="text-sm font-semibold text-ink">
            Executive traceability matrix: component deficit and production impact
          </h3>
        </div>
        <span className="text-xs text-ink-muted tabular-nums">
          Week {selectedWeek.weekNo} ({selectedWeek.startDate} to {selectedWeek.endDate})
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-sunken text-ink-muted font-medium border-b border-line">
              <th className="p-3">Component / Description</th>
              <th className="p-3 text-right">Free stock</th>
              <th className="p-3 text-right">Committed inward</th>
              <th className="p-3 text-right">Gross req</th>
              <th className="p-3 text-right text-danger-ink">Net deficit</th>
              <th className="p-3">Vendor / Buyer</th>
              <th className="p-3">Impacted finished good</th>
              <th className="p-3">OEM client</th>
              <th className="p-3 text-right text-danger-ink">Production loss</th>
              <th className="p-3 text-right text-warn-ink">Loss (₹ Lakhs)</th>
              <th className="p-3">Line stoppage</th>
              <th className="p-3">Management action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-ink">
            {criticalItems.map((item) =>
              item.impactedFGs.map((fg, idx) => (
                <tr key={`${item.id}-${fg.fgCode}`} className="hover:bg-sunken/60 transition-colors">
                  {idx === 0 ? (
                    <td className="p-3 align-top font-medium" rowSpan={item.impactedFGs.length}>
                      <div className="font-code text-ink font-semibold">{item.componentCode}</div>
                      <div className="text-ink-muted text-xs line-clamp-1">
                        {item.componentDescription}
                      </div>
                      <div className="mt-1">
                        <Badge tone="neutral">{item.categorySubtype}</Badge>
                      </div>
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 align-top text-right tabular-nums text-ink" rowSpan={item.impactedFGs.length}>
                      {item.availableFreeStock.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 align-top text-right tabular-nums text-ok-ink font-semibold" rowSpan={item.impactedFGs.length}>
                      +{item.scheduledDeliveriesQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 align-top text-right tabular-nums text-ink" rowSpan={item.impactedFGs.length}>
                      {item.totalGrossRequiredQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 align-top text-right tabular-nums font-semibold text-danger-ink" rowSpan={item.impactedFGs.length}>
                      -{item.netDeficitQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 align-top" rowSpan={item.impactedFGs.length}>
                      <div className="font-medium text-ink truncate max-w-[140px]">{item.vendorName}</div>
                      <div className="text-xs text-ink-muted truncate max-w-[140px]">{item.buyerName}</div>
                    </td>
                  ) : null}

                  <td className="p-3">
                    <div className="font-medium text-ink truncate max-w-[160px]">{fg.fgDescription}</div>
                    <div className="text-xs text-ink-muted">
                      <span className="font-code">{fg.fgCode}</span> · {fg.line}
                    </div>
                  </td>

                  <td className="p-3 font-medium text-ink">
                    {fg.customerName}
                  </td>

                  <td className="p-3 text-right tabular-nums font-semibold text-danger-ink">
                    -{fg.productionLossUnits.toLocaleString()} FGs
                  </td>

                  <td className="p-3 text-right tabular-nums font-semibold text-warn-ink">
                    ₹ {(fg.financialLossINR / 100000).toFixed(2)} L
                  </td>

                  <td className="p-3 text-danger-ink font-medium text-xs">
                    {fg.stoppageDayEstimate}
                  </td>

                  {idx === 0 ? (
                    <td className="p-3 align-top" rowSpan={item.impactedFGs.length}>
                      <Badge tone={decisionTone(item.decisionStatus)}>
                        {decisionLabel(item.decisionStatus)}
                      </Badge>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
