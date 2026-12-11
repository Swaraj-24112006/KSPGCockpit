import React from 'react';
import {
  Building2,
  CheckCircle2,
  Filter,
  PlusCircle,
  Printer,
  Send,
  Table as TableIcon
} from 'lucide-react';
import { BOX_STATUS_CONFIG, MotherBox, SisterConcernDispatchBatch } from '../../types';
import { Badge, Button, Card, EmptyState, Input, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor3HistoryViewProps {
  isGerman: boolean;
  t: Record<string, any>;
  displayBoxes: MotherBox[];
  filteredBoxes: MotherBox[];
  availableSisterConcernBoxes: MotherBox[];
  scDeliveredBoxes: MotherBox[];
  scDispatches: SisterConcernDispatchBatch[];
  boxes: MotherBox[];
  searchFilter: string;
  setSearchFilter: (val: string) => void;
  statusFilter: 'ALL' | 'IN_WAREHOUSE' | 'DELIVERED';
  setStatusFilter: (val: 'ALL' | 'IN_WAREHOUSE' | 'DELIVERED') => void;
  selectedBoxIds: string[];
  setSelectedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  onSwitchToCreation: () => void;
  onSelectAppendScDispatch: (dispatch: SisterConcernDispatchBatch) => void;
  onOpenPackingList: (dispatch: SisterConcernDispatchBatch) => void;
}

export const Actor3HistoryView: React.FC<Actor3HistoryViewProps> = ({
  isGerman,
  t,
  displayBoxes,
  filteredBoxes,
  availableSisterConcernBoxes,
  scDeliveredBoxes,
  scDispatches,
  boxes,
  searchFilter,
  setSearchFilter,
  statusFilter,
  setStatusFilter,
  selectedBoxIds,
  setSelectedBoxIds,
  onSwitchToCreation,
  onSelectAppendScDispatch,
  onOpenPackingList
}) => {
  const pillBtn = (id: 'ALL' | 'IN_WAREHOUSE' | 'DELIVERED', label: string, count: number, icon?: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setStatusFilter(id)}
      className={cx(
        'px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer',
        statusFilter === id
          ? 'bg-brand-tint border-brand/30 text-brand-ink font-semibold'
          : 'bg-surface border-line text-ink-muted hover:bg-sunken hover:text-ink'
      )}
    >
      {icon}
      <span>{label}</span>
      <Badge tone={statusFilter === id ? 'info' : 'neutral'}>{count}</Badge>
    </button>
  );

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <TableIcon className="w-4 h-4 text-brand" />
              <span>
                {isGerman
                  ? 'Status-Register der Schwestergesellschaft'
                  : 'Sister concern status register'}
              </span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {isGerman
                ? 'Lückenlose Übersicht nach Status: Im Transit → Im Lager der Schwestergesellschaft → Beim Kunden'
                : 'End-to-end status progression: In transit → In warehouse of sister concern → Delivered to customer'}
            </p>
          </div>

          <div className="w-full md:w-72">
            <Input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder={isGerman ? 'Kisten-ID, Sachnr., Rechnung...' : 'Search box ID, part, invoice...'}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line text-xs">
          <span className="text-ink-muted font-medium mr-1 inline-flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>{isGerman ? 'Status-Filter:' : 'Filter status:'}</span>
          </span>

          {pillBtn('ALL', isGerman ? 'Alle Kisten' : 'All boxes', displayBoxes.length)}
          {pillBtn(
            'IN_WAREHOUSE',
            isGerman ? 'Intransit / Lager Schwestergesellschaft' : 'Intransit / Sister concern warehouse',
            availableSisterConcernBoxes.length,
            <Building2 className="w-3.5 h-3.5" />
          )}
          {pillBtn(
            'DELIVERED',
            isGerman ? 'Im Transit / Beim Kunden' : 'In transit / delivered to customer',
            scDeliveredBoxes.length,
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="text-xs font-semibold text-ink">
          {isGerman ? 'Mutterkisten-Register nach aktuellem Status' : 'Mother box register by status'}{' '}
          <span className="font-normal text-ink-muted">
            ({filteredBoxes.length} {filteredBoxes.length === 1 ? 'box' : 'boxes'} {isGerman ? 'gefunden' : 'found'})
          </span>
        </div>

        <Table>
          <thead>
            <tr>
              <Th className="w-10 text-center">#</Th>
              <Th>{isGerman ? 'Mutterkisten-ID' : 'Mother box ID'}</Th>
              <Th>{isGerman ? 'Produkt & Sachnr.' : 'Product & part no'}</Th>
              <Th className="text-center">{isGerman ? 'Menge' : 'Qty'}</Th>
              <Th>{isGerman ? 'Aktueller Status' : 'Current status'}</Th>
              <Th>{isGerman ? 'Standort' : 'Location'}</Th>
              <Th>{isGerman ? 'Werksrechnung' : 'Factory SAP ref'}</Th>
              <Th numeric>{isGerman ? 'Aktion' : 'Action'}</Th>
            </tr>
          </thead>
          <tbody>
            {filteredBoxes.length === 0 ? (
              <TableEmpty colSpan={8}>
                <EmptyState
                  title={isGerman ? 'Keine Kisten für diesen Status-Filter gefunden' : 'No boxes found for this status filter'}
                  body={
                    isGerman
                      ? 'Wählen Sie einen anderen Filter oder scannen Sie Ware aus dem Werk ein.'
                      : 'Select a different filter or scan goods arriving from the factory.'
                  }
                />
              </TableEmpty>
            ) : (
              filteredBoxes.map((box, index) => {
                const cfg = BOX_STATUS_CONFIG[box.status];
                return (
                  <Tr key={box.id}>
                    <Td className="text-center text-ink-muted tabular-nums">{index + 1}</Td>
                    <Td className="font-code font-semibold text-ink whitespace-nowrap">{box.id}</Td>
                    <Td>
                      <div className="font-medium text-ink">{box.productName}</div>
                      <div className="text-xs text-ink-muted font-code">{box.partNumber}</div>
                    </Td>
                    <Td className="text-center font-semibold text-ink whitespace-nowrap tabular-nums">
                      {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Badge tone={cfg.tone} dot>{isGerman ? cfg.labelDe : cfg.labelEn}</Badge>
                    </Td>
                    <Td className="text-xs whitespace-nowrap">
                      {(box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN') && (
                        <span className="text-warn-ink font-medium inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          <span>{isGerman ? 'Intransit / Lager Schwestergesellschaft' : 'Intransit / Sister Concern Warehouse'}</span>
                        </span>
                      )}
                      {box.status === 'DISPATCHED_FINAL_CUSTOMER' && (
                        <span className="text-ok-ink font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isGerman ? 'Zugestellt / Beim Endkunden' : 'Delivered to final OEM'}</span>
                        </span>
                      )}
                      {box.status === 'PACKED_IN_STOCK' && (
                        <span className="text-brand-ink font-medium">Takwe Factory Warehouse</span>
                      )}
                      {box.status === 'DISPATCHED_DIRECT' && (
                        <span className="text-brand-ink font-medium">Direct customer transit</span>
                      )}
                    </Td>
                    <Td className="font-code text-xs text-ink-muted whitespace-nowrap">
                      {box.factoryInvoiceNumber || '—'}
                    </Td>
                    <Td numeric className="whitespace-nowrap">
                      {(box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN') && (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Send}
                          onClick={() => {
                            onSwitchToCreation();
                            if (!selectedBoxIds.includes(box.id)) {
                              setSelectedBoxIds((prev) => [...prev, box.id]);
                            }
                          }}
                        >
                          {isGerman ? 'Zum Kunden versenden' : 'Dispatch to customer'}
                        </Button>
                      )}
                      {box.status === 'DISPATCHED_FINAL_CUSTOMER' && (
                        <Badge tone="ok">{isGerman ? 'Erledigt' : 'Dispatched'}</Badge>
                      )}
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">
              {isGerman ? 'Archiv der Warenausgänge (Lieferscheine)' : 'Sister concern dispatch delivery notes'}
            </h3>
            <Badge tone="info">{scDispatches.length} logs</Badge>
          </div>
          <span className="text-xs text-ink-muted">
            {isGerman ? 'VDA 4912 / 4939' : 'VDA delivery records'}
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
};
