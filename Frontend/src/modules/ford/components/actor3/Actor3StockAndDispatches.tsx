import React from 'react';
import { PlusCircle, Printer } from 'lucide-react';
import { MotherBox, SisterConcernDispatchBatch } from '../../types';
import { Badge, Button, Card, Checkbox, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor3StockAndDispatchesProps {
  isGerman: boolean;
  t: Record<string, any>;
  availableSisterConcernBoxes: MotherBox[];
  selectedBoxIds: string[];
  setSelectedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  scDispatches: SisterConcernDispatchBatch[];
  boxes: MotherBox[];
  onToggleBoxSelection: (boxId: string) => void;
  onSelectAppendScDispatch: (dispatch: SisterConcernDispatchBatch) => void;
  onOpenPackingList: (dispatch: SisterConcernDispatchBatch) => void;
}

export const Actor3StockAndDispatches: React.FC<Actor3StockAndDispatchesProps> = ({
  isGerman,
  t,
  availableSisterConcernBoxes,
  selectedBoxIds,
  setSelectedBoxIds,
  scDispatches,
  boxes,
  onToggleBoxSelection,
  onSelectAppendScDispatch,
  onOpenPackingList
}) => (
  <div className="space-y-6">
    <Card className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">
              {isGerman ? 'Lagerbestand Schwestergesellschaft' : 'Sister concern inventory'}
            </h3>
            <Badge tone="warn">
              {availableSisterConcernBoxes.length} {isGerman ? 'Kisten' : 'boxes'}
            </Badge>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            {isGerman
              ? 'Aus dem Werk eingegangene Ware für deutsche & europäische Kunden'
              : 'Factory delivered goods staged for European OEM dispatches.'}
          </p>
        </div>

        {availableSisterConcernBoxes.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (selectedBoxIds.length === availableSisterConcernBoxes.length) setSelectedBoxIds([]);
              else setSelectedBoxIds(availableSisterConcernBoxes.map((b) => b.id));
            }}
          >
            {selectedBoxIds.length === availableSisterConcernBoxes.length
              ? (isGerman ? 'Alle abwählen' : 'Deselect all')
              : (isGerman ? `Alle auswählen (${availableSisterConcernBoxes.length})` : `Select all (${availableSisterConcernBoxes.length})`)}
          </Button>
        )}
      </div>

      {availableSisterConcernBoxes.length === 0 ? (
        <EmptyState title={t.actor3NoStockMsg} body={t.actor3NoStockSub} />
      ) : (
        <div className="max-h-72 overflow-y-auto rounded-lg border border-line">
          <Table>
            <thead>
              <tr>
                <Th className="w-10 text-center">{isGerman ? 'Auswahl' : 'Select'}</Th>
                <Th>{isGerman ? 'Mutterkisten-ID' : 'Mother box ID'}</Th>
                <Th>{isGerman ? 'Produktbezeichnung & Sachnr.' : 'Product & part no'}</Th>
                <Th className="text-center">{isGerman ? 'Menge' : 'Qty'}</Th>
                <Th>{isGerman ? 'Werksrechnung' : 'Factory ref'}</Th>
                <Th numeric>{isGerman ? 'Aktion' : 'Action'}</Th>
              </tr>
            </thead>
            <tbody>
              {availableSisterConcernBoxes.map((box) => {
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
                      {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                    </Td>
                    <Td className="font-code text-ink-muted whitespace-nowrap">
                      {box.factoryInvoiceNumber || 'INV-FACTORY'}
                    </Td>
                    <Td numeric className="whitespace-nowrap">
                      <span className={cx('text-xs font-semibold', isSelected ? 'text-danger-ink' : 'text-brand-ink')}>
                        {isSelected ? (isGerman ? 'Entfernen' : 'Remove') : (isGerman ? 'Auswählen' : 'Add box')}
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
          <h3 className="text-sm font-semibold text-ink">
            {isGerman ? 'Warenausgänge der Schwestergesellschaft' : 'Dispatches from sister concern'}
          </h3>
          <Badge tone="info">{scDispatches.length} logs</Badge>
        </div>
        <span className="text-xs text-ink-muted">
          {isGerman ? 'VDA 4912 / 4939 Archiv' : 'VDA audit trail'}
        </span>
      </div>

      {scDispatches.length === 0 ? (
        <EmptyState title={t.actor3NoDispatchesYet} />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>{isGerman ? 'Lieferschein-Nr.' : 'Delivery note #'}</Th>
              <Th>{isGerman ? 'Endkunde / Empfänger' : 'Final OEM customer'}</Th>
              <Th className="text-center">{isGerman ? 'Kisten' : 'Boxes'}</Th>
              <Th className="text-center">{isGerman ? 'Gesamtmenge' : 'Total units'}</Th>
              <Th>{isGerman ? 'Versanddatum' : 'Dispatch date'}</Th>
              <Th>{isGerman ? 'Spedition / LKW' : 'Vehicle'}</Th>
              <Th numeric>{isGerman ? 'Aktionen' : 'Actions'}</Th>
            </tr>
          </thead>
          <tbody>
            {scDispatches.map((disp) => (
              <Tr key={disp.id}>
                <Td className="font-code font-semibold text-ink whitespace-nowrap">{disp.scInvoiceNumber}</Td>
                <Td className="font-medium text-ink">{disp.finalCustomerName}</Td>
                <Td className="text-center font-semibold text-ink whitespace-nowrap tabular-nums">
                  {disp.boxIds.length} {isGerman ? 'Kisten' : 'bxs'}
                </Td>
                <Td className="text-center font-semibold text-brand-ink whitespace-nowrap tabular-nums">
                  {disp.boxIds.reduce((acc, id) => {
                    const b = boxes.find((bx) => bx.id === id);
                    return acc + (b ? b.itemSerials.length : 0);
                  }, 0)}{' '}
                  {isGerman ? 'Stk.' : 'pcs'}
                </Td>
                <Td className="text-ink-muted whitespace-nowrap">{disp.dispatchDate}</Td>
                <Td className="font-code text-xs text-ink-muted whitespace-nowrap">
                  {disp.vehicleNumber || (isGerman ? 'Spedition Schenker' : 'Standard')}
                </Td>
                <Td numeric className="whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={PlusCircle}
                      onClick={() => onSelectAppendScDispatch(disp)}
                      title={isGerman ? 'Weitere Kisten zu diesem Lieferschein hinzufügen' : 'Add more boxes to this delivery note'}
                    >
                      {isGerman ? 'Kisten' : 'Add boxes'}
                    </Button>
                    <Button variant="secondary" size="sm" icon={Printer} onClick={() => onOpenPackingList(disp)}>
                      {t.actor3ViewPackingListBtn}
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
