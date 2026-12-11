import React from 'react';
import { AlertCircle, FileCheck, Scan } from 'lucide-react';
import { CustomerMaster, MotherBox } from '../../types';

interface Actor3DispatchFormProps {
  isGerman: boolean;
  t: Record<string, any>;
  formatText: (tpl: string, params: Record<string, any>) => string;
  finalCustomers: CustomerMaster[];
  selectedCustomerId: string;
  setSelectedCustomerId: (val: string) => void;
  scInvoiceNumber: string;
  setScInvoiceNumber: (val: string) => void;
  dispatchDate: string;
  setDispatchDate: (val: string) => void;
  vehicleNumber: string;
  setVehicleNumber: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  boxScanInput: string;
  setBoxScanInput: (val: string) => void;
  selectedBoxIds: string[];
  selectedBoxes: MotherBox[];
  totalUnits: number;
  errorMessage: string | null;
  onScanBox: (code: string) => void;
  onToggleBoxSelection: (id: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const Actor3DispatchForm: React.FC<Actor3DispatchFormProps> = ({
  isGerman,
  t,
  formatText,
  finalCustomers,
  selectedCustomerId,
  setSelectedCustomerId,
  scInvoiceNumber,
  setScInvoiceNumber,
  dispatchDate,
  setDispatchDate,
  vehicleNumber,
  setVehicleNumber,
  notes,
  setNotes,
  boxScanInput,
  setBoxScanInput,
  selectedBoxIds,
  selectedBoxes,
  totalUnits,
  errorMessage,
  onScanBox,
  onToggleBoxSelection,
  onSubmit
}) => (
  <div className="lg:col-span-2 space-y-6">
    <form onSubmit={onSubmit} className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
        <span>{t.actor3Section1Title}</span>
        {isGerman && (
          <span className="text-xs font-normal text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
            (Lieferschein nach VDA-Standard)
          </span>
        )}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            {t.actor3FinalCustomerLabel}
          </label>
          <select
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          >
            {finalCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.city})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            {t.actor3InvoiceNumberLabel}
          </label>
          <input
            type="text"
            required
            value={scInvoiceNumber}
            onChange={(e) => setScInvoiceNumber(e.target.value)}
            placeholder={t.actor3InvoicePlaceholder}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            {t.actor3DispatchDateLabel}
          </label>
          <input
            type="date"
            value={dispatchDate}
            onChange={(e) => setDispatchDate(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            {t.actor3VehicleLabel}
          </label>
          <input
            type="text"
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value)}
            placeholder={t.actor3VehiclePlaceholder}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">
            {t.actor3NotesLabel}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.actor3NotesPlaceholder}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          />
        </div>
      </div>

      {/* Mother Box Scanning & Selection */}
      <div className="space-y-3 pt-3 border-t border-slate-100">
        <div className="flex justify-between items-center">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            {t.actor3Section2Title}
          </label>
          <span className="text-xs font-mono font-bold text-purple-700">
            {formatText(t.actor3BoxesSelectedInfo, {
              count: selectedBoxIds.length,
              units: totalUnits
            })}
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
              placeholder={t.actor3ScanBoxPlaceholder}
              className="w-full pl-3 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-purple-500 font-mono text-slate-900"
            />
            <Scan className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
          </div>
          <button
            type="button"
            onClick={() => onScanBox(boxScanInput)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
          >
            {t.actor3AddBoxBtn}
          </button>
        </div>

        {errorMessage && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Selected boxes table - Tabular Format */}
        {selectedBoxes.length > 0 ? (
          <div className="border border-purple-200 rounded-lg overflow-hidden space-y-2 bg-purple-50/20 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-950 uppercase">
                {isGerman
                  ? `Für Endkunden-Warenausgang ausgewählte Kisten (${selectedBoxes.length}):`
                  : `Boxes Ready for Final Customer Dispatch (${selectedBoxes.length}):`}
              </span>
              <span className="text-xs font-mono text-purple-800 font-bold">
                {totalUnits} {isGerman ? 'Stück Gesamt' : 'Total Units'}
              </span>
            </div>
            <div className="border border-purple-200 rounded-lg overflow-x-auto bg-white max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                <thead className="bg-purple-50/70 text-purple-900 font-semibold border-b border-purple-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-2 px-3 w-10 text-center">#</th>
                    <th className="py-2 px-3 font-mono">
                      {isGerman ? 'Mutterkisten-ID' : 'Mother Box ID'}
                    </th>
                    <th className="py-2 px-3">
                      {isGerman ? 'Produkt & Sachnr.' : 'Product & Part No'}
                    </th>
                    <th className="py-2 px-3 text-center">
                      {isGerman ? 'Menge' : 'Qty'}
                    </th>
                    <th className="py-2 px-3">
                      {isGerman ? 'Werksrechnung' : 'Factory Ref'}
                    </th>
                    <th className="py-2 px-3 text-right">
                      {isGerman ? 'Aktion' : 'Action'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-100">
                  {selectedBoxes.map((box, index) => (
                    <tr key={box.id} className="hover:bg-purple-50/40 transition-colors">
                      <td className="py-2 px-3 text-center font-bold text-slate-500">{index + 1}</td>
                      <td className="py-2 px-3 font-mono font-bold text-purple-950">{box.id}</td>
                      <td className="py-2 px-3">
                        <span className="font-semibold text-slate-800">{box.productName}</span>
                        <span className="text-xs text-slate-500 font-mono ml-1.5">({box.partNumber})</span>
                      </td>
                      <td className="py-2 px-3 text-center font-bold text-purple-800">
                        {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">
                        {box.factoryInvoiceNumber || 'DIRECT'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleBoxSelection(box.id)}
                          className="text-xs text-red-600 hover:text-red-800 font-semibold hover:underline"
                        >
                          {isGerman ? 'Entfernen' : 'Remove'}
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
            {isGerman
              ? 'Scannen Sie eine Mutterkiste oder wählen Sie diese aus dem Lagerbestand unten aus.'
              : 'Scan Mother Box or select from Sister Concern Inventory below.'}
          </p>
        )}
      </div>

      {/* Submit */}
      <div className="pt-3 border-t border-slate-100 flex justify-end">
        <button
          type="submit"
          disabled={selectedBoxIds.length === 0}
          className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold shadow-md flex items-center gap-2 transition-colors"
        >
          <FileCheck className="w-4 h-4" />
          <span>{t.actor3ExecuteDispatchBtn}</span>
        </button>
      </div>
    </form>
  </div>
);
