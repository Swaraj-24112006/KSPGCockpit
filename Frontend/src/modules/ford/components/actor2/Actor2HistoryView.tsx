import React from 'react';
import { Filter, Plus, Printer, Table as TableIcon } from 'lucide-react';
import { BOX_STATUS_CONFIG, DispatchBatch, MotherBox } from '../../types';
import { Badge, Button, Card, EmptyState, Input, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor2HistoryViewProps {
  isGerman: boolean;
  boxes: MotherBox[];
  filteredBoxes: MotherBox[];
  dispatches: DispatchBatch[];
  searchFilter: string;
  setSearchFilter: (val: string) => void;
  statusFilter: 'ALL' | 'IN_WAREHOUSE' | 'IN_TRANSIT' | 'DELIVERED';
  setStatusFilter: (val: 'ALL' | 'IN_WAREHOUSE' | 'IN_TRANSIT' | 'DELIVERED') => void;
  inWarehouseCount: number;
  sisterConcernCount: number;
  deliveredCount: number;
  selectedBoxIds: string[];
  setSelectedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  onSwitchToCreation: () => void;
  onOpenPackingList: (dispatch: DispatchBatch) => void;
}

export const Actor2HistoryView: React.FC<Actor2HistoryViewProps> = ({
  isGerman,
  boxes,
  filteredBoxes,
  dispatches,
  searchFilter,
  setSearchFilter,
  statusFilter,
  setStatusFilter,
  inWarehouseCount,
  sisterConcernCount,
  deliveredCount,
  selectedBoxIds,
  setSelectedBoxIds,
  onSwitchToCreation,
  onOpenPackingList
}) => {
  const pillBtn = (id: 'ALL' | 'IN_WAREHOUSE' | 'IN_TRANSIT' | 'DELIVERED', label: string, dotClass?: string) => (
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
      {dotClass && <span className={cx('w-2 h-2 rounded-full', dotClass)} aria-hidden="true" />}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <TableIcon className="w-4 h-4 text-brand" />
            <span>{isGerman ? 'Status-basierte Tabellenansicht' : 'Status-based tabular traceability view'}</span>
          </h3>

          <div className="w-full md:w-72">
            <Input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search box ID, invoice, part #..."
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap border-t border-line pt-3">
          <span className="text-xs font-medium text-ink-muted mr-1 inline-flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter status:</span>
          </span>

          {pillBtn('ALL', `All boxes (${boxes.length})`)}
          {pillBtn('IN_WAREHOUSE', `In warehouse (${inWarehouseCount})`, 'bg-ok')}
          {pillBtn('IN_TRANSIT', `Intransit / sister concern (${sisterConcernCount})`, 'bg-warn')}
          {pillBtn('DELIVERED', `Delivered / final customer (${deliveredCount})`, 'bg-brand')}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">Mother boxes traceability register</h3>
            <Badge tone="info">{filteredBoxes.length} boxes listed</Badge>
          </div>

          <Button variant="primary" size="sm" icon={Plus} onClick={onSwitchToCreation}>
            New dispatch batch
          </Button>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>Box QR ID</Th>
              <Th>Part details</Th>
              <Th className="text-center">Items</Th>
              <Th>Pack date</Th>
              <Th>Current status</Th>
              <Th>Current location</Th>
              <Th>Invoice / challan</Th>
              <Th>Recipient</Th>
              <Th numeric>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {filteredBoxes.length === 0 ? (
              <TableEmpty colSpan={9}>
                <EmptyState title="No boxes match the selected status filter" />
              </TableEmpty>
            ) : (
              filteredBoxes.map((box) => {
                const statusConf = BOX_STATUS_CONFIG[box.status];
                return (
                  <Tr key={box.id}>
                    <Td className="font-code font-semibold text-ink whitespace-nowrap">{box.id}</Td>
                    <Td>
                      <div className="font-medium text-ink">{box.productName}</div>
                      <div className="text-xs font-code text-ink-muted">PN: {box.partNumber}</div>
                    </Td>
                    <Td className="text-center font-semibold text-ink whitespace-nowrap tabular-nums">
                      {box.itemSerials.length} / {box.boxCapacity}
                    </Td>
                    <Td className="text-ink-muted whitespace-nowrap">{box.productionDate}</Td>
                    <Td className="whitespace-nowrap">
                      <Badge tone={statusConf.tone} dot>{statusConf.labelEn}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-xs">
                      {box.status === 'PACKED_IN_STOCK' ? (
                        <span className="text-ok-ink font-medium">Takwe Warehouse</span>
                      ) : box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN' ? (
                        <span className="text-warn-ink font-medium">Intransit / Sister Concern Warehouse</span>
                      ) : (
                        <span className="text-brand-ink font-medium">Delivered to customer</span>
                      )}
                    </Td>
                    <Td className="font-code font-medium text-ink whitespace-nowrap">
                      {box.factoryInvoiceNumber || <span className="text-ink-muted">Unassigned</span>}
                    </Td>
                    <Td className="text-ink-muted whitespace-nowrap">
                      {box.initialRecipientName || 'Takwe Stock'}
                    </Td>
                    <Td numeric className="whitespace-nowrap">
                      {box.status === 'PACKED_IN_STOCK' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            onSwitchToCreation();
                            if (!selectedBoxIds.includes(box.id)) {
                              setSelectedBoxIds((prev) => [...prev, box.id]);
                            }
                          }}
                        >
                          Dispatch
                        </Button>
                      ) : (
                        <span className="text-xs text-ink-muted">Dispatched</span>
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
            <h3 className="text-sm font-semibold text-ink">Dispatch batches &amp; SAP marriage history</h3>
            <Badge tone="info">{dispatches.length} batches</Badge>
          </div>
        </div>

        {dispatches.length === 0 ? (
          <EmptyState title="No dispatch batches logged yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Invoice / challan #</Th>
                <Th>Consignee</Th>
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
                    <Badge tone={disp.dispatchType === 'DIRECT_SALE' ? 'info' : 'warn'}>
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
                    <Button variant="secondary" size="sm" icon={Printer} onClick={() => onOpenPackingList(disp)}>
                      Packing list
                    </Button>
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
