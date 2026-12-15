import React from 'react';
import { PpsrReport } from '../../../../types';
import { ChevronDown, Eye, Layers, Printer, Users } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { PpsrReviewA3Sheet } from './PpsrReviewA3Sheet';

interface PpsrReviewA3ViewProps {
  reportsCount: number;
  selectedReport: PpsrReport;
  selectedId: string;
  setSelectedId: (id: string) => void;
  pendingList: PpsrReport[];
  closedList: PpsrReport[];
  isPendingCollapsed: boolean;
  setIsPendingCollapsed: (v: boolean) => void;
  isReviewedCollapsed: boolean;
  setIsReviewedCollapsed: (v: boolean) => void;
  setPresentingReport: (r: PpsrReport) => void;
  openReviewModal: (r: PpsrReport) => void;
  onInspectReport?: (r: PpsrReport) => void;
}

export function PpsrReviewA3View({
  reportsCount,
  selectedReport,
  selectedId,
  setSelectedId,
  pendingList,
  closedList,
  isPendingCollapsed,
  setIsPendingCollapsed,
  isReviewedCollapsed,
  setIsReviewedCollapsed,
  setPresentingReport,
  openReviewModal,
  onInspectReport,
}: PpsrReviewA3ViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 space-y-4">
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-brand" />
              <span>PPSR queue</span>
            </span>
            <span className="text-xs text-ink-muted font-medium tabular-nums">
              {reportsCount} total
            </span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setIsPendingCollapsed(!isPendingCollapsed)}
              className="w-full flex items-center justify-between text-xs font-semibold text-warn-ink bg-warn-tint p-2 rounded-md border border-line cursor-pointer"
            >
              <span>Pending committee review ({pendingList.length})</span>
              <ChevronDown className={`w-3.5 h-3.5 transition ${isPendingCollapsed ? '-rotate-90' : ''}`} />
            </button>

            {!isPendingCollapsed && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {pendingList.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full p-3 rounded-lg border text-left cursor-pointer transition ${
                      selectedId === r.id
                        ? 'bg-brand-tint border-brand'
                        : 'bg-surface border-line hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-code font-semibold text-xs text-ink">{r.ppsrNo}</span>
                      <Badge tone="warn">{r.status}</Badge>
                    </div>
                    <p className="text-xs font-semibold text-ink mt-1 line-clamp-1">{r.title}</p>
                    <span className="text-xs text-ink-muted block mt-0.5">
                      {r.plant || 'Pune'} · Line: {r.lineStation || 'ST-3'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() => setIsReviewedCollapsed(!isReviewedCollapsed)}
              className="w-full flex items-center justify-between text-xs font-semibold text-ok-ink bg-ok-tint p-2 rounded-md border border-line cursor-pointer"
            >
              <span>Completed / Approved ({closedList.length})</span>
              <ChevronDown className={`w-3.5 h-3.5 transition ${isReviewedCollapsed ? '-rotate-90' : ''}`} />
            </button>

            {!isReviewedCollapsed && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {closedList.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full p-3 rounded-lg border text-left cursor-pointer transition ${
                      selectedId === r.id
                        ? 'bg-brand-tint border-brand'
                        : 'bg-surface border-line hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-code font-semibold text-xs text-ink">{r.ppsrNo}</span>
                      <Badge tone="ok">Approved</Badge>
                    </div>
                    <p className="text-xs font-semibold text-ink mt-1 line-clamp-1">{r.title}</p>
                    <span className="text-xs text-ok-ink font-medium tabular-nums block mt-0.5">
                      ₹{(r.costSavePerMonth || 0).toLocaleString('en-IN')}/mo saved
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="lg:col-span-8 space-y-4">
        <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs text-ink-muted block">
              Active ticket under review
            </span>
            <h3 className="text-sm font-semibold text-ink">
              <span className="font-code">{selectedReport.ppsrNo}</span> · {selectedReport.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={Eye}
              onClick={() => setPresentingReport(selectedReport)}
              title="Launch committee presentation mode"
            >
              Present mode
            </Button>

            <Button
              type="button"
              size="sm"
              variant="primary"
              icon={Users}
              onClick={() => openReviewModal(selectedReport)}
            >
              Audit / Set decision
            </Button>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={Printer}
              onClick={() => onInspectReport && onInspectReport(selectedReport)}
            >
              Inspect print
            </Button>
          </div>
        </Card>

        <PpsrReviewA3Sheet selectedReport={selectedReport} />
      </div>
    </div>
  );
}
