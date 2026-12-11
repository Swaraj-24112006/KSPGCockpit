import React from 'react';
import {
  AlertCircle,
  Building,
  FileCheck,
  Scan,
  Truck
} from 'lucide-react';
import { CustomerMaster, MotherBox } from '../../types';

interface Actor2DispatchFormProps {
  t: Record<string, any>;
  dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
  setDispatchType: (val: 'DIRECT_SALE' | 'SISTER_CONCERN') => void;
  selectedCustomerId: string;
  setSelectedCustomerId: (val: string) => void;
  customers: CustomerMaster[];
  availableRecipients: CustomerMaster[];
  invoiceNumber: string;
  setInvoiceNumber: (val: string) => void;
  dispatchDate: string;
  setDispatchDate: (val: string) => void;
  vehicleNumber: string;
  setVehicleNumber: (val: string) => void;
  boxScanInput: string;
  setBoxScanInput: (val: string) => void;
  selectedBoxIds: string[];
  selectedBoxes: MotherBox[];
  totalUnitsInDispatch: number;
  errorMessage: string | null;
  onScanBox: (code: string) => void;
  onToggleBoxSelection: (id: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const Actor2DispatchForm: React.FC<Actor2DispatchFormProps> = ({
  t,
  dispatchType,
  setDispatchType,
  selectedCustomerId,
  setSelectedCustomerId,
  customers,
  availableRecipients,
  invoiceNumber,
  setInvoiceNumber,
  dispatchDate,
  setDispatchDate,
  vehicleNumber,
  setVehicleNumber,
  boxScanInput,
  setBoxScanInput,
  selectedBoxIds,
  selectedBoxes,
  totalUnitsInDispatch,
  errorMessage,
  onScanBox,
  onToggleBoxSelection,
  onSubmit
}) => (
  <div className="lg:col-span-2 space-y-6">
    <form onSubmit={onSubmit} className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-5">
      {/* 1. Dispatch Nature Selector */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          1. {t.actor2DispatchType}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setDispatchType('DIRECT_SALE');
              const directCust = customers.find((c) => !c.isSisterConcern);
              if (directCust) setSelectedCustomerId(directCust.id);
            }}
            className={`p-3 rounded-lg border text-left flex items-start gap-3 transition-all ${
              dispatchType === 'DIRECT_SALE'
                ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              dispatchType === 'DIRECT_SALE' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              <Building className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                {t.actor2TypeDirect}
              </span>
              <span className="text-xs text-slate-500">
                Dispatched directly to OEM / Customer. Traceability lifecycle completes here.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setDispatchType('SISTER_CONCERN');
              const scCust = customers.find((c) => c.isSisterConcern);
              if (scCust) setSelectedCustomerId(scCust.id);
            }}
            className={`p-3 rounded-lg border text-left flex items-start gap-3 transition-all ${
              dispatchType === 'SISTER_CONCERN'
                ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              dispatchType === 'SISTER_CONCERN' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                {t.actor2TypeSister}
              </span>
              <span className="text-xs text-slate-500">
                Transfer to German Sister Hub (Horizon Auto Sister Concern GmbH) for regional customer distribution.
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Marriage Fields: Customer & SAP Invoice */}
      <div className="space-y-3 pt-3 border-t border-slate-100">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          2. Customer & Invoicing Data
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {dispatchType === 'DIRECT_SALE' ? 'Direct OEM Customer *' : 'Sister Concern Unit / Plant *'}
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              {availableRecipients.length > 0 ? (
                availableRecipients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))
              ) : (
                <option value="">No matching recipients found in master</option>
              )}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              SAP Invoice Number *
            </label>
            <input
              type="text"
              required
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="e.g. SAP-INV-99042"
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Dispatch Date
            </label>
            <input
              type="date"
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Vehicle Number / Transporter
            </label>
            <input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder="e.g. MH-12-RN-8822"
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Mother Box Scanning Buffer */}
      <div className="space-y-3 pt-3 border-t border-slate-100">
        <div className="flex justify-between items-center">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            3. Scan Mother Boxes for this Invoice
          </label>
          <span className="text-xs font-mono font-bold text-indigo-700">
            {selectedBoxIds.length} Boxes Selected ({totalUnitsInDispatch} Total FG Units)
          </span>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              data-datalogic-scanner-input="true"
              value={boxScanInput}
              onChange={(e) => setBoxScanInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onScanBox(boxScanInput);
                }
              }}
              placeholder="Scan Mother Box QR (e.g. BOX-20260908-ALT-004) and press Enter..."
              className="w-full pl-3 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500 font-mono text-slate-900"
            />
            <Scan className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
          </div>
          <button
            type="button"
            onClick={() => onScanBox(boxScanInput)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
          >
            Add Box
          </button>
        </div>

        {errorMessage && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Selected boxes table for this dispatch - Tabular Format */}
        {selectedBoxes.length > 0 ? (
          <div className="border border-indigo-200 rounded-lg overflow-hidden space-y-2 bg-indigo-50/20 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-950 uppercase">
                Boxes Married to Current Dispatch ({selectedBoxes.length}):
              </span>
              <span className="text-xs font-mono text-indigo-700 font-bold">
                {totalUnitsInDispatch} Total FG Units
              </span>
            </div>
            <div className="border border-indigo-200 rounded-lg overflow-x-auto bg-white max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                <thead className="bg-indigo-50/70 text-indigo-900 font-semibold border-b border-indigo-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-2 px-3 w-10 text-center">#</th>
                    <th className="py-2 px-3 font-mono">Mother Box ID</th>
                    <th className="py-2 px-3">Product Name & Part No</th>
                    <th className="py-2 px-3 text-center">Qty (Pcs)</th>
                    <th className="py-2 px-3">Production Date</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-100">
                  {selectedBoxes.map((box, index) => (
                    <tr key={box.id} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="py-2 px-3 text-center font-bold text-slate-500">{index + 1}</td>
                      <td className="py-2 px-3 font-mono font-bold text-indigo-950">{box.id}</td>
                      <td className="py-2 px-3">
                        <span className="font-semibold text-slate-800">{box.productName}</span>
                        <span className="text-xs text-slate-500 font-mono ml-1.5">({box.partNumber})</span>
                      </td>
                      <td className="py-2 px-3 text-center font-bold text-indigo-800">{box.itemSerials.length}</td>
                      <td className="py-2 px-3 text-slate-600">{box.productionDate}</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleBoxSelection(box.id)}
                          className="text-xs text-red-600 hover:text-red-800 font-semibold hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">
            No boxes added yet. Scan Mother QR above or check boxes from the available inventory table below.
          </p>
        )}
      </div>

      {/* Submission */}
      <div className="pt-3 border-t border-slate-100 flex justify-end">
        <button
          type="submit"
          disabled={selectedBoxIds.length === 0}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold shadow-md flex items-center gap-2 transition-colors"
        >
          <FileCheck className="w-4 h-4" />
          <span>Complete Marriage & Generate Auto Packing List PDF</span>
        </button>
      </div>
    </form>
  </div>
);
