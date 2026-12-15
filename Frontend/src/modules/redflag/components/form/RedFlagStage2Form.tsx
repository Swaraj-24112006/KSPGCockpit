import React from 'react';
import {
  Camera,
  Clock,
  Lock,
  MessageSquare,
  PackageCheck,
  Save,
  Upload
} from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Banner, Button, Card, EmptyState, Field, Input, Select, Textarea } from '../../../../ui';
import { computeTimeGapLabel } from '../../redflagPresets';

interface RedFlagStage2FormProps {
  redFlags: RedFlag[];
  selectedFlagId: string;
  setSelectedFlagId: (id: string) => void;
  activeFlag: RedFlag | null;
  latestReturnFeedback: string | null;
  containmentTimestamp: string;
  setContainmentTimestamp: (v: string) => void;
  photoAfter: string;
  targetActionBy: string;
  setTargetActionBy: (v: string) => void;
  quarantineTagNo: string;
  setQuarantineTagNo: (v: string) => void;
  quarantineLocation: string;
  setQuarantineLocation: (v: string) => void;
  suspectQtyQuarantined: number;
  setSuspectQtyQuarantined: (v: number) => void;
  sortingQtyInspected: number;
  setSortingQtyInspected: (v: number) => void;
  sortingQtyOk: number;
  setSortingQtyOk: (v: number) => void;
  sortingQtyRejected: number;
  setSortingQtyRejected: (v: number) => void;
  containmentAction: string;
  setContainmentAction: (v: string) => void;
  error: string | null;
  isTargetAuthorized: boolean;
  canSaveDraft: boolean;
  isSavingDraft: boolean;
  loadContainmentPreset: () => void;
  onOpenCamera: () => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RedFlagStage2Form(p: RedFlagStage2FormProps) {
  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <Card padding="md" stripe="warn">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <PackageCheck className="w-5 h-5 text-warn shrink-0 mt-0.5" />
            <div>
              <span className="text-sm font-semibold text-ink block">
                Stage 2: Immediate containment &amp; quarantine controls
              </span>
              <span className="text-xs text-ink-muted block">
                Record WIP quarantine tags, 100% sorting quantities, and T1 containment photo evidence.
              </span>
            </div>
          </div>

          <div className="min-w-[280px]">
            <Field label="Select Red Flag for containment">
              <Select
                value={p.selectedFlagId}
                onChange={(e) => p.setSelectedFlagId(e.target.value)}
              >
                {p.redFlags.map((rf) => (
                  <option key={rf.id} value={rf.id}>
                    {rf.redFlagNo} — Target: {rf.targetPerson || rf.targetDepartment} ({rf.status})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      {p.activeFlag ? (
        <>
          {p.latestReturnFeedback && (
            <Banner tone="danger" title="Quality feedback / returned remarks">
              <div className="flex items-start gap-2">
                <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{p.latestReturnFeedback}</span>
              </div>
            </Banner>
          )}

          <Card padding="md" className="bg-sunken space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-line pb-3 gap-2">
              <div className="text-xs text-ink">
                <span className="font-code font-semibold">{p.activeFlag.redFlagNo}</span>
                <span className="mx-2 text-ink-subtle">|</span>
                <span>Initiator: <span className="font-medium">{p.activeFlag.raisedBy}</span> ({p.activeFlag.raisedByDepartment})</span>
                <span className="mx-2 text-ink-subtle">→</span>
                <span>Target: <span className="font-semibold text-warn-ink">{p.activeFlag.targetPerson}</span> ({p.activeFlag.targetDepartment})</span>
              </div>

              <Badge tone="warn">
                <Clock className="w-3.5 h-3.5" />
                <span className="font-code">
                  Time gap (T0 → T1):{' '}
                  {computeTimeGapLabel(
                    p.activeFlag.raisedTimestamp || p.activeFlag.raisedDate,
                    p.containmentTimestamp.replace('T', ' ')
                  )}
                </span>
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="md" stripe="danger" className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-danger-ink">1. Initiator point of defect (T0)</span>
                  <span className="text-xs font-code text-ink-muted">{p.activeFlag.raisedTimestamp || p.activeFlag.raisedDate}</span>
                </div>
                <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
                  {p.activeFlag.evidencePhoto ? (
                    <img crossOrigin="anonymous" src={p.activeFlag.evidencePhoto} alt="T0" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-ink-subtle">No photo</span>
                  )}
                </div>
                <p className="text-xs text-ink bg-sunken p-2.5 rounded border border-line">
                  <span className="font-semibold">Defect:</span> {p.activeFlag.redFlagDescription}
                </p>
              </Card>

              <Card padding="md" stripe="ok" className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ok-ink">2. Target containment photo (T1) *</span>
                  <span className="text-xs font-code text-ink-muted">{p.containmentTimestamp.replace('T', ' ')}</span>
                </div>
                <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
                  <img crossOrigin="anonymous" src={p.photoAfter} alt="T1" className="w-full h-full object-contain" />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button variant="primary" icon={Camera} onClick={p.onOpenCamera} className="flex-1">
                    Capture containment photo
                  </Button>
                  <label className="flex-1 inline-flex items-center justify-center gap-1.5 h-[var(--control-h)] px-3 bg-surface hover:bg-sunken text-ink border border-line-strong rounded-md text-sm font-medium transition-colors cursor-pointer">
                    <Upload className="w-4 h-4 text-ink-muted" />
                    <span>Upload photo</span>
                    <input type="file" accept="image/*" onChange={p.onPhotoUpload} className="hidden" />
                  </label>
                </div>
              </Card>
            </div>
          </Card>

          <Card padding="md" className="bg-sunken space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-ink">
                Immediate containment action &amp; physical quarantine controls
              </h3>
              <Button size="sm" variant="secondary" onClick={p.loadContainmentPreset}>
                Load containment preset
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Field label="Target person executing" required>
                <Input type="text" required value={p.targetActionBy} onChange={(e) => p.setTargetActionBy(e.target.value)} />
              </Field>
              <Field label="Containment time (T1)" required>
                <Input type="datetime-local" value={p.containmentTimestamp} onChange={(e) => p.setContainmentTimestamp(e.target.value)} className="font-code" />
              </Field>
              <Field label="Quarantine hold tag no" required>
                <Input type="text" required value={p.quarantineTagNo} onChange={(e) => p.setQuarantineTagNo(e.target.value)} className="font-code" />
              </Field>
              <Field label="Quarantine bay / cage" required>
                <Input type="text" required value={p.quarantineLocation} onChange={(e) => p.setQuarantineLocation(e.target.value)} />
              </Field>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-line">
              <Card padding="md" stripe="danger">
                <Field label="Suspect WIP quarantined (pcs)" required>
                  <Input type="number" min={0} value={p.suspectQtyQuarantined} onChange={(e) => p.setSuspectQtyQuarantined(parseInt(e.target.value) || 0)} className="font-code" />
                </Field>
              </Card>
              <Card padding="md">
                <Field label="100% sorting inspected">
                  <Input type="number" min={0} value={p.sortingQtyInspected} onChange={(e) => p.setSortingQtyInspected(parseInt(e.target.value) || 0)} className="font-code" />
                </Field>
              </Card>
              <Card padding="md" stripe="ok">
                <Field label="Sorting OK released">
                  <Input type="number" min={0} value={p.sortingQtyOk} onChange={(e) => p.setSortingQtyOk(parseInt(e.target.value) || 0)} className="font-code" />
                </Field>
              </Card>
              <Card padding="md" stripe="warn">
                <Field label="Rejected / scrap">
                  <Input type="number" min={0} value={p.sortingQtyRejected} onChange={(e) => p.setSortingQtyRejected(parseInt(e.target.value) || 0)} className="font-code" />
                </Field>
              </Card>
            </div>

            <Field label="Immediate containment action description" required>
              <Textarea
                required
                rows={3}
                value={p.containmentAction}
                onChange={(e) => p.setContainmentAction(e.target.value)}
                placeholder="Describe immediate physical containment: machine stop, boundary tagging, WIP quarantine bay placement, temporary sorting criteria..."
              />
            </Field>
          </Card>

          {p.error && (
            <Banner tone="danger" title="Containment validation error">
              {p.error}
            </Banner>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-line gap-3">
            <Button variant="secondary" onClick={p.onBack}>
              Back to Stage 1
            </Button>

            {p.isTargetAuthorized ? (
              <div className="flex flex-wrap items-center gap-2">
                {p.canSaveDraft && (
                  <Button
                    variant="secondary"
                    icon={Save}
                    loading={p.isSavingDraft}
                    onClick={p.onSaveDraft}
                  >
                    {p.isSavingDraft ? 'Saving draft...' : 'Save progress draft'}
                  </Button>
                )}
                <Button type="submit" variant="primary" icon={PackageCheck}>
                  Submit Stage 2 containment
                </Button>
              </div>
            ) : (
              <Badge tone="neutral">
                <Lock className="w-3.5 h-3.5" />
                <span>Read-only: assigned Action Owner ({p.activeFlag.targetPerson}) submits Stage 2 while Open.</span>
              </Badge>
            )}
          </div>
        </>
      ) : (
        <EmptyState
          title="No Red Flag available"
          body="Raise a Red Flag in Stage 1 first before logging containment."
          action={<Button variant="secondary" onClick={p.onBack}>Go to Stage 1</Button>}
        />
      )}
    </form>
  );
}
