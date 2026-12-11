import React from 'react';
import { Building2, Users } from 'lucide-react';
import { Badge, Button, Card, Dialog, Table, Td, Th, Tr } from '../../../../ui';
import { RMWeeklyRequirementSummary } from '../../types';

interface WeeklyRMDetailModalProps {
  selectedComp: RMWeeklyRequirementSummary;
  onClose: () => void;
}

export const WeeklyRMDetailModal: React.FC<WeeklyRMDetailModalProps> = ({
  selectedComp,
  onClose
}) => {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      size="lg"
      title={selectedComp.componentDescription}
      footer={
        <Button type="button" variant="secondary" size="md" onClick={onClose}>
          Close details
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">
            <span className="font-code">{selectedComp.componentCode}</span>
          </Badge>
          <Badge tone="neutral">{selectedComp.category}</Badge>
        </div>

        <Card className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-sunken text-xs">
          <div>
            <div className="font-medium text-ink-muted mb-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-warn-ink shrink-0" />
              Assigned supply buyer
            </div>
            <div className="font-semibold text-ink text-sm">{selectedComp.buyerName}</div>
          </div>

          <div>
            <div className="font-medium text-ink-muted mb-1 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-brand shrink-0" />
              Supplier / vendor
            </div>
            <div className="font-semibold text-ink text-sm">
              {selectedComp.vendorName}{' '}
              <span className="font-code font-normal text-ink-muted">
                ({selectedComp.vendorCode})
              </span>
            </div>
            <div className="text-ink-muted mt-0.5 tabular-nums">
              Procurement lead time:{' '}
              <span className="font-semibold text-ink">{selectedComp.leadTimeDays} days</span>
            </div>
          </div>
        </Card>

        <div>
          <h4 className="text-xs font-semibold text-ink-muted mb-2">
            Parent finished goods (BOM multipliers)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedComp.usedInFGs.map((fg) => (
              <Card key={fg.fgCode} className="p-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-code font-semibold text-brand-ink">{fg.fgCode}</span>
                  <div className="text-xs text-ink-muted">{fg.fgDescription}</div>
                </div>
                <span className="font-semibold text-ink tabular-nums">
                  {fg.usagePerFG} / unit
                </span>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-ink-muted mb-2">
            Weekly requirements vs inward schedule
          </h4>
          <Table>
            <thead>
              <tr>
                <Th>Week bucket</Th>
                <Th numeric>Gross req</Th>
                <Th numeric>101 inward (MB51)</Th>
                <Th numeric>Projected stock</Th>
                <Th className="text-center">Status</Th>
              </tr>
            </thead>
            <tbody>
              {selectedComp.weeks.map((w) => (
                <Tr
                  key={w.weekId}
                  status={
                    w.status === 'SHORTAGE' ? 'danger' : w.status === 'WARNING' ? 'warn' : undefined
                  }
                >
                  <Td className="font-semibold text-ink">{w.weekLabel}</Td>
                  <Td numeric>{w.grossRequirement.toLocaleString()}</Td>
                  <Td numeric className="font-semibold text-ok-ink">
                    {w.actualInwardReceipt.toLocaleString()}
                  </Td>
                  <Td
                    numeric
                    className={`font-semibold ${
                      w.status === 'SHORTAGE' ? 'text-danger-ink' : 'text-ink'
                    }`}
                  >
                    {w.projectedStock.toLocaleString()}
                  </Td>
                  <Td className="text-center">
                    <Badge
                      tone={
                        w.status === 'SHORTAGE' ? 'danger' : w.status === 'WARNING' ? 'warn' : 'ok'
                      }
                    >
                      {w.status.charAt(0) + w.status.slice(1).toLowerCase()}
                    </Badge>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </Dialog>
  );
};
