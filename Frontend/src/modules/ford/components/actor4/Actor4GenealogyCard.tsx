import React from 'react';
import { Box, Building, Truck } from 'lucide-react';
import { FGProduct, MotherBox } from '../../types';
import { Card } from '../../../../ui';

interface Actor4GenealogyCardProps {
  item: FGProduct;
  boxMap: Map<string, MotherBox>;
}

export const Actor4GenealogyCard: React.FC<Actor4GenealogyCardProps> = ({ item, boxMap }) => {
  const parentBox = item.boxId ? boxMap.get(item.boxId) : null;
  const finalCustomer = parentBox?.finalCustomerName || parentBox?.initialRecipientName || 'Pending dispatch';
  const isIntercompany = parentBox?.dispatchType === 'SISTER_CONCERN';

  return (
    <Card stripe="danger" className="space-y-3">
      <div className="flex items-center justify-between border-b border-line pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-danger shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-ink">
            Complete end-to-end product pedigree &amp; genealogy
          </h3>
        </div>
        <span className="text-xs font-code font-semibold text-ink">
          Serial: {item.serialNumber}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs pt-1">
        <Card padding="none" className="p-3 bg-sunken space-y-1">
          <div className="flex items-center gap-1.5 text-brand-ink font-semibold text-xs">
            <Box className="w-3.5 h-3.5" /> 1. Production line
          </div>
          <p className="font-semibold text-ink">{item.productName}</p>
          <p className="font-code text-xs text-ink-muted">{item.partNumber}</p>
          <div className="pt-1 border-t border-line text-ink-muted">
            <span>Prod date: <strong className="font-semibold text-ink">{item.productionDate}</strong></span>
            <span className="block">Shift: {item.productionShift}</span>
          </div>
        </Card>

        <Card padding="none" className="p-3 bg-sunken space-y-1">
          <div className="flex items-center gap-1.5 text-brand-ink font-semibold text-xs">
            <Box className="w-3.5 h-3.5" /> 2. Mother box
          </div>
          <p className="font-code font-semibold text-ink">{item.boxId || 'Not boxed'}</p>
          <p className="text-ink-muted tabular-nums">
            Capacity: {parentBox?.boxCapacity || 0} pcs ({parentBox?.itemSerials.length || 0} packed)
          </p>
          <div className="pt-1 border-t border-line text-ink-muted">
            <span>Packed on: {parentBox?.packedAt || 'N/A'}</span>
            <span className="block">By: {parentBox?.packedBy || 'N/A'}</span>
          </div>
        </Card>

        <Card padding="none" className="p-3 bg-sunken space-y-1">
          <div className="flex items-center gap-1.5 text-brand-ink font-semibold text-xs">
            <Truck className="w-3.5 h-3.5" /> 3. Factory dispatch
          </div>
          <p className="font-code font-semibold text-ink">
            {parentBox?.factoryInvoiceNumber || 'Not dispatched yet'}
          </p>
          <p className="font-medium text-ink truncate">
            To: {parentBox?.initialRecipientName || 'In stock'}
          </p>
          <div className="pt-1 border-t border-line text-ink-muted">
            <span>Nature: {parentBox?.dispatchType === 'SISTER_CONCERN' ? 'Sister concern hub' : 'Direct OEM'}</span>
            <span className="block">Dispatch date: {parentBox?.factoryDispatchDate || 'N/A'}</span>
          </div>
        </Card>

        <Card padding="none" className="p-3 bg-danger-tint/40 border-danger/30 space-y-1">
          <div className="flex items-center gap-1.5 text-danger-ink font-semibold text-xs">
            <Building className="w-3.5 h-3.5" /> 4. Customer marriage
          </div>
          <p className="font-semibold text-ink truncate">{finalCustomer}</p>
          {isIntercompany && parentBox?.sisterConcernInvoiceNumber && (
            <p className="font-code text-xs text-brand-ink">
              SC Inv: {parentBox.sisterConcernInvoiceNumber}
            </p>
          )}
          <div className="pt-1 border-t border-danger/20 text-ink-muted">
            <span>Status: <strong className="font-semibold text-ink">{item.status.replace(/_/g, ' ')}</strong></span>
            {parentBox?.finalCustomerEmail && (
              <span className="block font-code truncate">Email: {parentBox.finalCustomerEmail}</span>
            )}
          </div>
        </Card>
      </div>
    </Card>
  );
};
