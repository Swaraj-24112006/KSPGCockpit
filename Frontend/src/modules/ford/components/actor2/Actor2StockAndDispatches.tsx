import React from 'react';
import { PackagePlus, PlusCircle, Printer } from 'lucide-react';
import { DispatchBatch, MotherBox } from '../../types';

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
    {/* Factory In-Stock Mother Boxes Table */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <span>Ready in Factory Stock</span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {readyBoxes.length} Available
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenQuickPack}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors shadow-2xs"
            title="Pack a new mother box on the fly"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>+ Quick Pack Box</span>
          </button>

          {readyBoxes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (selectedBoxIds.length === readyBoxes.length) {
                  setSelectedBoxIds([]);
                } else {
                  setSelectedBoxIds(readyBoxes.map((b) => b.id));
                }
              }}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold transition-colors"
            >
              {selectedBoxIds.length === readyBoxes.length ? 'Deselect All' : `Select All (${readyBoxes.length})`}
            </button>
          )}
        </div>
      </div>

      {readyBoxes.length === 0 ? (
        <div className="p-8 border-2 border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400 space-y-2">
          <p className="font-semibold text-slate-600">No boxes currently in factory stock</p>
          <p>Pack new finished goods boxes right now without switching tabs:</p>
          <button
            type="button"
            onClick={onOpenQuickPack}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Pack New Mother Box Now</span>
          </button>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[550px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">Select</th>
                <th className="py-2.5 px-3 font-mono">Mother Box QR ID</th>
                <th className="py-2.5 px-3">Product Name & Part No</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3">Packed Date</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {readyBoxes.map((box) => {
                const isSelected = selectedBoxIds.includes(box.id);
                return (
                  <tr
                    key={box.id}
                    onClick={() => onToggleBoxSelection(box.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-50/80 hover:bg-indigo-50 font-medium' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-indigo-600 pointer-events-none"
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
                      {box.itemSerials.length} pcs
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {box.productionDate}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? 'text-red-600 hover:text-red-800' : 'text-indigo-600 hover:text-indigo-800'
                        }`}
                      >
                        {isSelected ? 'Remove' : '+ Add Box'}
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

    {/* Recent Factory Dispatches Log - Tabular Format */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <span>Recent Factory Dispatches</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
            {dispatches.length} Logs
          </span>
        </h3>
      </div>

      {dispatches.length === 0 ? (
        <p className="text-xs text-slate-400 italic text-center py-4">
          No factory dispatches created yet.
        </p>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[620px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-mono">Invoice / Challan #</th>
                <th className="py-2.5 px-3">Customer / Consignee</th>
                <th className="py-2.5 px-3">Dispatch Nature</th>
                <th className="py-2.5 px-3 text-center">Boxes</th>
                <th className="py-2.5 px-3 text-center">Total Units</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Vehicle #</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {dispatches.map((disp) => (
                <tr key={disp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-indigo-950 whitespace-nowrap">
                    {disp.invoiceNumber}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {disp.customerName}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        disp.dispatchType === 'DIRECT_SALE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {disp.dispatchType === 'DIRECT_SALE' ? 'Direct OEM Sale' : 'Sister Concern Hub'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-800 whitespace-nowrap">
                    {disp.boxIds.length} bxs
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-indigo-700 whitespace-nowrap">
                    {disp.boxIds.reduce((acc, id) => {
                      const b = boxes.find((bx) => bx.id === id);
                      return acc + (b ? b.itemSerials.length : 0);
                    }, 0)}{' '}
                    pcs
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {disp.dispatchDate}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {disp.vehicleNumber || 'Standard Freight'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectAppendDispatch(disp)}
                        className="px-2 py-1 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded text-xs font-bold flex items-center gap-1 transition-colors"
                        title="Append additional boxes to this dispatch invoice"
                      >
                        <PlusCircle className="w-3 h-3 text-indigo-600" />
                        <span>+ Add Boxes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPackingList(disp)}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Printer className="w-3 h-3 text-indigo-600" />
                        <span>Packing List</span>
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
