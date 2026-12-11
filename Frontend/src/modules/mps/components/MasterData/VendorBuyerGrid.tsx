import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Loader2,
  Mail,
  PackageCheck,
  Phone,
  Trash2,
  UserCheck,
  Users
} from 'lucide-react';
import { VendorBuyerDTO } from '../../services/vendorBuyerService';

interface VendorBuyerGridProps {
  loading: boolean;
  displayItems: VendorBuyerDTO[];
  canManage: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (item: VendorBuyerDTO) => void;
  onDelete: (item: VendorBuyerDTO) => void;
}

export const VendorBuyerGrid: React.FC<VendorBuyerGridProps> = ({
  loading,
  displayItems,
  canManage,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onEdit,
  onDelete
}) => (
  <>
    {loading && displayItems.length === 0 ? (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-slate-200">
        <Loader2 className="w-8 h-8 text-amber-600 animate-spin mb-3" />
        <p className="text-sm text-slate-500 font-medium">Loading vendor-buyer mappings from server...</p>
      </div>
    ) : displayItems.length === 0 ? (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-slate-200 text-center">
        <Users className="w-12 h-12 text-slate-300 mb-3" />
        <h3 className="text-base font-semibold text-slate-800">No vendor relationships found</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          Try adjusting your search query, category filter, or add a new vendor relationship mapping.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayItems.map((item) => (
          <div
            key={item.id}
            className={`bg-white rounded-xl border p-5 shadow-sm hover:border-amber-300 transition-all flex flex-col justify-between ${
              !item.is_active ? 'opacity-70 bg-slate-50 border-slate-200' : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div
                    className="min-h-[2.25rem] min-w-[2.25rem] px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-mono font-bold flex items-center justify-center text-xs border border-amber-200 shrink-0 whitespace-nowrap max-w-[140px] truncate shadow-xs"
                    title={item.vendor_code}
                  >
                    <span className="truncate">{item.vendor_code}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-sm truncate" title={item.vendor_name}>
                        {item.vendor_name}
                      </h3>
                      {!item.is_active && (
                        <span className="text-xs uppercase font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                          Inactive
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="truncate max-w-[150px]">{item.city || 'Domestic Supplier'}</span>
                      {item.gst_no && <span className="font-mono text-xs text-slate-400 shrink-0">• GST: {item.gst_no}</span>}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-semibold shrink-0 ml-1 ${
                    item.category === 'PM'
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {item.category}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 my-3">
                <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
                  <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                  Assigned Buyer / Supply Planner
                </div>
                <div className="text-sm font-bold text-slate-900">{item.buyer_name}</div>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                  {item.buyer_email && (
                    <div className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{item.buyer_email}</span>
                    </div>
                  )}
                  {item.buyer_phone && (
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{item.buyer_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <div className="text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                  <PackageCheck className="w-3.5 h-3.5 text-slate-400" />
                  Supplied Part Numbers ({item.supplied_components.length})
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {item.supplied_components.map((part) => (
                    <span
                      key={part}
                      className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-mono text-xs border border-slate-200 font-semibold"
                    >
                      {part}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-2 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Lead Time: <span className="font-bold text-slate-900">{item.lead_time_days} Days</span>
              </div>

              <div className="flex items-center gap-1">
                {!canManage ? (
                  <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                ) : (
                  <>
                    <button
                      onClick={() => onEdit(item)}
                      className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                      title="Edit Vendor & Buyer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(item)}
                      className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Vendor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

    {totalPages > 1 && (
      <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm text-sm text-slate-600">
        <div>
          Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
          <strong className="text-slate-900">{totalPages}</strong> ({totalCount} total vendors)
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onFetchPage(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            onClick={() => onFetchPage(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )}
  </>
);
