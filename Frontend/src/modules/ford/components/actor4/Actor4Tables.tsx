import React from 'react';
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  Mail,
  Search,
  Square
} from 'lucide-react';
import { ContainmentNotice, FGProduct, MotherBox } from '../../types';

interface Actor4ResultsTableProps {
  searchResults: FGProduct[];
  selectedSerials: string[];
  boxMap: Map<string, MotherBox>;
  onSelectAll: () => void;
  onToggleSelect: (serial: string) => void;
  onSelectEntireBox: (boxId?: string) => void;
  onExportCSV: () => void;
  onOpenContainmentModal: () => void;
}

export const Actor4ResultsTable: React.FC<Actor4ResultsTableProps> = ({
  searchResults,
  selectedSerials,
  boxMap,
  onSelectAll,
  onToggleSelect,
  onSelectEntireBox,
  onExportCSV,
  onOpenContainmentModal
}) => (
  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Traceability Records ({searchResults.length} Products Found)
        </h3>
      </div>

      {/* Bulk Selection Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onSelectAll}
          disabled={searchResults.length === 0}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
        >
          {selectedSerials.length === searchResults.length && searchResults.length > 0 ? (
            <>
              <CheckSquare className="w-3.5 h-3.5 text-red-600" />
              <span>Deselect All</span>
            </>
          ) : (
            <>
              <Square className="w-3.5 h-3.5" />
              <span>Select All ({searchResults.length})</span>
            </>
          )}
        </button>

        <button
          onClick={onExportCSV}
          disabled={searchResults.length === 0}
          className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
          title="Export product serials, production date, and customer details as formatted CSV report"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>
            {selectedSerials.length > 0
              ? `Export Selected CSV (${selectedSerials.length})`
              : `Export Batch CSV (${searchResults.length})`}
          </span>
        </button>

        <button
          onClick={onOpenContainmentModal}
          disabled={selectedSerials.length === 0}
          className="px-4 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Send Containment Email ({selectedSerials.length})</span>
        </button>
      </div>
    </div>

    {searchResults.length === 0 ? (
      <div className="p-12 border-2 border-dashed border-slate-200 rounded-xl text-center space-y-2">
        <Search className="w-10 h-10 text-slate-300 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-700">No matching Finished Goods found</h4>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Please verify the FG QR serial code or adjust the production date range filter above.
        </p>
      </div>
    ) : (
      <div className="border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[800px]">
          <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3 w-10 text-center">
                <input
                  type="checkbox"
                  checked={selectedSerials.length === searchResults.length && searchResults.length > 0}
                  onChange={onSelectAll}
                  className="w-4 h-4 rounded text-red-600 cursor-pointer"
                />
              </th>
              <th className="py-2.5 px-3">FG QR Serial Number</th>
              <th className="py-2.5 px-3">Product Name & Part No</th>
              <th className="py-2.5 px-3">Prod Date</th>
              <th className="py-2.5 px-3">Mother Box ID</th>
              <th className="py-2.5 px-3">Invoice Number(s)</th>
              <th className="py-2.5 px-3">Dispatched Customer</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-3 text-right">Batch Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {searchResults.map((item, idx) => {
              const isChecked = selectedSerials.includes(item.serialNumber);
              const parentBox = item.boxId ? boxMap.get(item.boxId) : null;
              const finalCustomer = parentBox?.finalCustomerName || parentBox?.initialRecipientName || 'In Factory Stock';
              const isSisterConcernDispatch = parentBox?.dispatchType === 'SISTER_CONCERN';

              return (
                <tr
                  key={`${item.serialNumber}-${idx}`}
                  className={`transition-colors ${
                    isChecked ? 'bg-red-50/70 hover:bg-red-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleSelect(item.serialNumber)}
                      className="w-4 h-4 rounded text-red-600 cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {item.serialNumber}
                    {item.isSuspected && (
                      <span className="ml-1.5 px-1.5 py-0.5 bg-red-100 text-red-800 text-xs rounded font-semibold">
                        Suspected
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{item.productName}</div>
                    <div className="text-xs font-mono text-slate-500">{item.partNumber}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                    {item.productionDate}
                    <div className="text-xs text-slate-400">{item.productionShift}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-blue-800 font-semibold whitespace-nowrap">
                    {item.boxId || 'Unboxed'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs">
                    {parentBox?.factoryInvoiceNumber ? (
                      <div>
                        <span className="font-semibold text-slate-900">{parentBox.factoryInvoiceNumber}</span>
                        {isSisterConcernDispatch && parentBox?.sisterConcernInvoiceNumber && (
                          <div className="text-xs text-purple-700 font-semibold">
                            SC: {parentBox.sisterConcernInvoiceNumber}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">None</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{finalCustomer}</div>
                    {isSisterConcernDispatch && (
                      <span className="text-xs text-purple-700 font-medium">
                        Via Sister Hub ({parentBox?.initialRecipientName})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        item.status === 'PACKED'
                          ? 'bg-amber-100 text-amber-800'
                          : item.status === 'DISPATCHED_DIRECT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'DISPATCHED_TO_SISTER_CONCERN'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {item.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {item.boxId && (
                      <button
                        onClick={() => onSelectEntireBox(item.boxId)}
                        className="text-xs text-red-600 hover:text-red-800 font-medium hover:underline whitespace-nowrap"
                        title="Select all products packed in this same box"
                      >
                        Select Box
                      </button>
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
);

interface Actor4NoticesTableProps {
  containmentNotices: ContainmentNotice[];
  onExportNoticeCSV: (notice: ContainmentNotice) => void;
}

export const Actor4NoticesTable: React.FC<Actor4NoticesTableProps> = ({
  containmentNotices,
  onExportNoticeCSV
}) => {
  if (containmentNotices.length === 0) return null;

  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Customer Containment Notices Sent ({containmentNotices.length})
        </h3>
      </div>

      <div className="border border-red-200 rounded-lg overflow-x-auto bg-white">
        <table className="w-full text-left text-xs border-collapse min-w-[650px]">
          <thead className="bg-red-50/70 text-red-950 font-semibold border-b border-red-200">
            <tr>
              <th className="py-2.5 px-3 font-mono">Notice #</th>
              <th className="py-2.5 px-3">Customer Consignee</th>
              <th className="py-2.5 px-3 text-center">Severity</th>
              <th className="py-2.5 px-3">Defect Description</th>
              <th className="py-2.5 px-3 text-center">Suspected Serials</th>
              <th className="py-2.5 px-3">Notice Date</th>
              <th className="py-2.5 px-3 text-right">Audit Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-red-100">
            {containmentNotices.map((n) => (
              <tr key={n.id} className="hover:bg-red-50/30 transition-colors">
                <td className="py-2.5 px-3 font-mono font-bold text-red-950 whitespace-nowrap">
                  {n.noticeNumber}
                </td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">
                  {n.targetCustomerName}
                </td>
                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                    n.severity === 'CRITICAL'
                      ? 'bg-red-200 text-red-900 border border-red-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {n.severity}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate italic">
                  {n.defectDescription}
                </td>
                <td className="py-2.5 px-3 text-center font-bold text-red-900 whitespace-nowrap">
                  {n.suspectedSerialNumbers.length} units
                </td>
                <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                  {n.issueDate}
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onExportNoticeCSV(n)}
                    className="inline-flex items-center gap-1.5 text-emerald-800 hover:text-emerald-950 font-bold bg-white px-2.5 py-1 rounded-md border border-emerald-300 hover:bg-emerald-50 transition-colors shadow-2xs"
                    title="Export recall notice details, production dates, product serials, and customer details as CSV"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Export CSV</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
