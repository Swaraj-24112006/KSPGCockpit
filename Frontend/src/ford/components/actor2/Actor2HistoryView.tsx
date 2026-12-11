import React from 'react';
import { Filter, Plus, Printer, Search, Table } from 'lucide-react';
import { BOX_STATUS_CONFIG, DispatchBatch, MotherBox } from '../../types';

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
}) => (
  <div className="space-y-6">
    {/* Status-Based Filtering Bar */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Table className="w-4 h-4 text-indigo-600" />
            <span>{isGerman ? 'Status-basierte Tabellenansicht' : 'Status-Based Tabular Traceability View'}</span>
          </h3>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search Box ID, invoice, part #..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Status Pills */}
      <div className="flex items-center gap-2 flex-wrap border-t border-slate-100 pt-3">
        <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
          <Filter className="w-3.5 h-3.5" />
          <span>Filter Status:</span>
        </span>

        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            statusFilter === 'ALL'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All Boxes ({boxes.length})
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('IN_WAREHOUSE')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'IN_WAREHOUSE'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>1st Status: In Warehouse ({inWarehouseCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('IN_TRANSIT')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'IN_TRANSIT'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span>Intransit / Sister Concern Warehouse ({sisterConcernCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('DELIVERED')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'DELIVERED'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-blue-500" />
          <span>2nd Status: Delivered / Final Customer ({deliveredCount})</span>
        </button>
      </div>
    </div>

    {/* Mother Boxes Tabular View */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <span>Mother Boxes Traceability Register</span>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
              {filteredBoxes.length} Boxes Listed
            </span>
          </h3>
        </div>

        <button
          type="button"
          onClick={onSwitchToCreation}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Dispatch Batch</span>
        </button>
      </div>

      {filteredBoxes.length === 0 ? (
        <p className="text-xs text-slate-400 italic text-center py-8">
          No boxes match the selected status filter.
        </p>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[860px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-mono">Box QR ID</th>
                <th className="py-2.5 px-3">Part Details</th>
                <th className="py-2.5 px-3 text-center">Items</th>
                <th className="py-2.5 px-3">Pack Date</th>
                <th className="py-2.5 px-3">Current Status</th>
                <th className="py-2.5 px-3">Current Location</th>
                <th className="py-2.5 px-3 font-mono">Invoice / Challan</th>
                <th className="py-2.5 px-3">Recipient</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredBoxes.map((box) => {
                const statusConf = BOX_STATUS_CONFIG[box.status];
                return (
                  <tr key={box.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-950 whitespace-nowrap">
                      {box.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{box.productName}</div>
                      <div className="text-xs font-mono text-slate-500">PN: {box.partNumber}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800 whitespace-nowrap">
                      {box.itemSerials.length} / {box.capacity}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {box.productionDate}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 ${statusConf.badgeBg} ${statusConf.badgeText} ${statusConf.badgeBorder}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{statusConf.labelEn}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {box.status === 'PACKED_IN_STOCK' ? (
                        <span className="text-emerald-700 font-medium">Takwe Warehouse</span>
                      ) : box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN' ? (
                        <span className="text-amber-700 font-medium">Intransit / Sister Concern Warehouse</span>
                      ) : (
                        <span className="text-blue-700 font-medium">Delivered to Customer</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                      {box.factoryInvoiceNumber || (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {box.initialRecipientName || (
                        <span className="text-slate-400 italic">Takwe Stock</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      {box.status === 'PACKED_IN_STOCK' ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchToCreation();
                            if (!selectedBoxIds.includes(box.id)) {
                              setSelectedBoxIds((prev) => [...prev, box.id]);
                            }
                          }}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-xs font-bold transition-colors"
                        >
                          + Dispatch
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Dispatched</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {/* Historical Dispatches Tabular View */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <span>Dispatch Batches & SAP Marriage History</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
            {dispatches.length} Batches
          </span>
        </h3>
      </div>

      {dispatches.length === 0 ? (
        <p className="text-xs text-slate-400 italic text-center py-6">
          No dispatch batches logged yet.
        </p>
      ) : (
        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[700px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-mono">Invoice / Challan #</th>
                <th className="py-2.5 px-3">Consignee</th>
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
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      disp.dispatchType === 'DIRECT_SALE'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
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
                    }, 0)} pcs
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {disp.dispatchDate}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {disp.vehicleNumber || 'Standard Freight'}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenPackingList(disp)}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-xs font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Printer className="w-3 h-3 text-indigo-600" />
                      <span>Packing List</span>
                    </button>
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
