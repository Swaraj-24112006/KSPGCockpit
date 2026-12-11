import React from 'react';
import {
  User,
  Clock,
  Calendar,
  AlertTriangle,
  Copy,
  Check,
  Layers
} from 'lucide-react';
import { VendorDeliveryScheduleChangeLog } from '../../types';

interface HistoryTimelineItemProps {
  log: VendorDeliveryScheduleChangeLog;
  copiedId: string | null;
  onCopy: (log: VendorDeliveryScheduleChangeLog) => void;
}

export const HistoryTimelineItem: React.FC<HistoryTimelineItemProps> = ({
  log,
  copiedId,
  onCopy
}) => {
  const isDateChange = log.fieldChanged.toLowerCase().includes('date') || log.fieldChanged.toLowerCase().includes('arrival');
  const isQtyChange = log.fieldChanged.toLowerCase().includes('qty') || log.fieldChanged.toLowerCase().includes('quantity');
  const isCancel = log.fieldChanged.toLowerCase().includes('cancel') || String(log.newValue).includes('CANCEL');

  return (
    <div className="relative group">
      {/* Timeline Node Icon */}
      <div
        className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-transform group-hover:scale-110 shadow-2xs ${
          isCancel
            ? 'bg-rose-500 border-white text-white'
            : isDateChange
            ? 'bg-indigo-600 border-white text-white'
            : isQtyChange
            ? 'bg-emerald-600 border-white text-white'
            : 'bg-slate-700 border-white text-white'
        }`}
      >
        {isCancel ? (
          <AlertTriangle className="w-2.5 h-2.5" />
        ) : isDateChange ? (
          <Calendar className="w-2.5 h-2.5" />
        ) : isQtyChange ? (
          <Layers className="w-2.5 h-2.5" />
        ) : (
          <Clock className="w-2.5 h-2.5" />
        )}
      </div>

      {/* Change Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs hover:shadow-xs transition-shadow space-y-2.5">
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-900 text-xs flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{log.changedBy}</span>
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>{log.changedAt}</span>
              </span>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span className="font-mono font-semibold text-slate-700">{log.poNumber}</span>
              <span>•</span>
              <span className="font-mono text-slate-600">{log.componentCode}</span>
              {log.vendorName && <span>• {log.vendorName}</span>}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${
                isCancel
                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                  : isDateChange
                  ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                  : isQtyChange
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              {log.fieldChanged.split(';')[0] || log.fieldChanged}
            </span>

            <button
              type="button"
              onClick={() => onCopy(log)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100 cursor-pointer"
              title="Copy log entry to clipboard"
            >
              {copiedId === log.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Previous vs. Current Values Side-by-Side Comparison */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="bg-rose-50/70 border border-rose-200 rounded p-2 text-rose-950 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-800">
              <span>Previous Value</span>
              <span className="text-rose-500 font-normal">Before</span>
            </div>
            <div className="font-mono font-semibold text-rose-900 text-xs break-words">
              {String(log.oldValue)}
            </div>
          </div>

          <div className="bg-emerald-50/80 border border-emerald-200 rounded p-2 text-emerald-950 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-800">
              <span>Current Value</span>
              <span className="text-emerald-600 font-normal">After</span>
            </div>
            <div className="font-mono font-bold text-emerald-900 text-xs break-words">
              {String(log.newValue)}
            </div>
          </div>
        </div>

        {/* Reason for Change Callout */}
        {log.reasonForChange && (
          <div className="bg-slate-50 border-l-3 border-indigo-500 px-2.5 py-1.5 rounded-r text-xs text-slate-700">
            <span className="font-semibold text-slate-900 text-xs uppercase tracking-wider block">
              Justification / Reason for Modification:
            </span>
            <span className="italic text-slate-800 mt-0.5 block">
              "{log.reasonForChange}"
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
