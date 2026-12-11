import React from 'react';
import {
  Building2,
  CheckCircle2,
  Package,
  Plus,
  Printer,
  Search,
  Tag,
  Warehouse
} from 'lucide-react';
import { BoxStatus, MotherBox } from '../../types';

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
}) => (
  <div className="space-y-4">
    {/* Status Tabs Bar */}
    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Master Box Inventory & Lifecycle Register (Tabular View)
          </h3>
        </div>

        <button
          onClick={onNewPack}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Pack New Box</span>
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            statusFilter === 'ALL'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All Boxes ({statusCounts.all})
        </button>
        <button
          onClick={() => setStatusFilter('IN_WAREHOUSE')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'IN_WAREHOUSE'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          <Warehouse className="w-3.5 h-3.5" />
          <span>In Warehouse ({statusCounts.inWarehouse})</span>
        </button>
        <button
          onClick={() => setStatusFilter('SISTER_CONCERN')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'SISTER_CONCERN'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Intransit / Sister Concern Warehouse ({statusCounts.sisterConcern})</span>
        </button>
        <button
          onClick={() => setStatusFilter('DELIVERED')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'DELIVERED'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>In Transit / Delivered to Customer ({statusCounts.delivered})</span>
        </button>
      </div>

      {/* Search within tabular view */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={tableSearchTerm}
          onChange={(e) => setTableSearchTerm(e.target.value)}
          placeholder="Search by Box ID, product name, part #, invoice #, or serial number..."
          className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
        />
      </div>
    </div>

    {/* Master Tabular View Table */}
    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[850px]">
          <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
            <tr>
              <th className="py-3 px-4 font-mono">Mother Box QR ID</th>
              <th className="py-3 px-4">Product Name & Part No</th>
              <th className="py-3 px-3 text-center">Packed Units</th>
              <th className="py-3 px-3">Production Date</th>
              <th className="py-3 px-3">Packaging Shift</th>
              <th className="py-3 px-4 text-center">Workflow Status</th>
              <th className="py-3 px-4">Recipient / Invoice</th>
              <th className="py-3 px-4 text-right">Print Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {filteredBoxes.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Package className="w-8 h-8 text-slate-300" />
                    <p className="font-semibold text-slate-500">No boxes found matching this status.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredBoxes.map((box) => (
                <tr key={box.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                    {box.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{box.productName}</div>
                    <div className="text-xs text-slate-500 font-mono">{box.partNumber}</div>
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span className="font-extrabold text-slate-900">{box.itemSerials.length}</span>
                    <span className="text-slate-400"> / {box.boxCapacity} pcs</span>
                  </td>
                  <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                    {box.productionDate}
                  </td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                    <div>{box.packedBy || 'Line Operator'}</div>
                    <div className="text-xs text-slate-400 font-mono">Shift {box.productionShift}</div>
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    {renderStatusBadge(box.status)}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {box.initialRecipientName ? (
                      <div>
                        <div className="font-semibold text-slate-800 truncate max-w-[150px]">
                          {box.initialRecipientName}
                        </div>
                        <div className="text-xs font-mono text-blue-600">
                          {box.factoryInvoiceNumber || 'Direct Transfer'}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">In Factory Stock</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenLabels(box, 'serials')}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                        title="Print individual unit serial stickers"
                      >
                        <Tag className="w-3 h-3 text-slate-500" />
                        <span>Serials</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenLabels(box, 'mother')}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-xs font-bold flex items-center gap-1 transition-colors"
                        title="Print carton exterior & interior labels"
                      >
                        <Printer className="w-3 h-3 text-blue-600" />
                        <span>Mother Label</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong>{filteredBoxes.length}</strong> of <strong>{boxes.length}</strong> total mother boxes
        </span>
        <span className="text-xs text-slate-400">
          Takwe Plant Packaging Bay 1
        </span>
      </div>
    </div>
  </div>
);
