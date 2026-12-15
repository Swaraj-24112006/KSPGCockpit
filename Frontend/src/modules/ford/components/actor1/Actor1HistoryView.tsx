import React from 'react';
import {
  Building2,
  CheckCircle2,
  Plus,
  Printer,
  Tag,
  Warehouse
} from 'lucide-react';
import { BoxStatus, MotherBox } from '../../types';
import { Button, Card, EmptyState, Input, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor1HistoryViewProps {
  boxes: MotherBox[];
  filteredBoxes: MotherBox[];
  statusFilter: 'ALL' | 'IN_WAREHOUSE' | 'SISTER_CONCERN' | 'DELIVERED';
  setStatusFilter: (status: 'ALL' | 'IN_WAREHOUSE' | 'SISTER_CONCERN' | 'DELIVERED') => void;
  tableSearchTerm: string;
  setTableSearchTerm: (term: string) => void;
  statusCounts: {
    all: number;
    inWarehouse: number;
    sisterConcern: number;
    delivered: number;
  };
  onNewPack: () => void;
  onOpenLabels: (box: MotherBox, tab: 'mother' | 'serials') => void;
  renderStatusBadge: (status: BoxStatus) => React.ReactNode;
}

export const Actor1HistoryView: React.FC<Actor1HistoryViewProps> = ({
  boxes,
  filteredBoxes,
  statusFilter,
  setStatusFilter,
  tableSearchTerm,
  setTableSearchTerm,
  statusCounts,
  onNewPack,
  onOpenLabels,
  renderStatusBadge
}) => {
  const filterBtn = (
    id: 'ALL' | 'IN_WAREHOUSE' | 'SISTER_CONCERN' | 'DELIVERED',
    label: string,
    icon?: React.ReactNode
  ) => (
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
    </button>
  );

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <h3 className="text-sm font-semibold text-ink">
            Master box inventory &amp; lifecycle register
          </h3>

          <Button variant="primary" size="sm" icon={Plus} onClick={onNewPack}>
            Pack new box
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterBtn('ALL', `All boxes (${statusCounts.all})`)}
          {filterBtn('IN_WAREHOUSE', `In warehouse (${statusCounts.inWarehouse})`, <Warehouse className="w-3.5 h-3.5" />)}
          {filterBtn('SISTER_CONCERN', `Intransit / Sister concern (${statusCounts.sisterConcern})`, <Building2 className="w-3.5 h-3.5" />)}
          {filterBtn('DELIVERED', `In transit / delivered (${statusCounts.delivered})`, <CheckCircle2 className="w-3.5 h-3.5" />)}
        </div>

        <Input
          type="text"
          value={tableSearchTerm}
          onChange={(e) => setTableSearchTerm(e.target.value)}
          placeholder="Search by box ID, product name, part #, invoice #, or serial number..."
        />
      </Card>

      <Table>
        <thead>
          <tr>
            <Th>Mother box QR ID</Th>
            <Th>Product name &amp; part no</Th>
            <Th className="text-center">Packed units</Th>
            <Th>Production date</Th>
            <Th>Packaging shift</Th>
            <Th className="text-center">Workflow status</Th>
            <Th>Recipient / invoice</Th>
            <Th numeric>Print actions</Th>
          </tr>
        </thead>
        <tbody>
          {filteredBoxes.length === 0 ? (
            <TableEmpty colSpan={8}>
              <EmptyState title="No boxes found matching this status" action={<Button size="sm" variant="primary" onClick={onNewPack}>Pack new box</Button>} />
            </TableEmpty>
          ) : (
            filteredBoxes.map((box) => (
              <Tr
                key={box.id}
                status={
                  box.status === 'PACKED_IN_STOCK'
                    ? 'ok'
                    : box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN'
                    ? 'warn'
                    : undefined
                }
              >
                <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">
                  {box.id}
                </Td>
                <Td>
                  <div className="font-semibold text-ink">{box.productName}</div>
                  <div className="text-xs text-ink-muted font-code">{box.partNumber}</div>
                </Td>
                <Td className="text-center whitespace-nowrap tabular-nums">
                  <span className="font-semibold text-ink">{box.itemSerials.length}</span>
                  <span className="text-ink-muted"> / {box.boxCapacity} pcs</span>
                </Td>
                <Td className="text-ink whitespace-nowrap">{box.productionDate}</Td>
                <Td className="text-ink-muted whitespace-nowrap">
                  <div>{box.packedBy || 'Line Operator'}</div>
                  <div className="text-xs text-ink-muted">{box.productionShift}</div>
                </Td>
                <Td className="text-center whitespace-nowrap">
                  {renderStatusBadge(box.status)}
                </Td>
                <Td className="text-ink-muted whitespace-nowrap">
                  {box.initialRecipientName ? (
                    <div>
                      <div className="font-medium text-ink truncate max-w-[150px]">
                        {box.initialRecipientName}
                      </div>
                      <div className="text-xs font-code text-brand-ink">
                        {box.factoryInvoiceNumber || 'Direct transfer'}
                      </div>
                    </div>
                  ) : (
                    <span className="text-ink-muted">In factory stock</span>
                  )}
                </Td>
                <Td numeric className="whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Tag}
                      onClick={() => onOpenLabels(box, 'serials')}
                      title="Print individual unit serial stickers"
                    >
                      Serials
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Printer}
                      onClick={() => onOpenLabels(box, 'mother')}
                      title="Print carton exterior & interior labels"
                    >
                      Mother label
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>

      <div className="px-3 py-2 bg-sunken border border-line rounded-md flex items-center justify-between text-xs text-ink-muted">
        <span>
          Showing <strong className="font-semibold text-ink">{filteredBoxes.length}</strong> of{' '}
          <strong className="font-semibold text-ink">{boxes.length}</strong> total mother boxes
        </span>
        <span>Takwe Plant Packaging Bay 1</span>
      </div>
    </div>
  );
};
