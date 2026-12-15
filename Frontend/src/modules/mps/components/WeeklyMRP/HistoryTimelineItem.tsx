import React from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Copy,
  Layers,
  User
} from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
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
  const isDateChange =
    log.fieldChanged.toLowerCase().includes('date') ||
    log.fieldChanged.toLowerCase().includes('arrival');
  const isQtyChange =
    log.fieldChanged.toLowerCase().includes('qty') ||
    log.fieldChanged.toLowerCase().includes('quantity');
  const isCancel =
    log.fieldChanged.toLowerCase().includes('cancel') ||
    String(log.newValue).includes('CANCEL');

  return (
    <div className="relative">
      <div
        className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 border-surface flex items-center justify-center ${
          isCancel
            ? 'bg-danger text-white'
            : isDateChange
            ? 'bg-brand text-white'
            : isQtyChange
            ? 'bg-ok text-white'
            : 'bg-ink-muted text-white'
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

      <Card className="p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2 border-b border-line pb-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-ink text-xs flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-ink-faint" />
                <span>{log.changedBy}</span>
              </span>
              <span className="text-xs text-ink-faint">·</span>
              <span className="text-xs tabular-nums text-ink-muted flex items-center gap-1">
                <Clock className="w-3 h-3 text-ink-faint" />
                <span>{log.changedAt}</span>
              </span>
            </div>
            <div className="text-xs text-ink-muted flex items-center gap-1.5 flex-wrap">
              <span className="font-code font-semibold text-ink">{log.poNumber}</span>
              <span>·</span>
              <span className="font-code text-ink-muted">{log.componentCode}</span>
              {log.vendorName && <span>· {log.vendorName}</span>}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Badge
              tone={isCancel ? 'danger' : isDateChange ? 'info' : isQtyChange ? 'ok' : 'neutral'}
            >
              {log.fieldChanged.split(';')[0] || log.fieldChanged}
            </Badge>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onCopy(log)}
              title="Copy log entry to clipboard"
              aria-label="Copy log entry to clipboard"
            >
              {copiedId === log.id ? (
                <Check className="w-3.5 h-3.5 text-ok-ink" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="bg-danger-tint border border-line rounded-lg p-2 text-danger-ink space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Previous value</span>
              <span className="font-normal opacity-80">Before</span>
            </div>
            <div className="font-medium text-ink text-xs break-words">
              {String(log.oldValue)}
            </div>
          </div>

          <div className="bg-ok-tint border border-line rounded-lg p-2 text-ok-ink space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Current value</span>
              <span className="font-normal opacity-80">After</span>
            </div>
            <div className="font-semibold text-ink text-xs break-words">
              {String(log.newValue)}
            </div>
          </div>
        </div>

        {log.reasonForChange && (
          <div className="bg-sunken border-l-4 border-brand px-2.5 py-1.5 rounded-r text-xs text-ink">
            <span className="font-semibold text-ink text-xs block">
              Justification / reason for modification
            </span>
            <span className="text-ink-muted mt-0.5 block">"{log.reasonForChange}"</span>
          </div>
        )}
      </Card>
    </div>
  );
};
