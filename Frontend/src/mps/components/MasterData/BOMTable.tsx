import React from 'react';
import { ChevronLeft, ChevronRight, Edit2, Loader2, Trash2 } from 'lucide-react';
import { BOMItem } from '../../types';
import { BOMLineDTO } from '../../services/bomService';

interface BOMTableProps {
  loading: boolean;
  apiData: BOMLineDTO[];
  displayData: BOMItem[];
  canManage: boolean;
  saving: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (dto: BOMLineDTO) => void;
  onDelete: (id: number) => void;
}

export const BOMTable: React.FC<BOMTableProps> = ({
  loading,
  apiData,
  displayData,
  canManage,
  saving,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onEdit,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    {loading && apiData.length === 0 ? (
      <div className="py-16 text-center text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-blue-500" />
        <p className="text-sm font-medium">Loading BOM data from server...</p>
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
              <th className="py-3.5 px-4">Finished Good (FG)</th>
              <th className="py-3.5 px-4">Component Code</th>
              <th className="py-3.5 px-4">Component Description</th>
              <th className="py-3.5 px-4 text-center">Category</th>
              <th className="py-3.5 px-4 text-right">Usage / FG</th>
              <th className="py-3.5 px-4 text-center">UOM</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {displayData.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No BOM records matching your search or filters.
                </td>
              </tr>
            ) : (
              displayData.map((bom) => (
                <tr key={bom.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded font-mono text-xs border border-blue-200 font-bold">
                        {bom.fgCode}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{bom.fgDescription}</div>
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-800">
                    {bom.componentCode}
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">
                    {bom.componentDescription}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                        bom.category === 'PM'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {bom.category || 'RM'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                    {bom.qty}
                  </td>
                  <td className="py-3 px-4 text-center text-xs font-medium text-slate-500">
                    {bom.uom}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!canManage ? (
                        <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              const dto = apiData.find((d) => String(d.id) === bom.id);
                              if (dto) onEdit(dto);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Edit BOM item"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDelete(Number(bom.id))}
                            disabled={saving}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                            title="Delete BOM item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )}

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 text-sm">
        <span className="text-slate-600">
          Page <span className="font-bold text-slate-900">{currentPage}</span> of {totalPages} ({totalCount} total)
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onFetchPage(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <button
            onClick={() => onFetchPage(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )}
  </div>
);
