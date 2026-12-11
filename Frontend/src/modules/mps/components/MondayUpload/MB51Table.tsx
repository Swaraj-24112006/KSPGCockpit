import React from 'react';
import { ArrowDownLeft, Factory, FileText, Lock, Trash2, Truck } from 'lucide-react';
import { MB51TransactionItem } from '../../types';

interface MB51TableProps {
  filteredList: MB51TransactionItem[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectAllCheckboxRef: React.RefObject<HTMLInputElement | null>;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  isTxReadOnly: (tx: MB51TransactionItem) => boolean;
  canUpload: boolean;
  onDelete: (id: string) => void;
}

export const MB51Table: React.FC<MB51TableProps> = ({
  filteredList,
  searchTerm,
  setSearchTerm,
  selectAllCheckboxRef,
  isAllSelected,
  onToggleSelectAll,
  selectedIds,
  onToggleSelect,
  isTxReadOnly,
  canUpload,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
            <th className="py-3.5 px-4 w-12 text-center">
              <div className="flex items-center justify-center">
                <input
                  type="checkbox"
                  ref={selectAllCheckboxRef}
                  checked={isAllSelected}
                  onChange={onToggleSelectAll}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  title={isAllSelected ? 'Deselect all visible records' : 'Select all visible records'}
                />
              </div>
            </th>
            <th className="py-3.5 px-4">Material Doc</th>
            <th className="py-3.5 px-4">Posting Date</th>
            <th className="py-3.5 px-4 text-center">Movement Type</th>
            <th className="py-3.5 px-4">Classification</th>
            <th className="py-3.5 px-4">Part Number</th>
            <th className="py-3.5 px-4">Material Description</th>
            <th className="py-3.5 px-4 text-right">Quantity</th>
            <th className="py-3.5 px-4 text-center">UOM</th>
            <th className="py-3.5 px-4">SLOC</th>
            <th className="py-3.5 px-4">Partner / Line / Vendor</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filteredList.length === 0 ? (
            <tr>
              <td colSpan={12} className="py-12 text-center">
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <FileText className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm font-medium text-slate-600">No SAP MB51 material documents found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {searchTerm ? 'Try adjusting your search criteria' : 'Upload MB51 export file or add a record to get started'}
                  </p>
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                    >
                      Clear search filter
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ) : (
            filteredList.map((tx) => {
              const isReadOnly = isTxReadOnly(tx);
              const isFG101 = tx.classification === 'FG_PRODUCTION_RECEIPT';
              const isRM101 = tx.classification === 'RMPM_RECEIPT';
              const isDisp601 = tx.classification === 'FG_DISPATCH';
              const isSelected = selectedIds.has(tx.id);

              return (
                <tr
                  key={tx.id}
                  className={`transition-colors ${
                    isReadOnly
                      ? 'bg-slate-50/70 text-slate-500'
                      : isSelected
                      ? 'bg-blue-50/70 hover:bg-blue-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 px-4 w-12 text-center">
                    <div className="flex items-center justify-center">
                      {isReadOnly ? (
                        <div title={`Read-Only: Posting date (${tx.postingDate}) is before MB52 baseline. Cannot modify.`}>
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                      ) : (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect(tx.id)}
                          className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                          aria-label={`Select ${tx.materialDocument}`}
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 text-xs">
                    <span
                      className={`px-1.5 py-0.5 rounded border ${
                        isReadOnly ? 'bg-slate-100 text-slate-600 border-slate-300' : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      {tx.materialDocument}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600">{tx.postingDate}</td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded font-mono text-xs font-bold ${
                        tx.movementType === '101' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {tx.movementType}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {isFG101 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-semibold border border-blue-200">
                        <Factory className="w-3 h-3 text-blue-600" />
                        101 FG Production
                      </span>
                    )}
                    {isRM101 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-semibold border border-emerald-200">
                        <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
                        101 RM/PM Inward
                      </span>
                    )}
                    {isDisp601 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-semibold border border-purple-200">
                        <Truck className="w-3 h-3 text-purple-600" />
                        601 FG Dispatch
                      </span>
                    )}
                    {!isFG101 && !isRM101 && !isDisp601 && (
                      <span className="text-xs text-slate-500 font-medium">Other</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 text-xs">{tx.partNumber}</td>
                  <td className="py-3 px-4 text-slate-700 font-medium text-xs">{tx.materialDescription}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">{tx.quantity.toLocaleString()}</td>
                  <td className="py-3 px-4 text-center text-xs font-medium text-slate-500">{tx.uom}</td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600">{tx.storageLocation}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{tx.vendorOrCustomer || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    {!canUpload ? (
                      <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                    ) : isReadOnly ? (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 border border-slate-200 rounded text-xs text-slate-400 font-medium"
                        title={`Read-Only: Posting date (${tx.postingDate}) is before MB52 baseline. Cannot delete.`}
                      >
                        <Lock className="w-3 h-3 text-slate-400" />
                        Locked
                      </span>
                    ) : (
                      <button
                        onClick={() => onDelete(tx.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        title="Delete transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
