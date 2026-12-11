import React, { useState, useMemo } from 'react';
import {
  History,
  X,
  Search,
  Download,
  Maximize2,
  Minimize2,
  ShieldCheck
} from 'lucide-react';
import { Badge, Button, EmptyState, Input } from '../../../../ui';
import {
  FGPlanFreezeItem,
  VendorDeliveryScheduleChangeLog
} from '../../types';
import { HistoryTimelineItem } from './HistoryTimelineItem';

export interface HistoryDrawerFilter {
  poNumber?: string;
  componentCode?: string;
  componentDescription?: string;
  vendorName?: string;
  title?: string;
}

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filter?: HistoryDrawerFilter | null;
  onClearFilter?: () => void;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  planFreezeList?: FGPlanFreezeItem[];
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  filter,
  onClearFilter,
  deliveryScheduleChangeLogs
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isExpandedFull, setIsExpandedFull] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    let list = [...deliveryScheduleChangeLogs];

    if (filter) {
      if (filter.poNumber) {
        list = list.filter(
          (log) =>
            log.poNumber?.toLowerCase() === filter.poNumber?.toLowerCase() ||
            log.scheduleId === filter.poNumber
        );
      } else if (filter.componentCode) {
        list = list.filter(
          (log) => log.componentCode?.toLowerCase() === filter.componentCode?.toLowerCase()
        );
      }
    }

    if (selectedCategory === 'DATE') {
      list = list.filter(
        (log) =>
          log.fieldChanged.toLowerCase().includes('date') ||
          log.fieldChanged.toLowerCase().includes('arrival')
      );
    } else if (selectedCategory === 'QTY') {
      list = list.filter(
        (log) =>
          log.fieldChanged.toLowerCase().includes('qty') ||
          log.fieldChanged.toLowerCase().includes('quantity')
      );
    } else if (selectedCategory === 'STATUS') {
      list = list.filter(
        (log) =>
          log.fieldChanged.toLowerCase().includes('status') ||
          log.fieldChanged.toLowerCase().includes('cancelled')
      );
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (log) =>
          log.poNumber?.toLowerCase().includes(q) ||
          log.componentCode?.toLowerCase().includes(q) ||
          log.componentDescription?.toLowerCase().includes(q) ||
          log.vendorName?.toLowerCase().includes(q) ||
          log.changedBy?.toLowerCase().includes(q) ||
          log.fieldChanged?.toLowerCase().includes(q) ||
          log.reasonForChange?.toLowerCase().includes(q) ||
          String(log.oldValue).toLowerCase().includes(q) ||
          String(log.newValue).toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());
  }, [deliveryScheduleChangeLogs, filter, selectedCategory, searchTerm]);

  const handleCopyLog = (log: VendorDeliveryScheduleChangeLog) => {
    const text = `[AUDIT LOG] ${log.changedAt}\nUser: ${log.changedBy}\nPO: ${log.poNumber} | Component: ${log.componentCode} (${log.vendorName})\nField: ${log.fieldChanged}\nPrevious: ${log.oldValue}\nCurrent: ${log.newValue}\nReason: ${log.reasonForChange}`;
    navigator.clipboard.writeText(text);
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = [
      'Timestamp',
      'Modified By',
      'PO Number',
      'Component Code',
      'Component Description',
      'Vendor Name',
      'Field Changed',
      'Previous Value',
      'Current Value',
      'Reason For Change'
    ];

    const rows = filteredLogs.map((log) => [
      `"${log.changedAt}"`,
      `"${log.changedBy}"`,
      `"${log.poNumber}"`,
      `"${log.componentCode}"`,
      `"${log.componentDescription || ''}"`,
      `"${log.vendorName || ''}"`,
      `"${log.fieldChanged}"`,
      `"${String(log.oldValue).replace(/"/g, '""')}"`,
      `"${String(log.newValue).replace(/"/g, '""')}"`,
      `"${log.reasonForChange.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `audit_history_${filter?.poNumber || filter?.componentCode || 'all'}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-ink/40 flex justify-end">
      <div
        className={`bg-surface h-full shadow-overlay flex flex-col border-l border-line ${
          isExpandedFull ? 'w-full md:w-[90vw]' : 'w-full md:w-[620px] lg:w-[680px]'
        }`}
      >
        <div className="px-5 py-4 bg-sunken text-ink flex items-center justify-between border-b border-line shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-brand-tint text-brand-ink">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-ink">
                  {filter?.title || 'Data point change history'}
                </h3>
                <Badge tone="info">
                  <span className="tabular-nums">
                    {filteredLogs.length} {filteredLogs.length === 1 ? 'event' : 'events'}
                  </span>
                </Badge>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Timestamped audit log of schedule adjustments, date shifts, and plan modifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsExpandedFull(!isExpandedFull)}
              title={isExpandedFull ? 'Restore normal drawer width' : 'Expand drawer width'}
              aria-label={isExpandedFull ? 'Restore normal drawer width' : 'Expand drawer width'}
            >
              {isExpandedFull ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleExportCSV}
              disabled={filteredLogs.length === 0}
              title="Export filtered logs to CSV"
              aria-label="Export filtered logs to CSV"
            >
              <Download className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              title="Close history drawer"
              aria-label="Close history drawer"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {filter && (filter.poNumber || filter.componentCode) && (
          <div className="px-4 py-2 bg-brand-tint border-b border-line flex items-center justify-between text-xs text-ink shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-brand-ink">Filtered target:</span>
              {filter.poNumber && (
                <Badge tone="info">
                  <span className="font-code">PO: {filter.poNumber}</span>
                </Badge>
              )}
              {filter.componentCode && (
                <Badge tone="info">
                  <span className="font-code">Part: {filter.componentCode}</span>
                </Badge>
              )}
              {filter.componentDescription && (
                <span className="text-ink-muted truncate">({filter.componentDescription})</span>
              )}
            </div>

            {onClearFilter && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearFilter}
                className="shrink-0 ml-2"
              >
                View all history
              </Button>
            )}
          </div>
        )}

        <div className="p-3 bg-sunken border-b border-line space-y-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by PO#, part, buyer, field, reason, or previous/current value..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-8"
            />
            {searchTerm && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearchTerm('')}
                className="absolute right-1 top-1/2 -translate-y-1/2"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-ink-muted font-medium mr-1 text-xs">Filter:</span>
            {([
              ['ALL', 'All events'],
              ['DATE', 'Date shifts'],
              ['QTY', 'Quantity adjustments'],
              ['STATUS', 'Status / cancellations']
            ] as const).map(([key, label]) => (
              <Button
                key={key}
                type="button"
                variant={selectedCategory === key ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setSelectedCategory(key)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-canvas">
          {filteredLogs.length === 0 ? (
            <EmptyState
              title="No modification records found"
              body={
                searchTerm || selectedCategory !== 'ALL'
                  ? 'No entries match your current search and filter criteria.'
                  : 'This data point has not been modified since the initial MRP schedule import.'
              }
              action={
                (searchTerm || selectedCategory !== 'ALL' || filter) ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedCategory('ALL');
                      if (onClearFilter) onClearFilter();
                    }}
                  >
                    Clear filters and show all
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-line">
              {filteredLogs.map((log) => (
                <HistoryTimelineItem
                  key={log.id}
                  log={log}
                  copiedId={copiedId}
                  onCopy={handleCopyLog}
                />
              ))}
            </div>
          )}
        </div>

        <div className="p-3 bg-surface border-t border-line flex items-center justify-between text-xs text-ink-muted shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-ok-ink shrink-0" />
            <span className="text-xs">
              Audit records are immutable and logged for traceability.
            </span>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close history
          </Button>
        </div>
      </div>
    </div>
  );
};
