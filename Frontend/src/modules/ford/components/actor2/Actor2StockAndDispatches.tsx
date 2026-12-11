import React from 'react';
import { PackagePlus, PlusCircle, Printer } from 'lucide-react';
import { DispatchBatch, MotherBox } from '../../types';
import { Badge, Button, Card, Checkbox, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor2StockAndDispatchesProps {
  readyBoxes: MotherBox[];
  selectedBoxIds: string[];
  setSelectedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  dispatches: DispatchBatch[];
  boxes: MotherBox[];
  onToggleBoxSelection: (boxId: string) => void;
  onOpenQuickPack: () => void;
  onSelectAppendDispatch: (dispatch: DispatchBatch) => void;
  onOpenPackingList: (dispatch: DispatchBatch) => void;
}

export const Actor2StockAndDispatches: React.FC<Actor2StockAndDispatchesProps> = ({
  readyBoxes,
  selectedBoxIds,
  setSelectedBoxIds,
  dispatches,
  boxes,
  onToggleBoxSelection,
  onOpenQuickPack,
  onSelectAppendDispatch,
  onOpenPackingList
}) => (
  <div className="space-y-6">
    <Card className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">Ready in factory stock</h3>
          <Badge tone="warn">{readyBoxes.length} available</Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" icon={PackagePlus} onClick={onOpenQuickPack} title="Pack a new mother box on the fly">
            Quick pack box
          </Button>

          {readyBoxes.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (selectedBoxIds.length === readyBoxes.length) setSelectedBoxIds([]);
                else setSelectedBoxIds(readyBoxes.map((b) => b.id));
              }}
            >
              {selectedBoxIds.length === readyBoxes.length ? 'Deselect all' : `Select all (${readyBoxes.length})`}
            </Button>
          )}
        </div>
      </div>

      {readyBoxes.length === 0 ? (
        <EmptyState
          title="No boxes currently in factory stock"
          body="Pack a new finished goods box now without switching stations."
          action={
            <Button variant="primary" size="sm" icon={PackagePlus} onClick={onOpenQuickPack}>
              Pack new mother box
            </Button>
          }
        />
      ) : (
        <div className="max-h-72 overflow-y-auto rounded-lg border border-line">
          <Table>
            <thead>
              <tr>
                <Th className="w-10 text-center">Select</Th>
                <Th>Mother box QR ID</Th>
                <Th>Product name &amp; part no</Th>
                <Th className="text-center">Qty</Th>
                <Th>Packed date</Th>
                <Th numeric>Action</Th>
              </tr>
            </thead>
            <tbody>
              {readyBoxes.map((box) => {
                const isSelected = selectedBoxIds.includes(box.id);
                return (
                  <Tr
                    key={box.id}
                    onClick={() => onToggleBoxSelection(box.id)}
                    className={cx('cursor-pointer', isSelected && 'bg-brand-tint/40')}
                  >
                    <Td className="text-center" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onChange={() => onToggleBoxSelection(box.id)}
                        aria-label={`Select ${box.id}`}
                      />
                    </Td>
                    <Td className="font-code font-semibold text-ink whitespace-nowrap">{box.id}</Td>
                    <Td>
                      <div className="font-medium text-ink">{box.productName}</div>
                      <div className="text-xs text-ink-muted font-code">{box.partNumber}</div>
                    </Td>
                    <Td className="text-center font-semibold text-ink whitespace-nowrap tabular-nums">
                      {box.itemSerials.length} pcs
                    </Td>
                    <Td className="text-ink-muted whitespace-nowrap">{box.productionDate}</Td>
                    <Td numeric className="whitespace-nowrap">
                      <span className={cx('text-xs font-semibold', isSelected ? 'text-danger-ink' : 'text-brand-ink')}>
                        {isSelected ? 'Remove' : 'Add box'}
                      </span>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}
    </Card>

    <Card className="space-y-3">
      <div className="flex items-center justify-between border-b border-line pb-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">Recent factory dispatches</h3>
          <Badge tone="info">{dispatches.length} logs</Badge>
        </div>
      </div>

      {dispatches.length === 0 ? (
        <EmptyState title="No factory dispatches created yet" />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Invoice / challan #</Th>
              <Th>Customer / consignee</Th>
              <Th>Dispatch nature</Th>
              <Th className="text-center">Boxes</Th>
              <Th className="text-center">Total units</Th>
              <Th>Date</Th>
              <Th>Vehicle #</Th>
              <Th numeric>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {dispatches.map((disp) => (
              <Tr key={disp.id}>
                <Td className="font-code font-semibold text-ink whitespace-nowrap">{disp.invoiceNumber}</Td>
                <Td className="font-medium text-ink">{disp.customerName}</Td>
                <Td className="whitespace-nowrap">
                  <Badge tone={disp.dispatchType === 'DIRECT_SALE' ? 'ok' : 'warn'}>
                    {disp.dispatchType === 'DIRECT_SALE' ? 'Direct OEM sale' : 'Sister concern hub'}
                  </Badge>
                </Td>
                <Td className="text-center font-semibold text-ink whitespace-nowrap tabular-nums">
                  {disp.boxIds.length} bxs
                </Td>
                <Td className="text-center font-semibold text-brand-ink whitespace-nowrap tabular-nums">
                  {disp.boxIds.reduce((acc, id) => {
                    const b = boxes.find((bx) => bx.id === id);
                    return acc + (b ? b.itemSerials.length : 0);
                  }, 0)}{' '}
                  pcs
                </Td>
                <Td className="text-ink-muted whitespace-nowrap">{disp.dispatchDate}</Td>
                <Td className="font-code text-xs text-ink-muted whitespace-nowrap">
                  {disp.vehicleNumber || 'Standard freight'}
                </Td>
                <Td numeric className="whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={PlusCircle}
                      onClick={() => onSelectAppendDispatch(disp)}
                      title="Append additional boxes to this dispatch invoice"
                    >
                      Add boxes
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Printer}
                      onClick={() => onOpenPackingList(disp)}
                    >
                      Packing list
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  </div>
);
