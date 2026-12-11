import React from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Edit2, Loader2, Trash2, X } from 'lucide-react';
import { LineCapacityMasterDTO } from '../../services/lineCapacityService';

interface LineCapacityTableProps {
  apiData: LineCapacityMasterDTO[];
  loading: boolean;
  saving: boolean;
  canManage: boolean;
  inlineEditFg: string | null;
  inlineOutput: string;
  setInlineOutput: (val: string) => void;
  inlineEfficiency: string;
  setInlineEfficiency: (val: string) => void;
  defaultEffPctInput: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onStartEdit: (row: LineCapacityMasterDTO) => void;
  onCancelEdit: () => void;
  onSaveEdit: (fgCode: string) => void;
  onDelete: (row: LineCapacityMasterDTO) => void;
}

export const LineCapacityTable: React.FC<LineCapacityTableProps> = ({
  apiData,
  loading,
  saving,
  canManage,
  inlineEditFg,
  inlineOutput,
  setInlineOutput,
  inlineEfficiency,
  setInlineEfficiency,
  defaultEffPctInput,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
            <th className="py-3 px-4">Line</th>
            <th className="py-3 px-4">Mini Factory</th>
            <th className="py-3 px-4">FG Code (Part no.)</th>
            <th className="py-3 px-4">Description</th>
            <th className="py-3 px-4 text-right">Output / Hr</th>
            <th className="py-3 px-4 text-right">Line Efficiency %</th>
            <th className="py-3 px-4 text-right">Effective Output / Hr</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-sm">
          {loading && apiData.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-slate-500">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                  <span>Loading line capacity records...</span>
                </div>
              </td>
            </tr>
          ) : apiData.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-slate-500">
                <div className="flex flex-col items-center gap-2">
                  <AlertCircle className="w-8 h-8 text-slate-300" />
                  <p className="font-medium text-slate-700">No line capacity records found</p>
                  <p className="text-xs text-slate-400">
                    Download the CSV template, upload capacities, or add an FG rate manually.
                  </p>
                </div>
              </td>
            </tr>
          ) : (
            apiData.map((row) => {
              const isEditing = inlineEditFg === row.fg_code;
              const isDefaultEff = row.efficiency === null || row.efficiency === undefined;
              return (
                <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800">
                      {row.line || 'Unassigned'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {row.mini_factory || '—'}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {row.fg_code}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{row.fg_description}</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={inlineOutput}
                        onChange={(e) => setInlineOutput(e.target.value)}
                        className="w-24 px-2 py-1 text-right text-xs font-mono border border-emerald-400 rounded focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    ) : (
                      <span className="font-bold text-slate-900">
                        {Number(row.max_output_per_hr).toLocaleString()}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="100"
                        placeholder={`Default (${defaultEffPctInput}%)`}
                        value={inlineEfficiency}
                        onChange={(e) => setInlineEfficiency(e.target.value)}
                        className="w-28 px-2 py-1 text-right text-xs font-mono border border-emerald-400 rounded focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    ) : isDefaultEff ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        Default ({row.effective_efficiency}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {row.efficiency}%
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                    {Number(row.effective_output_per_hr).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {canManage ? (
                      isEditing ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onSaveEdit(row.fg_code)}
                            disabled={saving}
                            className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                            title="Save"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={onCancelEdit}
                            disabled={saving}
                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onStartEdit(row)}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Inline Edit Rate & Efficiency"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDelete(row)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Rate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )
                    ) : (
                      <span className="text-xs text-slate-400">Read-only</span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
        <div>
          Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
          <strong className="text-slate-900">{totalPages}</strong> ({totalCount} total)
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onFetchPage(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <button
            onClick={() => onFetchPage(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )}
  </div>
);
