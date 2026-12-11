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
import {
  VendorDeliveryScheduleChangeLog,
  FGPlanFreezeItem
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
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end transition-opacity duration-300">
      <div
        className={`bg-white h-full shadow-2xl flex flex-col transition-all duration-300 ease-in-out border-l border-slate-200 ${
          isExpandedFull ? 'w-full md:w-[90vw]' : 'w-full md:w-[620px] lg:w-[680px]'
        }`}
      >
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-600/30 border border-indigo-500/40 text-indigo-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">
                  {filter?.title || 'Data Point Change History'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-indigo-300 text-xs font-mono font-semibold border border-slate-700">
                  {filteredLogs.length} {filteredLogs.length === 1 ? 'event' : 'events'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Timestamped audit log of schedule adjustments, date shifts, and plan modifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <button
              type="button"
              onClick={() => setIsExpandedFull(!isExpandedFull)}
              className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              title={isExpandedFull ? 'Restore normal drawer width' : 'Expand drawer width'}
            >
              {isExpandedFull ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredLogs.length === 0}
              className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors cursor-pointer disabled:opacity-40"
              title="Export filtered logs to CSV"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
              title="Close history drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {filter && (filter.poNumber || filter.componentCode) && (
          <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between text-xs text-indigo-950 shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-indigo-900">Filtered Target:</span>
              {filter.poNumber && (
                <span className="px-1.5 py-0.5 rounded bg-indigo-200/80 font-mono font-bold text-indigo-900">
                  PO: {filter.poNumber}
                </span>
              )}
              {filter.componentCode && (
                <span className="px-1.5 py-0.5 rounded bg-indigo-200/80 font-mono font-bold text-indigo-900">
                  Part: {filter.componentCode}
                </span>
              )}
              {filter.componentDescription && (
                <span className="text-slate-600 truncate">({filter.componentDescription})</span>
              )}
            </div>

            {onClearFilter && (
              <button
                type="button"
                onClick={onClearFilter}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer shrink-0 ml-2"
              >
                View All History
              </button>
            )}
          </div>
        )}

        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by PO#, Part, Buyer, Field, Reason, or Previous/Current Value..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-8 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-slate-500 font-medium mr-1 text-xs uppercase tracking-wider">
              Filter:
            </span>
            {([
              ['ALL', 'All Events', 'bg-slate-800 text-white'],
              ['DATE', 'Date Shifts', 'bg-indigo-600 text-white'],
              ['QTY', 'Quantity Adjustments', 'bg-emerald-600 text-white'],
              ['STATUS', 'Status / Cancellations', 'bg-amber-600 text-white']
            ] as const).map(([key, label, activeCls]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(key)}
                className={`px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition-colors ${
                  selectedCategory === key
                    ? activeCls
                    : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-400">
                <History className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-700">No modification records found</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {searchTerm || selectedCategory !== 'ALL'
                  ? 'No entries match your current search and filter criteria.'
                  : 'This data point has not been modified since the initial MRP schedule import.'}
              </p>
              {(searchTerm || selectedCategory !== 'ALL' || filter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('ALL');
                    if (onClearFilter) onClearFilter();
                  }}
                  className="mt-3 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  Clear Filters & Show All
                </button>
              )}
            </div>
          ) : (
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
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

        <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="text-xs">Audit records are immutable and cryptographically logged for traceability.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-semibold cursor-pointer"
          >
            Close History
          </button>
        </div>
      </div>
    </div>
  );
};
