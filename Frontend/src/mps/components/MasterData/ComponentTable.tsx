import React from 'react';
import { ChevronLeft, ChevronRight, Edit2, Loader2, Package, Share2, Trash2 } from 'lucide-react';
import { ComponentDTO } from '../../services/componentService';

interface ComponentTableProps {
  data: ComponentDTO[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (item: ComponentDTO) => void;
  onDelete: (item: ComponentDTO) => void;
}

export const ComponentTable: React.FC<ComponentTableProps> = ({
  data,
  loading,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onEdit,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
            <th className="py-3 px-4">Component Code</th>
            <th className="py-3 px-4">Description</th>
            <th className="py-3 px-4 text-center">Category</th>
            <th className="py-3 px-4 text-center">UOM</th>
            <th className="py-3 px-4 text-center">Common Part?</th>
            <th className="py-3 px-4 text-center">Status</th>
            <th className="py-3 px-4 text-center">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {loading && data.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-12 text-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                Loading RM/PM components...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-12 text-center text-slate-500">
                <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                No components found matching your filter criteria.
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr
                key={item.component_code}
                className={`hover:bg-teal-50/40 transition-colors ${!item.is_active ? 'opacity-60 bg-slate-50/60' : ''}`}
              >
                <td className="py-3 px-4 font-mono font-bold text-teal-700">
                  {item.component_code}
                </td>
                <td className="py-3 px-4 font-medium text-slate-900 max-w-md truncate">
                  {item.component_description}
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold ${
                      item.category === 'PM'
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {item.category}
                  </span>
                </td>
                <td className="py-3 px-4 text-center font-mono text-xs text-slate-600">
                  {item.uom}
                </td>
                <td className="py-3 px-4 text-center">
                  {item.is_common_part ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <Share2 className="w-3 h-3" />
                      Shared in {item.shared_in_fgs_count} FGs
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium">Single FG</span>
                  )}
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      item.is_active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {item.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => onEdit(item)}
                      className="p-1.5 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                      title="Edit Component"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(item)}
                      className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Component"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    {totalPages > 1 && (
      <div className="flex items-center justify-between p-4 border-t border-slate-200 text-sm text-slate-600">
        <div>
          Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
          <strong className="text-slate-900">{totalPages}</strong> ({totalCount} total)
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onFetchPage(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            onClick={() => onFetchPage(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )}
  </div>
);
