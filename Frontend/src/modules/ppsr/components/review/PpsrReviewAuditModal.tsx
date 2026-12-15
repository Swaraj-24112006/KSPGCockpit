import React from 'react';
import { PpsrReport } from '../../../../types';
import { Banner, Button, Dialog, Field, Input, Select, Textarea } from '../../../../ui';

interface PpsrReviewAuditModalProps {
  reviewModalReport: PpsrReport;
  onClose: () => void;
  committeeDecision: 'Approved' | 'In Review' | 'Re-work Needed' | 'In-Progress';
  setCommitteeDecision: (v: 'Approved' | 'In Review' | 'Re-work Needed' | 'In-Progress') => void;
  stdStatusMF: 'Pending' | 'Completed' | 'N/A';
  setStdStatusMF: (v: 'Pending' | 'Completed' | 'N/A') => void;
  ppsrEndDate: string;
  setPpsrEndDate: (v: string) => void;
  stdDate: string;
  setStdDate: (v: string) => void;
  jiraNumber: string;
  setJiraNumber: (v: string) => void;
  week: string;
  setWeek: (v: string) => void;
  coach: string;
  setCoach: (v: string) => void;
  cft: string;
  setCft: (v: string) => void;
  prodQtyBefore: number;
  setProdQtyBefore: (v: number) => void;
  rejectedQtyBefore: number;
  setRejectedQtyBefore: (v: number) => void;
  prodQtyAfter: number;
  setProdQtyAfter: (v: number) => void;
  rejectedQtyAfter: number;
  setRejectedQtyAfter: (v: number) => void;
  custDemandQtyMonth: number;
  setCustDemandQtyMonth: (v: number) => void;
  perSetRejectionCost: number;
  setPerSetRejectionCost: (v: number) => void;
  calcCostSaveMonth: number;
  steeringCommitteeSign: string;
  setSteeringCommitteeSign: (v: string) => void;
  remarks: string;
  setRemarks: (v: string) => void;
  successMessage: string | null;
  handleSaveReviewModal: () => void;
}

