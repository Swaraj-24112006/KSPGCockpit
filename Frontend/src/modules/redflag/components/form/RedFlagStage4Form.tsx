import React from 'react';
import { Calendar, Check, Lock, RotateCcw, UserCheck, X } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Banner, Button, Card, EmptyState, Field, Input, Select } from '../../../../ui';
import { computeTimeGapLabel } from '../../redflagPresets';

interface RedFlagStage4FormProps {
  redFlags: RedFlag[];
  selectedFlagId: string;
  setSelectedFlagId: (id: string) => void;
  activeFlag: RedFlag | null;
  qaVerifierName: string;
  setQaVerifierName: (v: string) => void;
  qaVerificationNotes: string;
  setQaVerificationNotes: (v: string) => void;
  isQualityAuthorized: boolean;
  canStartSustenance: boolean;
  canRejectContainment: boolean;
  canReturnForCorrections: boolean;
  canApproveContainment: boolean;
  onQualitySubmit: (decision: 'approve_containment' | 'start_sustenance' | 'reject_containment' | 'return_rootcause') => void;
}

export function RedFlagStage4Form(p: RedFlagStage4FormProps) {
  return (
    <div className="p-6 sm:p-8 space-y-6">
      <Card padding="md" stripe="ok">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <UserCheck className="w-5 h-5 text-ok shrink-0 mt-0.5" />
            <div>
              <span className="text-sm font-semibold text-ink block">
                Stage 4: Quality custodian verification &amp; 3-month sustenance
              </span>
              <span className="text-xs text-ink-muted block">
                Audit T0/T1 defect vs containment evidence and authorize the 3-month monitoring cycle.
              </span>
            </div>
          </div>

          <div className="min-w-[280px]">
            <Field label="Select Red Flag for QA review">
              <Select
                value={p.selectedFlagId}
                onChange={(e) => p.setSelectedFlagId(e.target.value)}
              >
                {p.redFlags.map((rf) => (
                  <option key={rf.id} value={rf.id}>
                    {rf.redFlagNo} — {rf.stationName} ({rf.status})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      {p.activeFlag ? (
        <>
          <Card padding="md" className="bg-sunken space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-line pb-3 gap-2">
              <span className="font-code text-xs font-semibold text-ink">
                Incident audit: {p.activeFlag.redFlagNo} ({p.activeFlag.stationName})
              </span>
              <Badge tone="neutral">
                <span className="font-code">
                  Time gap: {p.activeFlag.containmentTimeGap || computeTimeGapLabel(p.activeFlag.raisedTimestamp, p.activeFlag.containmentTimestamp)}
                </span>
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Card padding="md" stripe="danger" className="space-y-2.5">
                <span className="text-xs font-semibold text-danger-ink block">
                  1. Initiator point of defect (T0)
                </span>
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
                <span className="text-xs font-semibold text-ok-ink block">
                  2. Target containment photo (T1)
                </span>
                <div className="aspect-video bg-sunken rounded-md overflow-hidden border border-line flex items-center justify-center">
                  {p.activeFlag.countermeasurePhoto || p.activeFlag.closureEvidence ? (
                    <img crossOrigin="anonymous" src={p.activeFlag.countermeasurePhoto || p.activeFlag.closureEvidence} alt="T1" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs font-medium text-warn-ink">Pending target containment photo</span>
                  )}
                </div>
                <p className="text-xs text-ink bg-sunken p-2.5 rounded border border-line">
                  <span className="font-semibold">Containment:</span> {p.activeFlag.containmentAction || 'Pending'}
                </p>
              </Card>
            </div>
          </Card>

          <Card padding="md" className="bg-sunken space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-3">
              Quality custodian sign-off &amp; 3-month sustenance authorization
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="QA custodian name">
                <Input
                  type="text"
                  value={p.qaVerifierName}
                  onChange={(e) => p.setQaVerifierName(e.target.value)}
                />
              </Field>
              <Field label="Quality remarks / verification guidance">
                <Input
                  type="text"
                  value={p.qaVerificationNotes}
                  onChange={(e) => p.setQaVerificationNotes(e.target.value)}
                  placeholder="Enter QA verification notes on quarantine lot & poka-yoke..."
                />
              </Field>
            </div>

            {p.isQualityAuthorized ? (
              <div className="space-y-3 pt-3 border-t border-line">
                {p.activeFlag.status === 'Contained' && !p.canStartSustenance && (
                  <Banner tone="info">
                    Stage 3 (5-Why Root Cause &amp; CAPA) is still pending from Action Owner ({p.activeFlag.targetPerson}). Verify or return Containment first; CAPA approval becomes available once Action Owner submits Stage 3.
                  </Banner>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.canRejectContainment && (
                      <Button variant="danger" icon={X} onClick={() => p.onQualitySubmit('reject_containment')}>
                        Reject containment
                      </Button>
                    )}
                    {p.canReturnForCorrections && (
                      <Button variant="secondary" icon={RotateCcw} onClick={() => p.onQualitySubmit('return_rootcause')}>
                        Return to owner for corrections
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {p.canApproveContainment && (
                      <Button variant="secondary" icon={Check} onClick={() => p.onQualitySubmit('approve_containment')}>
                        Verify containment &amp; quarantine
                      </Button>
                    )}

                    {p.canStartSustenance && (
                      <Button variant="primary" icon={Calendar} onClick={() => p.onQualitySubmit('start_sustenance')}>
                        Approve CAPA &amp; start 3M sustenance
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <Banner tone="info">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    Stage 4 quality verification is locked for status <span className="font-semibold">{p.activeFlag.status}</span> or requires a Quality Reviewer / Coordinator role.
                  </span>
                </div>
              </Banner>
            )}
          </Card>
        </>
      ) : (
        <EmptyState
          title="No Red Flag selected"
          body="Raise or select an incident in Stage 2 first before reviewing Stage 4 verification."
        />
      )}
    </div>
  );
}
