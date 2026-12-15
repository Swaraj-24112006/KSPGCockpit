import React from 'react';
import { Badge, Button, Dialog, Table, Td, Th, Tr } from '../../../../ui';
import { CommonPartSummary } from './mondayReviewModels';

interface MondayReviewCommonPartsModalProps {
  isOpen: boolean;
  onClose: () => void;
  commonPartsList: CommonPartSummary[];
}

export const MondayReviewCommonPartsModal: React.FC<MondayReviewCommonPartsModalProps> = ({
  isOpen,
  onClose,
  commonPartsList
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="lg"
      title="Common shared parts and stock allocation matrix"
      footer={
        <Button type="button" variant="secondary" size="md" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-ink-muted">
          When an FG plan is frozen, the required quantity of shared common components is locked and deducted from the unrestricted pool for other lines.
        </p>

        <Table>
          <thead>
            <tr>
              <Th>Part code and description</Th>
              <Th numeric className="w-28">Total stock</Th>
              <Th>Shared across finished goods</Th>
              <Th>Active frozen reservations</Th>
              <Th numeric className="w-32 bg-sunken font-semibold">Unreserved stock</Th>
            </tr>
          </thead>
          <tbody>
            {commonPartsList.map((cp) => {
              const totalReserved = cp.reservations.reduce((sum, r) => sum + r.reservedQty, 0);
              const unreserved = Math.max(0, cp.totalStock - totalReserved);

              return (
                <Tr key={cp.componentCode}>
                  <Td>
                    <div className="font-code font-semibold text-ink">{cp.componentCode}</div>
                    <div className="text-ink-muted text-xs">{cp.componentDescription}</div>
                  </Td>

                  <Td numeric className="text-ink">
                    {cp.totalStock.toLocaleString()} {cp.uom}
                  </Td>

                  <Td className="text-xs text-ink-muted">
                    <div className="space-y-0.5">
                      {cp.sharedInFGs.map((fg) => (
                        <div
                          key={fg.fgCode}
                          className="truncate max-w-[200px]"
                          title={fg.fgDescription}
                        >
                          · <span className="font-code font-semibold text-ink">{fg.fgCode}</span>{' '}
                          <span className="tabular-nums">
                            ({fg.usagePerFG} {cp.uom}/FG)
                          </span>
                        </div>
                      ))}
                    </div>
                  </Td>

                  <Td className="text-xs">
                    {cp.reservations.length === 0 ? (
                      <span className="text-ink-faint">No frozen reservations</span>
                    ) : (
                      <div className="space-y-1">
                        {cp.reservations.map((r) => (
                          <Badge key={r.fgCode} tone="ok">
                            <span className="font-code">{r.fgCode}</span>:{' '}
                            <span className="font-semibold tabular-nums ml-1">
                              {r.reservedQty.toLocaleString()} {cp.uom}
                            </span>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </Td>

                  <Td numeric className="font-semibold text-ink bg-sunken">
                    {unreserved.toLocaleString()} {cp.uom}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </div>
    </Dialog>
  );
};
