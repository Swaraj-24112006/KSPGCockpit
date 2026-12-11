import React from 'react';
import {
  Building2,
  CheckCircle,
  Filter,
  PlusCircle,
  Printer,
  Search,
  Send,
  Table
} from 'lucide-react';
import { BOX_STATUS_CONFIG, MotherBox, SisterConcernDispatchBatch } from '../../types';

interface Actor3HistoryViewProps {
  isGerman: boolean;
  t: Record<string, any>;
  displayBoxes: MotherBox[];
  filteredBoxes: MotherBox[];
  availableSisterConcernBoxes: MotherBox[];
  scDeliveredBoxes: MotherBox[];
  scDispatches: SisterConcernDispatchBatch[];
  boxes: MotherBox[];
  searchFilter: string;
  setSearchFilter: (val: string) => void;
  statusFilter: 'ALL' | 'IN_WAREHOUSE' | 'DELIVERED';
  setStatusFilter: (val: 'ALL' | 'IN_WAREHOUSE' | 'DELIVERED') => void;
  selectedBoxIds: string[];
  setSelectedBoxIds: React.Dispatch<React.SetStateAction<string[]>>;
  onSwitchToCreation: () => void;
  onSelectAppendScDispatch: (dispatch: SisterConcernDispatchBatch) => void;
  onOpenPackingList: (dispatch: SisterConcernDispatchBatch) => void;
}

