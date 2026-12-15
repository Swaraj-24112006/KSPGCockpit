import React from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  FileText,
  IndianRupee,
  Lightbulb,
  Save,
  UserCheck,
  XCircle,
  ZoomIn
} from 'lucide-react';
import { Kaizen } from '../../../../types';
import { Badge, Button, Card, Field, Input, Textarea } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export function KaizenSlide1Before({
  kaizen,
  onZoomPhoto
}: {
  kaizen: Kaizen;
  onZoomPhoto: (target: { url: string; title: string }) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <span className="text-ink-muted block text-xs">Kaizen title</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{kaizen.title}</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">Suggested by</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{kaizen.ideaBy}</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">Location / machine</span>
          <span className="font-semibold text-ink text-base block mt-0.5">{kaizen.location} - {kaizen.machine}</span>
        </div>
        <div>
          <span className="text-ink-muted block text-xs">Suggestion date</span>
          <span className="font-semibold font-code text-ink text-base block mt-0.5">{kaizen.suggestionDate || kaizen.createdAt}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" stripe="danger" className="flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-danger-ink flex items-center gap-2 border-b border-line pb-3">
              <FileText className="w-4 h-4 text-danger" />
              <span>Problem before improvement</span>
            </h3>
            <p className="mt-4 text-base font-medium text-ink leading-relaxed bg-sunken p-4 rounded-md border border-line">
              {kaizen.problemBefore || 'No problem before detailed.'}
            </p>
          </div>

          <div className="bg-sunken p-3.5 rounded-md border border-line text-xs space-y-1">
            <span className="text-ink-muted block">Prepared by:</span>
            <span className="font-semibold text-ink text-sm">{kaizen.preparedBy || kaizen.ideaBy}</span>
          </div>
        </Card>

        <Card padding="md" stripe="danger" className="space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <Badge tone="danger" dot>Photo before (defect condition)</Badge>
            {kaizen.photoBeforeUrl && (
              <Button
                size="sm"
                variant="secondary"
                icon={ZoomIn}
                onClick={() => onZoomPhoto({ url: kaizen.photoBeforeUrl!, title: `BEFORE: ${kaizen.title}` })}
              >
                Enlarge photo
              </Button>
            )}
          </div>

          <div
            onClick={() => kaizen.photoBeforeUrl && onZoomPhoto({ url: kaizen.photoBeforeUrl, title: `BEFORE IMPROVEMENT: ${kaizen.title}` })}
            className="bg-sunken p-2 rounded-md border border-line aspect-video flex items-center justify-center overflow-hidden cursor-pointer group relative hover:border-brand transition-colors"
          >
            {kaizen.photoBeforeUrl ? (
              <>
                <img src={kaizen.photoBeforeUrl} alt="Photo before" className="max-h-full max-w-full object-contain rounded" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-ink/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1.5">
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to zoom</span>
                </div>
              </>
            ) : (
              <span className="text-ink-subtle text-sm italic">No photo before uploaded</span>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function KaizenSlide2After({
  kaizen,
  onZoomPhoto
}: {
  kaizen: Kaizen;
  onZoomPhoto: (target: { url: string; title: string }) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" stripe="ok" className="flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-ok-ink flex items-center gap-2 border-b border-line pb-3">
              <CheckCircle2 className="w-4 h-4 text-ok" />
              <span>Countermeasure / improvement action</span>
            </h3>
            <p className="mt-4 text-base font-medium text-ink leading-relaxed bg-sunken p-4 rounded-md border border-line">
              {kaizen.counterMeasureAfter || 'No countermeasure detailed.'}
            </p>
          </div>

          <div className="bg-sunken p-3.5 rounded-md border border-line text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Implemented by:</span>
              <span className="font-semibold text-ink">{kaizen.implementedBy || kaizen.ideaBy}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Implemented date:</span>
              <span className="font-code font-semibold text-ink">{kaizen.implementedDate || 'Completed'}</span>
            </div>
          </div>
        </Card>

        <Card padding="md" stripe="ok" className="space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <Badge tone="ok" dot>Photo after (improved condition)</Badge>
            {kaizen.photoAfterUrl && (
              <Button
                size="sm"
                variant="secondary"
                icon={ZoomIn}
                onClick={() => onZoomPhoto({ url: kaizen.photoAfterUrl!, title: `AFTER: ${kaizen.title}` })}
              >
                Enlarge photo
              </Button>
            )}
          </div>

          <div
            onClick={() => kaizen.photoAfterUrl && onZoomPhoto({ url: kaizen.photoAfterUrl, title: `AFTER IMPROVEMENT: ${kaizen.title}` })}
            className="bg-sunken p-2 rounded-md border border-line aspect-video flex items-center justify-center overflow-hidden cursor-pointer group relative hover:border-ok transition-colors"
          >
            {kaizen.photoAfterUrl ? (
              <>
                <img src={kaizen.photoAfterUrl} alt="Photo after" className="max-h-full max-w-full object-contain rounded" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-ink/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1.5">
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to zoom</span>
                </div>
              </>
            ) : (
              <span className="text-ink-subtle text-sm italic">No photo after uploaded</span>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function KaizenSlide3Impact({
  kaizen,
  costSave,
  benefits,
  onToggleBenefit
}: {
  kaizen: Kaizen;
  costSave: number;
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  onToggleBenefit: (key: 'p' | 'q' | 'c' | 'd' | 's' | 'm') => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" stripe="ok" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-medium text-ok-ink block">
            Verified annual cost savings
          </span>
          <div className="text-3xl sm:text-4xl font-semibold font-code text-ink mt-1 flex items-center gap-1 tabular-nums">
            <IndianRupee className="w-7 h-7 text-ok" />
            <span>{(costSave || kaizen.costSave || 0).toLocaleString('en-IN')}</span>
            <span className="text-base text-ink-muted font-normal ml-1">/ year</span>
          </div>
        </div>

        <Card padding="md" className="bg-sunken text-xs space-y-1 text-right">
          <div>Minifactory: <span className="font-semibold text-ink">{kaizen.minifactory}</span></div>
          <div>Area: <span className="font-semibold text-ink">{kaizen.area || kaizen.location}</span></div>
        </Card>
      </Card>

      <Card padding="md" className="space-y-4">
        <h3 className="text-sm font-semibold text-ink flex items-center gap-2 border-b border-line pb-3">
          <Award className="w-4 h-4 text-brand" />
          <span>PQCDSM benefit categories verified</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { key: 'p' as const, label: 'P - Productivity' },
            { key: 'q' as const, label: 'Q - Quality' },
            { key: 'c' as const, label: 'C - Cost' },
            { key: 'd' as const, label: 'D - Delivery' },
            { key: 's' as const, label: 'S - Safety' },
            { key: 'm' as const, label: 'M - Morale' },
          ].map((m) => {
            const active = benefits[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => onToggleBenefit(m.key)}
                className={cx(
                  'p-4 rounded-lg border text-xs font-medium transition-colors text-center cursor-pointer flex flex-col items-center justify-center gap-2',
                  active
                    ? 'bg-brand-tint border-brand text-brand-ink font-semibold'
                    : 'bg-sunken text-ink-muted border-line hover:text-ink'
                )}
              >
                <div className={cx('w-6 h-6 rounded flex items-center justify-center', active ? 'bg-brand text-white' : 'bg-surface text-ink-subtle border border-line')}>
                  {active ? <Check className="w-3.5 h-3.5" /> : null}
                </div>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card padding="md" className="space-y-2">
        <h3 className="text-sm font-semibold text-ink">
          Result / quantitative impact summary
        </h3>
        <p className="text-sm text-ink bg-sunken p-4 rounded-md border border-line">
          {kaizen.result || 'No specific outcome summary documented.'}
        </p>
      </Card>
    </div>
  );
}

export function KaizenSlide4Review({
  classification,
  status,
  costSave,
  approvedBy,
  verifiedBy,
  remark,
  saveSuccessMsg,
  setClassification,
  setStatus,
  setCostSave,
  setApprovedBy,
  setVerifiedBy,
  setRemark,
  onSaveDecision
}: {
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  status: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  costSave: number;
  approvedBy: string;
  verifiedBy: string;
  remark: string;
  saveSuccessMsg: string;
  setClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  setStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  setCostSave: (v: number) => void;
  setApprovedBy: (v: string) => void;
  setVerifiedBy: (v: string) => void;
  setRemark: (v: string) => void;
  onSaveDecision: (e?: React.FormEvent) => void;
}) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" className="space-y-6">
        <div className="border-b border-line pb-4 flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-ink flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-brand" />
            <span>Committee decision &amp; official sign-off</span>
          </h3>

          {saveSuccessMsg && <Badge tone="ok">{saveSuccessMsg}</Badge>}
        </div>

        <form onSubmit={onSaveDecision} className="space-y-6">
          <div className="space-y-2">
            <span className="text-sm font-medium text-ink block">1. Classification decision</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Button
                variant={classification === 'Kaizen' ? 'primary' : 'secondary'}
                icon={Award}
                onClick={() => {
                  setClassification('Kaizen');
                  setStatus('Approved');
                }}
              >
                Kaizen
              </Button>
              <Button
                variant={classification === 'Good Point' ? 'primary' : 'secondary'}
                icon={Lightbulb}
                onClick={() => {
                  setClassification('Good Point');
                  setStatus('Good Point');
                }}
              >
                Good point
              </Button>
              <Button
                variant={status === 'Rejected' ? 'danger' : 'secondary'}
                icon={XCircle}
                onClick={() => {
                  setClassification('None');
                  setStatus('Rejected');
                }}
              >
                Reject
              </Button>
              <Button
                variant={status === 'Pending' ? 'primary' : 'secondary'}
                icon={AlertCircle}
                onClick={() => {
                  setClassification('Pending');
                  setStatus('Pending');
                }}
              >
                Hold
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Audited cost savings (₹ / year)">
              <Input
                type="number"
                value={costSave}
                onChange={(e) => setCostSave(Number(e.target.value))}
                placeholder="0"
                className="font-code"
              />
            </Field>
            <Field label="Approved by (supervisor)">
              <Input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Supervisor name"
              />
            </Field>
            <Field label="Verified by (Kaizen lead)">
              <Input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                placeholder="Kaizen lead name"
              />
            </Field>
          </div>

          <Field label="Committee review remarks & feedback">
            <Textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Add official notes, commendations, or required changes..."
            />
          </Field>

          <Button type="submit" variant="primary" icon={Save} className="w-full">
            Save official committee review decision
          </Button>
        </form>
      </Card>
    </div>
  );
}
