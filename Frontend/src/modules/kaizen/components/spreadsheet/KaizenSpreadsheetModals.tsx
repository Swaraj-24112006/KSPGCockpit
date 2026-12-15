import React from 'react';
import { Check, Save, Trophy, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../lib/format';
import { Badge, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import { cx } from '../../../../lib/cx';

export function KaizenSpreadsheetReviewModal({
  kaizen,
  reviewClassification,
  setReviewClassification,
  reviewStatus,
  setReviewStatus,
  reviewCostSave,
  setReviewCostSave,
  reviewBenefits,
  setReviewBenefits,
  reviewRemark,
  setReviewRemark,
  reviewSavedMessage,
  onOpenImpactModal,
  onClose,
  onSave
}: {
  kaizen: Kaizen;
  reviewClassification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  setReviewClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  reviewStatus: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  setReviewStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  reviewCostSave: number;
  setReviewCostSave: (v: number) => void;
  reviewBenefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  setReviewBenefits: React.Dispatch<React.SetStateAction<{ p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean }>>;
  reviewRemark: string;
  setReviewRemark: (v: string) => void;
  reviewSavedMessage: boolean;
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
            {reviewSavedMessage ? 'Decision saved' : 'Save decision'}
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
            <Select
              value={reviewClassification}
              onChange={(e) => setReviewClassification(e.target.value as any)}
            >
              <option value="Kaizen">Kaizen (High benefit)</option>
              <option value="Good Point">Good Point (Standard)</option>
              <option value="Pending">Pending review</option>
              <option value="None">None / Rejected</option>
            </Select>
          </Field>

          <Field label="Approval status">
            <Select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value as any)}
            >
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
            value={reviewCostSave}
            onChange={(e) => setReviewCostSave(Number(e.target.value))}
            placeholder="e.g. 85000"
            className="font-code"
          />
        </Field>

        <div className="space-y-1.5">
          <span className="text-sm font-medium text-ink block">PQCDSM benefit areas</span>
          <div className="grid grid-cols-6 gap-1.5">
            {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((key) => {
              const active = reviewBenefits[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setReviewBenefits({ ...reviewBenefits, [key]: !reviewBenefits[key] })}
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

        <Field label="Committee remark & guidance">
          <Textarea
            rows={2}
            value={reviewRemark}
            onChange={(e) => setReviewRemark(e.target.value)}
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

export function KaizenCftVoteModal({
  kaizen,
  selectedVoter,
  setSelectedVoter,
  voteRank,
  setVoteRank,
  voteSavedMessage,
  onClose,
  onVote
}: {
  kaizen: Kaizen;
  selectedVoter: string;
  setSelectedVoter: (v: string) => void;
  voteRank: 1 | 2 | 3;
  setVoteRank: (v: 1 | 2 | 3) => void;
  voteSavedMessage: boolean;
  onClose: () => void;
  onVote: () => void;
}) {
  const ranks: { rank: 1 | 2 | 3; label: string; points: string }[] = [
    { rank: 1, label: '1st rank', points: '3 points' },
    { rank: 2, label: '2nd rank', points: '2 points' },
    { rank: 3, label: '3rd rank', points: '1 point' }
  ];

  return (
    <Dialog
      open={true}
      onClose={onClose}
      title="CFT monthly best Kaizen award vote"
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Trophy} onClick={onVote}>
            {voteSavedMessage ? 'Vote logged' : 'Submit vote'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-2 border-b border-line">
          <Badge tone="warn">Award</Badge>
          <h3 className="text-sm font-semibold text-ink leading-snug">{kaizen.title}</h3>
        </div>

        <Card padding="md" className="bg-sunken text-xs space-y-1.5">
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Logged by:</span>
            <span className="font-semibold text-ink">{kaizen.ideaBy}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Minifactory:</span>
            <span className="font-semibold text-ink">{kaizen.minifactory}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Annual cost saving:</span>
            <span className="font-code font-semibold text-ok-ink">{formatIndianRupees(kaizen.costSave)}</span>
          </div>
        </Card>

        <Field label="Select CFT voting member">
          <Select value={selectedVoter} onChange={(e) => setSelectedVoter(e.target.value)}>
            <option value="Amit Mehta (Kaizen & Quality Lead)">Amit Mehta (Kaizen &amp; Quality Lead)</option>
            <option value="Rajesh Patil (Plant Supervisor)">Rajesh Patil (Plant Supervisor)</option>
            <option value="Sunita Rao (Quality Lead)">Sunita Rao (Quality Lead)</option>
            <option value="Arjun Mehra (Automation Lead)">Arjun Mehra (Automation Lead)</option>
            <option value="Vijay Deshmukh (Area Leader)">Vijay Deshmukh (Area Leader)</option>
            <option value="Sanjay Patil (Safety Specialist)">Sanjay Patil (Safety Specialist)</option>
          </Select>
        </Field>

        <div className="space-y-1.5">
          <span className="text-sm font-medium text-ink block">Assign rank / points for this Kaizen</span>
          <div className="grid grid-cols-3 gap-2">
            {ranks.map((r) => {
              const selected = voteRank === r.rank;
              return (
                <button
                  key={r.rank}
                  type="button"
                  onClick={() => setVoteRank(r.rank)}
                  className={cx(
                    'p-3 rounded-lg border text-center flex flex-col items-center gap-1 transition-colors cursor-pointer',
                    selected
                      ? 'bg-brand-tint border-brand text-brand-ink'
                      : 'bg-surface border-line text-ink-muted hover:bg-sunken hover:text-ink'
                  )}
                >
                  <Trophy className={cx('w-4 h-4', selected ? 'text-brand-ink' : 'text-ink-subtle')} />
                  <span className="text-xs font-semibold">{r.label}</span>
                  <span className="text-xs font-code">{r.points}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
