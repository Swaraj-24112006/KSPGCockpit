import React from 'react';
import { PlusCircle, Printer } from 'lucide-react';
import { MotherBox, SisterConcernDispatchBatch } from '../../types';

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
    {/* Sister Concern Stock Table */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <span>
              {isGerman ? 'Lagerbestand Schwestergesellschaft' : 'Sister Concern Inventory'}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
              {availableSisterConcernBoxes.length} {isGerman ? 'Kisten' : 'Boxes'}
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            {isGerman
              ? 'Aus dem Werk eingegangene Ware für deutsche & europäische Kunden'
              : 'Factory delivered goods staged for European OEM dispatches.'}
          </p>
        </div>

        {availableSisterConcernBoxes.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (selectedBoxIds.length === availableSisterConcernBoxes.length) {
                setSelectedBoxIds([]);
              } else {
                setSelectedBoxIds(availableSisterConcernBoxes.map((b) => b.id));
              }
            }}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold transition-colors"
          >
            {selectedBoxIds.length === availableSisterConcernBoxes.length
              ? (isGerman ? 'Alle abwählen' : 'Deselect All')
              : (isGerman ? `Alle auswählen (${availableSisterConcernBoxes.length})` : `Select All (${availableSisterConcernBoxes.length})`)}
          </button>
        )}
      </div>

      {availableSisterConcernBoxes.length === 0 ? (
        <div className="p-8 border-2 border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-600">{t.actor3NoStockMsg}</p>
          <p>{t.actor3NoStockSub}</p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[550px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">
                  {isGerman ? 'Auswahl' : 'Select'}
                </th>
                <th className="py-2.5 px-3 font-mono">
                  {isGerman ? 'Mutterkisten-ID' : 'Mother Box ID'}
                </th>
                <th className="py-2.5 px-3">
                  {isGerman ? 'Produktbezeichnung & Sachnr.' : 'Product & Part No'}
                </th>
                <th className="py-2.5 px-3 text-center">
                  {isGerman ? 'Menge' : 'Qty'}
                </th>
                <th className="py-2.5 px-3">
                  {isGerman ? 'Werksrechnung' : 'Factory Ref'}
                </th>
                <th className="py-2.5 px-3 text-right">
                  {isGerman ? 'Aktion' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {availableSisterConcernBoxes.map((box) => {
                const isSelected = selectedBoxIds.includes(box.id);
                return (
                  <tr
                    key={box.id}
                    onClick={() => onToggleBoxSelection(box.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-purple-50/80 hover:bg-purple-50 font-medium' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-purple-600 pointer-events-none"
                      />
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {box.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{box.productName}</div>
                      <div className="text-xs text-slate-400 font-mono">{box.partNumber}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800 whitespace-nowrap">
                      {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {box.factoryInvoiceNumber || 'INV-FACTORY'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? 'text-red-600 hover:text-red-800' : 'text-purple-600 hover:text-purple-800'
                        }`}
                      >
                        {isSelected ? (isGerman ? 'Entfernen' : 'Remove') : (isGerman ? '+ Auswählen' : '+ Add Box')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {/* Sister Concern Historical Dispatches - Tabular Format */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <span>
            {isGerman
              ? 'Warenausgänge der Schwestergesellschaft'
              : 'Dispatches from Sister Concern'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
            {scDispatches.length} Logs
          </span>
        </h3>
        <span className="text-xs text-slate-400">
          {isGerman ? 'VDA 4912 / 4939 Archiv' : 'VDA Audit Trail'}
        </span>
      </div>

      {scDispatches.length === 0 ? (
        <p className="text-xs text-slate-400 italic text-center py-4">
          {t.actor3NoDispatchesYet}
        </p>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[620px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-mono">
                  {isGerman ? 'Lieferschein-Nr.' : 'Delivery Note #'}
                </th>
                <th className="py-2.5 px-3">
                  {isGerman ? 'Endkunde / Empfänger' : 'Final OEM Customer'}
                </th>
                <th className="py-2.5 px-3 text-center">
                  {isGerman ? 'Kisten' : 'Boxes'}
                </th>
                <th className="py-2.5 px-3 text-center">
                  {isGerman ? 'Gesamtmenge' : 'Total Units'}
                </th>
                <th className="py-2.5 px-3">
                  {isGerman ? 'Versanddatum' : 'Dispatch Date'}
                </th>
                <th className="py-2.5 px-3">
                  {isGerman ? 'Spedition / LKW' : 'Vehicle'}
                </th>
                <th className="py-2.5 px-3 text-right">
                  {isGerman ? 'Aktionen' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {scDispatches.map((disp) => (
                <tr key={disp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-purple-950 whitespace-nowrap">
                    {disp.scInvoiceNumber}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {disp.finalCustomerName}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-800 whitespace-nowrap">
                    {disp.boxIds.length} {isGerman ? 'Kisten' : 'bxs'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-purple-700 whitespace-nowrap">
                    {disp.boxIds.reduce((acc, id) => {
                      const b = boxes.find((bx) => bx.id === id);
                      return acc + (b ? b.itemSerials.length : 0);
                    }, 0)}{' '}
                    {isGerman ? 'Stk.' : 'pcs'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {disp.dispatchDate}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {disp.vehicleNumber || (isGerman ? 'Spedition Schenker' : 'Standard')}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectAppendScDispatch(disp)}
                        className="px-2 py-1 bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 rounded text-xs font-bold flex items-center gap-1 transition-colors"
                        title={isGerman ? 'Weitere Kisten zu diesem Lieferschein hinzufügen' : 'Add more boxes to this delivery note'}
                      >
                        <PlusCircle className="w-3 h-3 text-purple-600" />
                        <span>{isGerman ? '+ Kisten' : '+ Add Boxes'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPackingList(disp)}
                        className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Printer className="w-3 h-3 text-purple-600" />
                        <span>{t.actor3ViewPackingListBtn}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
);
