import React from 'react';
import { AlertTriangle, Boxes, CheckCircle2, Edit2, Lock, Trash2 } from 'lucide-react';
import { StockReportItem } from '../../types';

interface StockReportTableProps {
  filteredStocks: StockReportItem[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectAllCheckboxRef: React.RefObject<HTMLInputElement | null>;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  isItemReadOnly: (item: StockReportItem) => boolean;
  openingStockDate: string;
  canUpload: boolean;
  onEdit: (item: StockReportItem) => void;
  onDelete: (id: string) => void;
}

export const StockReportTable: React.FC<StockReportTableProps> = ({
  filteredStocks,
  searchTerm,
  setSearchTerm,
  selectAllCheckboxRef,
  isAllSelected,
  onToggleSelectAll,
  selectedIds,
  onToggleSelect,
  isItemReadOnly,
  openingStockDate,
  canUpload,
  onEdit,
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
                  className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                  title={isAllSelected ? 'Deselect all visible records' : 'Select all visible records'}
                />
              </div>
            </th>
            <th className="py-3.5 px-4">Part Number</th>
            <th className="py-3.5 px-4">Material Description</th>
            <th className="py-3.5 px-4 text-center">Type</th>
            <th className="py-3.5 px-4 text-right">Unrestricted Stock</th>
            <th className="py-3.5 px-4 text-right">In Quality</th>
            <th className="py-3.5 px-4 text-right">Safety Stock</th>
            <th className="py-3.5 px-4 text-center">UOM</th>
            <th className="py-3.5 px-4">Storage Location</th>
            <th className="py-3.5 px-4 text-center">Opening Date</th>
            <th className="py-3.5 px-4 text-center">Stock Health</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filteredStocks.length === 0 ? (
            <tr>
              <td colSpan={12} className="py-12 text-center">
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <Boxes className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm font-medium text-slate-600">No stock records found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {searchTerm ? 'Try adjusting your search criteria' : 'Upload MB52 stock report or add a record to get started'}
                  </p>
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors"
                    >
                      Clear search filter
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ) : (
            filteredStocks.map((stock) => {
              const isReadOnly = isItemReadOnly(stock);
              const isLow = !isReadOnly && stock.unrestrictedStock < stock.safetyStock;
              const isSelected = selectedIds.has(stock.id);

              return (
                <tr
                  key={stock.id}
                  className={`transition-colors ${
                    isReadOnly
                      ? 'bg-slate-50/70 text-slate-500'
                      : isSelected
                      ? 'bg-teal-50/70 hover:bg-teal-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 px-4 w-12 text-center">
                    <div className="flex items-center justify-center">
                      {isReadOnly ? (
                        <div title="Read-Only: Historical data before MB52 upload baseline is locked">
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                      ) : (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect(stock.id)}
                          className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                          aria-label={`Select ${stock.partNumber}`}
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 text-xs">
                    <span
                      className={`px-1.5 py-0.5 rounded border ${
                        isReadOnly
                          ? 'bg-slate-100 text-slate-600 border-slate-300'
                          : stock.materialType === 'FG'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      {stock.partNumber}
                    </span>
                  </td>
                  <td className={`py-3 px-4 font-medium text-xs ${isReadOnly ? 'text-slate-500 italic' : 'text-slate-800'}`}>
                    {stock.materialDescription}
                    {stock.isPreviousUpload && (
                      <span className="ml-2 text-xs text-slate-400 font-normal">(Zeroed Previous Upload)</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        isReadOnly
                          ? 'bg-slate-200 text-slate-600'
                          : stock.materialType === 'FG'
                          ? 'bg-blue-100 text-blue-800'
                          : stock.materialType === 'PM'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {stock.materialType}
                    </span>
                  </td>
                  <td className={`py-3 px-4 text-right font-mono font-bold ${isReadOnly ? 'text-slate-400' : 'text-slate-900'}`}>
                    {stock.unrestrictedStock.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-500 text-xs">
                    {stock.inQualityInsp.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600 text-xs">
                    {stock.safetyStock.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-center text-xs font-medium text-slate-500">{stock.uom}</td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600">{stock.storageLocation}</td>
                  <td className="py-3 px-4 text-center font-mono text-xs text-slate-600">
                    {stock.stockDate || stock.lastUpdated?.slice(0, 10) || openingStockDate}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {isReadOnly ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs font-semibold border border-slate-300">
                        <Lock className="w-3 h-3 text-slate-500" />
                        {stock.isPreviousUpload ? 'Zeroed Past' : 'Read-Only'}
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-xs font-semibold border border-amber-200">
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs font-semibold border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Active Baseline
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!canUpload ? (
                        <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                      ) : isReadOnly ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 border border-slate-200 rounded text-xs text-slate-400 font-medium"
                          title={`Read-Only: Upload date (${stock.stockDate || openingStockDate}) is prior to active baseline. Data before upload is locked.`}
                        >
                          <Lock className="w-3 h-3 text-slate-400" />
                          Locked
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={() => onEdit(stock)}
                            className="p-1.5 text-slate-400 hover:text-teal-600 rounded transition-colors"
                            title="Edit Stock"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDelete(stock.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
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