export function PpsrReviewAuditModal({
  reviewModalReport,
  onClose,
  committeeDecision,
  setCommitteeDecision,
  stdStatusMF,
  setStdStatusMF,
  ppsrEndDate,
  setPpsrEndDate,
  stdDate,
  setStdDate,
  jiraNumber,
  setJiraNumber,
  week,
  setWeek,
  coach,
  setCoach,
  cft,
  setCft,
  prodQtyBefore,
  setProdQtyBefore,
  rejectedQtyBefore,
  setRejectedQtyBefore,
  prodQtyAfter,
  setProdQtyAfter,
  rejectedQtyAfter,
  setRejectedQtyAfter,
  custDemandQtyMonth,
  setCustDemandQtyMonth,
  perSetRejectionCost,
  setPerSetRejectionCost,
  calcCostSaveMonth,
  steeringCommitteeSign,
  setSteeringCommitteeSign,
  remarks,
  setRemarks,
  successMessage,
  handleSaveReviewModal,
}: PpsrReviewAuditModalProps) {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      title={`Audit decision: ${reviewModalReport.ppsrNo} · ${reviewModalReport.title}`}
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="primary" onClick={handleSaveReviewModal}>
            Save committee decision
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-sunken p-4 rounded-lg border border-line">
          <Field label="Committee decision" required>
            <Select
              value={committeeDecision}
              onChange={(e: any) => setCommitteeDecision(e.target.value)}
            >
              <option value="Approved">Approved (forward to coordinator closure)</option>
              <option value="In Review">In review</option>
              <option value="In-Progress">In-progress</option>
              <option value="Re-work Needed">Re-work needed</option>
            </Select>
          </Field>

          <Field label="Standard (MF) status" required>
            <Select
              value={stdStatusMF}
              onChange={(e: any) => setStdStatusMF(e.target.value)}
            >
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
              <option value="N/A">N/A</option>
            </Select>
          </Field>
        </div>

        {committeeDecision === 'Approved' && reviewModalReport.status !== 'Closed' && (
          <Banner tone="info">
            Approving forwards this PPSR to the PPSR Coordinator Final Closure tab. Final closure and manual closing date entry are completed by the Coordinator.
          </Banner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-warn-tint p-4 rounded-lg border border-line">
          <Field label="PPSR end date" required>
            <Input
              type="date"
              value={ppsrEndDate}
              onChange={(e) => setPpsrEndDate(e.target.value)}
            />
          </Field>
          <Field label="Standardization date">
            <Input
              type="date"
              value={stdDate}
              onChange={(e) => setStdDate(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="JIRA ref">
            <Input
              type="text"
              value={jiraNumber}
              onChange={(e) => setJiraNumber(e.target.value)}
              placeholder="e.g. JIRA-QA-1082"
            />
          </Field>
          <Field label="Review week">
            <Input
              type="text"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
              placeholder="WK-28"
            />
          </Field>
          <Field label="Coach">
            <Input
              type="text"
              value={coach}
              onChange={(e) => setCoach(e.target.value)}
              placeholder="Amit Mehta"
            />
          </Field>
          <Field label="CFT">
            <Input
              type="text"
              value={cft}
              onChange={(e) => setCft(e.target.value)}
              placeholder="Assembly CFT"
            />
          </Field>
        </div>

        <div className="bg-sunken p-4 rounded-lg border border-line space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-1.5">
            <span className="text-xs font-semibold text-ok-ink">
              Financial savings and defect reduction audit
            </span>
            <span className="text-xs text-ink-muted">
              Live calculation
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Prod qty (before)">
              <Input
                type="number"
                value={prodQtyBefore}
                onChange={(e) => setProdQtyBefore(Number(e.target.value))}
                className="tabular-nums"
              />
            </Field>
            <Field label="Rej qty (before)">
              <Input
                type="number"
                value={rejectedQtyBefore}
                onChange={(e) => setRejectedQtyBefore(Number(e.target.value))}
                className="tabular-nums text-danger-ink"
              />
            </Field>
            <Field label="Prod qty (after)">
              <Input
                type="number"
                value={prodQtyAfter}
                onChange={(e) => setProdQtyAfter(Number(e.target.value))}
                className="tabular-nums"
              />
            </Field>
            <Field label="Rej qty (after)">
              <Input
                type="number"
                value={rejectedQtyAfter}
                onChange={(e) => setRejectedQtyAfter(Number(e.target.value))}
                className="tabular-nums text-ok-ink"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <Field label="Cust demand / mo">
              <Input
                type="number"
                value={custDemandQtyMonth}
                onChange={(e) => setCustDemandQtyMonth(Number(e.target.value))}
                className="tabular-nums"
              />
            </Field>
            <Field label="Per set rej cost (₹)">
              <Input
                type="number"
                value={perSetRejectionCost}
                onChange={(e) => setPerSetRejectionCost(Number(e.target.value))}
                className="tabular-nums"
              />
            </Field>
            <div className="bg-ok-tint border border-line p-2 rounded-md flex flex-col justify-center text-center">
              <span className="text-xs font-medium text-ok-ink">Calculated monthly save</span>
              <span className="text-sm font-semibold text-ok-ink tabular-nums">
                ₹{calcCostSaveMonth.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        <Field label="Steering committee lead sign-off">
          <Input
            type="text"
            value={steeringCommitteeSign}
            onChange={(e) => setSteeringCommitteeSign(e.target.value)}
          />
        </Field>

        <Field label="Committee review remarks and feedback" required>
          <Textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Record steering review findings, audit notes, or required adjustments..."
          />
        </Field>

        {successMessage && (
          <Banner tone="ok">{successMessage}</Banner>
        )}
      </div>
    </Dialog>
  );
}
