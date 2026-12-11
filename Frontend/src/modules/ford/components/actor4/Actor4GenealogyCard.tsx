import React from 'react';
import { Box, Building, Truck } from 'lucide-react';
import { FGProduct, MotherBox } from '../../types';

interface Actor4GenealogyCardProps {
  item: FGProduct;
  boxMap: Map<string, MotherBox>;
}

export const Actor4GenealogyCard: React.FC<Actor4GenealogyCardProps> = ({ item, boxMap }) => {
  const parentBox = item.boxId ? boxMap.get(item.boxId) : null;
  const finalCustomer = parentBox?.finalCustomerName || parentBox?.initialRecipientName || 'Pending Dispatch';
  const isIntercompany = parentBox?.dispatchType === 'SISTER_CONCERN';

  return (
    <div className="bg-white rounded-xl p-5 border border-red-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-red-100 pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-red-950">
            Complete End-to-End Product Pedigree & Genealogy
          </h3>
        </div>
        <span className="text-xs font-mono font-bold text-slate-700">
          Serial: {item.serialNumber}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs pt-1">
        {/* 1. Production */}
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
          <div className="flex items-center gap-1.5 text-blue-700 font-bold text-xs uppercase">
            <Box className="w-3.5 h-3.5" /> 1. Production Line
          </div>
          <p className="font-bold text-slate-900">{item.productName}</p>
          <p className="font-mono text-xs text-slate-600">{item.partNumber}</p>
          <div className="pt-1 border-t border-slate-200 text-xs text-slate-500">
            <span>Prod Date: <strong>{item.productionDate}</strong></span>
            <span className="block">Shift: {item.productionShift}</span>
          </div>
        </div>

        {/* 2. Box Packaging */}
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
          <div className="flex items-center gap-1.5 text-indigo-700 font-bold text-xs uppercase">
            <Box className="w-3.5 h-3.5" /> 2. Mother Box
          </div>
          <p className="font-mono font-bold text-indigo-900">{item.boxId || 'Not Boxed'}</p>
          <p className="text-xs text-slate-600">
            Capacity: {parentBox?.boxCapacity || 0} pcs ({parentBox?.itemSerials.length || 0} packed)
          </p>
          <div className="pt-1 border-t border-slate-200 text-xs text-slate-500">
            <span>Packed on: {parentBox?.packedAt || 'N/A'}</span>
            <span className="block">By: {parentBox?.packedBy || 'N/A'}</span>
          </div>
        </div>

        {/* 3. Factory Dispatch */}
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
          <div className="flex items-center gap-1.5 text-purple-700 font-bold text-xs uppercase">
            <Truck className="w-3.5 h-3.5" /> 3. Factory Dispatch
          </div>
          <p className="font-mono font-bold text-slate-900">
            {parentBox?.factoryInvoiceNumber || 'Not Dispatched Yet'}
          </p>
          <p className="text-xs font-semibold text-slate-700 truncate">
            To: {parentBox?.initialRecipientName || 'In Stock'}
          </p>
          <div className="pt-1 border-t border-slate-200 text-xs text-slate-500">
            <span>Nature: {parentBox?.dispatchType === 'SISTER_CONCERN' ? 'Sister Concern Hub' : 'Direct OEM'}</span>
            <span className="block">Dispatch Date: {parentBox?.factoryDispatchDate || 'N/A'}</span>
          </div>
        </div>

        {/* 4. Final Customer / Sister Concern */}
        <div className="p-3 bg-red-50/60 rounded-lg border border-red-200 space-y-1">
          <div className="flex items-center gap-1.5 text-red-700 font-bold text-xs uppercase">
            <Building className="w-3.5 h-3.5" /> 4. Customer Marriage
          </div>
          <p className="font-bold text-red-950 truncate">{finalCustomer}</p>
          {isIntercompany && parentBox?.sisterConcernInvoiceNumber && (
            <p className="font-mono text-xs text-purple-800">
              SC Inv: {parentBox.sisterConcernInvoiceNumber}
            </p>
          )}
          <div className="pt-1 border-t border-red-200 text-xs text-slate-600">
            <span>Current Status: <strong>{item.status.replace(/_/g, ' ')}</strong></span>
            {parentBox?.finalCustomerEmail && (
              <span className="block font-mono truncate">Email: {parentBox.finalCustomerEmail}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