export const Actor3HistoryView: React.FC<Actor3HistoryViewProps> = ({
  isGerman,
  t,
  displayBoxes,
  filteredBoxes,
  availableSisterConcernBoxes,
  scDeliveredBoxes,
  scDispatches,
  boxes,
  searchFilter,
  setSearchFilter,
  statusFilter,
  setStatusFilter,
  selectedBoxIds,
  setSelectedBoxIds,
  onSwitchToCreation,
  onSelectAppendScDispatch,
  onOpenPackingList
}) => (
  <div className="space-y-6">
    {/* Status-Based Filtering Header */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Table className="w-4 h-4 text-purple-600" />
            <span>
              {isGerman
                ? 'Status-Register der Schwestergesellschaft (Tabellenansicht)'
                : 'Sister Concern Status Register (Tabular View)'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isGerman
              ? 'Lückenlose Übersicht nach Status: Im Transit → Im Lager der Schwestergesellschaft → Im Transit / Beim Kunden'
              : 'End-to-end status progression: In Transit → In Warehouse of Sister Concern → In Transit / Delivered to Customer'}
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder={isGerman ? 'Kisten-ID, Sachnr., Rechnung...' : 'Search Box ID, Part, Invoice...'}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
          />
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-500 font-semibold mr-1 flex items-center gap-1">
          <Filter className="w-3.5 h-3.5" />
          <span>{isGerman ? 'Status-Filter:' : 'Filter Status:'}</span>
        </span>

        <button
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
            statusFilter === 'ALL'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {isGerman ? 'Alle Kisten' : 'All Boxes'} ({displayBoxes.length})
        </button>

        <button
          onClick={() => setStatusFilter('IN_WAREHOUSE')}
          className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'IN_WAREHOUSE'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>{isGerman ? 'Intransit / Lager Schwestergesellschaft' : 'Intransit / Sister Concern Warehouse'}</span>
          <span className={`px-1.5 py-0.2 rounded-full text-xs ${statusFilter === 'IN_WAREHOUSE' ? 'bg-amber-700 text-white' : 'bg-amber-200 text-amber-900'}`}>
            {availableSisterConcernBoxes.length}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('DELIVERED')}
          className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
            statusFilter === 'DELIVERED'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>{isGerman ? 'Im Transit / Beim Kunden' : 'In Transit / Delivered to Customer'}</span>
          <span className={`px-1.5 py-0.2 rounded-full text-xs ${statusFilter === 'DELIVERED' ? 'bg-emerald-700 text-white' : 'bg-emerald-200 text-emerald-900'}`}>
            {scDeliveredBoxes.length}
          </span>
        </button>
      </div>
    </div>

    {/* Tabular Register */}
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <div className="text-xs font-bold text-slate-700">
          {isGerman ? 'Mutterkisten-Register nach aktuellem Status' : 'Mother Box Register by Status'}
          <span className="ml-2 font-normal text-slate-500">
            ({filteredBoxes.length} {filteredBoxes.length === 1 ? 'box' : 'boxes'} {isGerman ? 'gefunden' : 'found'})
          </span>
        </div>
      </div>

      {filteredBoxes.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-400 space-y-2">
          <p className="font-semibold text-slate-600">
            {isGerman ? 'Keine Kisten für diesen Status-Filter gefunden' : 'No boxes found for this status filter'}
          </p>
          <p>
            {isGerman
              ? 'Wählen Sie einen anderen Filter oder scannen Sie Ware aus dem Werk ein.'
              : 'Select a different filter or scan goods arriving from the factory.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[760px]">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 font-mono">{isGerman ? 'Mutterkisten-ID' : 'Mother Box ID'}</th>
                <th className="py-2.5 px-3">{isGerman ? 'Produkt & Sachnr.' : 'Product & Part No'}</th>
                <th className="py-2.5 px-3 text-center">{isGerman ? 'Menge' : 'Qty'}</th>
                <th className="py-2.5 px-3">{isGerman ? 'Aktueller Status' : 'Current Status'}</th>
                <th className="py-2.5 px-3">{isGerman ? 'Standort' : 'Location'}</th>
                <th className="py-2.5 px-3 font-mono">{isGerman ? 'Werksrechnung' : 'Factory SAP Ref'}</th>
                <th className="py-2.5 px-3 text-right">{isGerman ? 'Aktion' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredBoxes.map((box, index) => {
                const cfg = BOX_STATUS_CONFIG[box.status];
                return (
                  <tr key={box.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 text-center font-bold text-slate-400">{index + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-purple-950 whitespace-nowrap">
                      {box.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{box.productName}</div>
                      <div className="text-xs text-slate-500 font-mono">{box.partNumber}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800 whitespace-nowrap">
                      {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.badgeClass}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{isGerman ? cfg.labelDe : cfg.labelEn}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs whitespace-nowrap">
                      {(box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN') && (
                        <span className="text-amber-700 font-semibold flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          <span>{isGerman ? 'Intransit / Lager Schwestergesellschaft' : 'Intransit / Sister Concern Warehouse'}</span>
                        </span>
                      )}
                      {box.status === 'DISPATCHED_FINAL_CUSTOMER' && (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>{isGerman ? 'Zugestellt / Beim Endkunden' : 'Delivered to Final OEM'}</span>
                        </span>
                      )}
                      {box.status === 'PACKED_IN_STOCK' && (
                        <span className="text-blue-700 font-semibold">
                          Takwe Factory Warehouse
                        </span>
                      )}
                      {box.status === 'DISPATCHED_DIRECT' && (
                        <span className="text-teal-700 font-semibold">
                          Direct Customer Transit
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {box.factoryInvoiceNumber || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      {(box.status === 'IN_TRANSIT_SISTER_CONCERN' || box.status === 'AT_SISTER_CONCERN') && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchToCreation();
                            if (!selectedBoxIds.includes(box.id)) {
                              setSelectedBoxIds((prev) => [...prev, box.id]);
                            }
                          }}
                          className="px-2.5 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded text-xs font-bold flex items-center gap-1 ml-auto transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          <span>{isGerman ? 'Zum Kunden versenden' : 'Dispatch to Customer'}</span>
                        </button>
                      )}

                      {box.status === 'DISPATCHED_FINAL_CUSTOMER' && (
                        <span className="text-xs text-emerald-700 font-semibold">
                          {isGerman ? 'Erledigt' : 'Dispatched'}
                        </span>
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

    {/* Historical Dispatches table in tabular history view */}
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <span>
            {isGerman
              ? 'Archiv der Warenausgänge (Lieferscheine)'
              : 'Sister Concern Dispatch Delivery Notes'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
            {scDispatches.length} Logs
          </span>
        </h3>
        <span className="text-xs text-slate-400">
          {isGerman ? 'VDA 4912 / 4939' : 'VDA Delivery Records'}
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
