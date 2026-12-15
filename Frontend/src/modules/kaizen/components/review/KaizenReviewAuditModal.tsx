import React from 'react';
import { Check, Save, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export function KaizenReviewAuditModal({
  kaizen,
  classification,
  setClassification,
  status,
  setStatus,
  costSave,
  setCostSave,
  benefits,
  setBenefits,
  verifiedBy,
  setVerifiedBy,
  approvedBy,
  setApprovedBy,
  remark,
  setRemark,
  successMessage,
  onOpenImpactModal,
  onClose,
  onSave,
}: {
  kaizen: Kaizen;
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  setClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  status: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  setStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  costSave: number;
  setCostSave: (v: number) => void;
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  setBenefits: React.Dispatch<React.SetStateAction<{ p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean }>>;
  verifiedBy: string;
  setVerifiedBy: (v: string) => void;
  approvedBy: string;
  setApprovedBy: (v: string) => void;
  remark: string;
  setRemark: (v: string) => void;
  successMessage: string | null;
  onOpenImpactModal: () => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      title={`Committee review & audit (${kaizen.srNo})`}
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Save} onClick={onSave}>
            {successMessage ? 'Decision saved' : 'Save decision'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-line">
          <div className="p-2 rounded-md bg-warn-tint text-warn-ink border border-warn shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-code text-ink-muted block">{kaizen.srNo}</span>
            <h3 className="text-sm font-semibold text-ink truncate">{kaizen.title}</h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Kaizen classification">
            <Select value={classification} onChange={(e) => setClassification(e.target.value as any)}>
              <option value="Kaizen">Kaizen (High benefit)</option>
              <option value="Good Point">Good Point (Standard)</option>
              <option value="Pending">Pending review</option>
              <option value="None">None / Rejected</option>
            </Select>
          </Field>

          <Field label="Approval status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="Approved">Approved</option>
              <option value="Good Point">Good Point</option>
              <option value="Pending">Pending</option>
              <option value="Rejected">Rejected</option>
            </Select>
          </Field>
        </div>

        <Field label="Audited annual cost savings (₹)">
          <Input
            type="number"
            value={costSave}
            onChange={(e) => setCostSave(Number(e.target.value))}
            placeholder="e.g. 85000"
            className="font-code"
          />
        </Field>

        <div className="space-y-1.5">
          <span className="text-sm font-medium text-ink block">PQCDSM benefit areas</span>
          <div className="grid grid-cols-6 gap-1.5">
            {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((key) => {
              const active = benefits[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBenefits({ ...benefits, [key]: !benefits[key] })}
                  className={cx(
                    'py-2 rounded-md text-center text-xs font-semibold font-code transition-colors border cursor-pointer flex items-center justify-center gap-1',
                    active
                      ? 'bg-brand-tint text-brand-ink border-brand'
                      : 'bg-sunken text-ink-muted border-line hover:text-ink'
                  )}
                >
                  <span>{key.toUpperCase()}</span>
                  {active && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Verified sign-off">
            <Input type="text" value={verifiedBy} onChange={(e) => setVerifiedBy(e.target.value)} />
          </Field>
          <Field label="Approved sign-off">
            <Input type="text" value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} />
          </Field>
        </div>

        <Field label="Committee remark & guidance">
          <Textarea
            rows={2}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="Enter audit notes or feedback..."
          />
        </Field>

        <Card padding="md" className="bg-sunken flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-ink">5M &amp; safety impact assessment</span>
          <Button size="sm" variant="secondary" onClick={onOpenImpactModal}>
            Configure impact
          </Button>
        </Card>
      </div>
    </Dialog>
  );
}
