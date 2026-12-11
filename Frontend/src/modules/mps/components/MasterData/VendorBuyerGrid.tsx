import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Mail,
  PackageCheck,
  Phone,
  Trash2,
  UserCheck
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Spinner } from '../../../../ui';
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
      <Card>
        <div className="flex flex-col items-center justify-center py-8 text-ink-muted">
          <Spinner size="lg" className="text-brand mb-3" />
          <p className="text-sm font-medium">Loading vendor-buyer mappings from server...</p>
        </div>
      </Card>
    ) : displayItems.length === 0 ? (
      <Card>
        <EmptyState
          title="No vendor relationships found"
          body="Try adjusting your search query, category filter, or add a new vendor relationship mapping."
        />
      </Card>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayItems.map((item) => (
          <Card
            key={item.id}
            stripe={!item.is_active ? 'warn' : undefined}
            className={`flex flex-col justify-between ${!item.is_active ? 'opacity-75' : ''}`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span
                    className="font-code text-xs font-semibold px-2 py-1 rounded-md bg-brand-tint text-brand-ink border border-line shrink-0 max-w-[140px] truncate"
                    title={item.vendor_code}
                  >
                    {item.vendor_code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-ink text-sm truncate" title={item.vendor_name}>
                        {item.vendor_name}
                      </h3>
                      {!item.is_active && (
                        <Badge tone="danger">Inactive</Badge>
                      )}
                    </div>
                    <div className="text-xs text-ink-muted flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="truncate max-w-[150px]">{item.city || 'Domestic supplier'}</span>
                      {item.gst_no && <span className="font-code text-xs text-ink-muted shrink-0">• GST: {item.gst_no}</span>}
                    </div>
                  </div>
                </div>
                <Badge tone={item.category === 'PM' ? 'info' : 'neutral'} className="shrink-0">
                  {item.category}
                </Badge>
              </div>

              <div className="bg-sunken/60 p-3 rounded-md border border-line my-3">
                <div className="text-xs font-medium text-ink-muted flex items-center gap-1.5 mb-1">
                  <UserCheck className="w-3.5 h-3.5 text-brand" />
                  Assigned buyer / supply planner
                </div>
                <div className="text-sm font-semibold text-ink">{item.buyer_name}</div>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-ink-muted">
                  {item.buyer_email && (
                    <div className="flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>{item.buyer_email}</span>
                    </div>
                  )}
                  {item.buyer_phone && (
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>{item.buyer_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <div className="text-xs font-medium text-ink-muted mb-1.5 flex items-center gap-1">
                  <PackageCheck className="w-3.5 h-3.5" />
                  Supplied part numbers ({item.supplied_components.length})
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {item.supplied_components.map((part) => (
                    <span
                      key={part}
                      className="px-2 py-0.5 bg-sunken text-ink rounded-sm font-code text-xs border border-line font-medium"
                    >
                      {part}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between mt-2 text-xs text-ink-muted">
              <div className="flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-brand" />
                Lead time: <span className="font-semibold text-ink tabular-nums">{item.lead_time_days} days</span>
              </div>

              <div className="flex items-center gap-1">
                {!canManage ? (
                  <span className="text-xs text-ink-muted">Read-only</span>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Edit2}
                      onClick={() => onEdit(item)}
                      title="Edit vendor and buyer"
                      aria-label={`Edit ${item.vendor_code}`}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      onClick={() => onDelete(item)}
                      className="text-danger-ink hover:bg-danger-tint"
                      title="Delete vendor"
                      aria-label={`Delete ${item.vendor_code}`}
                    />
                  </>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    )}

    {totalPages > 1 && (
      <Card>
        <div className="flex items-center justify-between text-sm text-ink-muted">
          <div>
            Page <strong className="text-ink tabular-nums">{currentPage}</strong> of{' '}
            <strong className="text-ink tabular-nums">{totalPages}</strong> ({totalCount} total vendors)
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={ChevronLeft}
              onClick={() => onFetchPage(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onFetchPage(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    )}
  </>
);
