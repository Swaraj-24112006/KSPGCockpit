import React, { useEffect } from 'react';
import { PpsrReport } from '../../../../types';
import { X } from 'lucide-react';
import { Badge, Button, Card, Checkbox, Dialog, Field, Input, Select, Textarea } from '../../../../ui';

interface PpsrSystemModalsProps {
  reports: PpsrReport[];
  showAddMeeting: boolean;
  setShowAddMeeting: (v: boolean) => void;
  mtgDate: string;
  setMtgDate: (v: string) => void;
  mtgNextReviewDate: string;
  setMtgNextReviewDate: (v: string) => void;
  mtgChairperson: string;
  setMtgChairperson: (v: string) => void;
  mtgAttendees: string;
  setMtgAttendees: (v: string) => void;
  mtgSelectedPpsrIds: string[];
  setMtgSelectedPpsrIds: (v: string[]) => void;
  mtgKeyDiscussionPoints: string;
  setMtgKeyDiscussionPoints: (v: string) => void;
  handleSaveMeetingMinutes: (e: React.FormEvent) => void;
  editingReport: PpsrReport | null;
  setEditingReport: (v: PpsrReport | null) => void;
  editJiraNumber: string;
  setEditJiraNumber: (v: string) => void;
  editWeek: string;
  setEditWeek: (v: string) => void;
  editCoach: string;
  setEditCoach: (v: string) => void;
  editCft: string;
  setEditCft: (v: string) => void;
  editStdStatusMF: 'Pending' | 'Completed' | 'N/A';
  setEditStdStatusMF: (v: 'Pending' | 'Completed' | 'N/A') => void;
  editStdDate: string;
  setEditStdDate: (v: string) => void;
  editResponsibility: string;
  setEditResponsibility: (v: string) => void;
  editPpsrEndDate: string;
  setEditPpsrEndDate: (v: string) => void;
  editProdQtyBefore: number;
  setEditProdQtyBefore: (v: number) => void;
  editRejectedQtyBefore: number;
  setEditRejectedQtyBefore: (v: number) => void;
  editProdQtyAfter: number;
  setEditProdQtyAfter: (v: number) => void;
  editRejectedQtyAfter: number;
  setEditRejectedQtyAfter: (v: number) => void;
  editCustDemandQtyMonth: number;
  setEditCustDemandQtyMonth: (v: number) => void;
  editPerSetRejectionCost: number;
  setEditPerSetRejectionCost: (v: number) => void;
  editEffectivityText: string;
  setEditEffectivityText: (v: string) => void;
  editRemarks: string;
  setEditRemarks: (v: string) => void;
  handleSaveSpreadsheetMetrics: (e: React.FormEvent) => void;
}

export function PpsrSystemModals(props: PpsrSystemModalsProps) {
  useEffect(() => {
    if (!props.editingReport) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.setEditingReport(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [props.editingReport, props.setEditingReport]);

  return (
    <>
      <Dialog
        open={props.showAddMeeting}
        onClose={() => props.setShowAddMeeting(false)}
        title="Log minutes of review meeting"
        size="md"
      >
        <form onSubmit={props.handleSaveMeetingMinutes} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Meeting date" required>
              <Input
                type="date"
                required
                value={props.mtgDate}
                onChange={(e) => props.setMtgDate(e.target.value)}
              />
            </Field>
            <Field label="Next review date">
              <Input
                type="date"
                value={props.mtgNextReviewDate}
                onChange={(e) => props.setMtgNextReviewDate(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Meeting chairperson / lead" required>
            <Input
              type="text"
              required
              placeholder="e.g. Amit Mehta (Plant Quality Head)"
              value={props.mtgChairperson}
              onChange={(e) => props.setMtgChairperson(e.target.value)}
            />
          </Field>

          <Field label="Attendees (comma separated)" required>
            <Input
              type="text"
              required
              placeholder="e.g. Sunita Rao, Arjun Mehra, Rajesh Patil"
              value={props.mtgAttendees}
              onChange={(e) => props.setMtgAttendees(e.target.value)}
            />
          </Field>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-ink">Associate reviewed PPSRs</span>
            <div className="bg-sunken/40 border border-line rounded-md p-3 grid grid-cols-2 gap-1.5 max-h-[120px] overflow-y-auto">
              {props.reports.map(r => (
                <Checkbox
                  key={r.id}
                  label={r.ppsrNo}
                  checked={props.mtgSelectedPpsrIds.includes(r.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      props.setMtgSelectedPpsrIds([...props.mtgSelectedPpsrIds, r.id]);
                    } else {
                      props.setMtgSelectedPpsrIds(props.mtgSelectedPpsrIds.filter(id => id !== r.id));
                    }
                  }}
                />
              ))}
            </div>
          </div>

          <Field label="Key decisions & action plan" required>
            <Textarea
              required
              rows={4}
              placeholder="Review findings, status updates, roadblocks, and next actions..."
              value={props.mtgKeyDiscussionPoints}
              onChange={(e) => props.setMtgKeyDiscussionPoints(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="secondary" onClick={() => props.setShowAddMeeting(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save minutes
            </Button>
          </div>
        </form>
      </Dialog>

      {props.editingReport && (
        <div
          className="fixed inset-0 bg-ink/40 flex items-center justify-end z-50"
          onClick={() => props.setEditingReport(null)}
        >
          <div
            className="bg-surface h-full w-full max-w-xl shadow-overlay border-l border-line flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 flex items-center justify-between border-b border-line bg-surface shrink-0">
              <div>
                <Badge tone="warn">Spreadsheet metrics log</Badge>
                <h3 className="text-base font-semibold text-ink mt-1">
                  Update review · <span className="font-code">{props.editingReport.ppsrNo}</span>
                </h3>
              </div>
              <Button
                size="sm"
                variant="ghost"
                icon={X}
                aria-label="Close drawer"
                onClick={() => props.setEditingReport(null)}
              />
            </div>

            <form onSubmit={props.handleSaveSpreadsheetMetrics} className="flex-1 overflow-y-auto p-6 space-y-5 bg-canvas">
              <Card className="space-y-2">
                <h4 className="text-xs font-semibold text-ink-muted">PPSR context info</h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-ink-muted block">Standard no:</span>
                    <span className="font-code font-semibold text-ink">{props.editingReport.ppsrNo}</span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Project title:</span>
                    <span className="font-semibold text-ink truncate block" title={props.editingReport.title}>
                      {props.editingReport.title}
                    </span>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                <Field label="JIRA reference no">
                  <Input
                    type="text"
                    placeholder="e.g. JIRA-QA-1082"
                    value={props.editJiraNumber}
                    onChange={(e) => props.setEditJiraNumber(e.target.value)}
                  />
                </Field>
                <Field label="PPSR review week">
                  <Input
                    type="text"
                    placeholder="e.g. WK-28"
                    value={props.editWeek}
                    onChange={(e) => props.setEditWeek(e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Team coach / sponsor">
                  <Input
                    type="text"
                    placeholder="e.g. Amit Mehta"
                    value={props.editCoach}
                    onChange={(e) => props.setEditCoach(e.target.value)}
                  />
                </Field>
                <Field label="Cross functional team (CFT)">
                  <Input
                    type="text"
                    placeholder="e.g. Assembly CFT"
                    value={props.editCft}
                    onChange={(e) => props.setEditCft(e.target.value)}
                  />
                </Field>
              </div>

              <Card className="grid grid-cols-2 gap-4 bg-sunken/30">
                <Field label="Standard (MF) status">
                  <Select
                    value={props.editStdStatusMF}
                    onChange={(e: any) => props.setEditStdStatusMF(e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="N/A">N/A</option>
                  </Select>
                </Field>
                <Field label="Standard (MF) date">
                  <Input
                    type="date"
                    value={props.editStdDate}
                    onChange={(e) => props.setEditStdDate(e.target.value)}
                  />
                </Field>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Lead responsibility" required>
                  <Input
                    type="text"
                    required
                    value={props.editResponsibility}
                    onChange={(e) => props.setEditResponsibility(e.target.value)}
                  />
                </Field>
                <Field label="PPSR end date">
                  <Input
                    type="date"
                    value={props.editPpsrEndDate}
                    onChange={(e) => props.setEditPpsrEndDate(e.target.value)}
                  />
                </Field>
              </div>

              <Card className="space-y-4">
                <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
                  Production vs rejection sizing
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Prod qty (before)">
                    <Input
                      type="number"
                      value={props.editProdQtyBefore}
                      onChange={(e) => props.setEditProdQtyBefore(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                  <Field label="Rejected qty (before)">
                    <Input
                      type="number"
                      value={props.editRejectedQtyBefore}
                      onChange={(e) => props.setEditRejectedQtyBefore(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Prod qty (after)">
                    <Input
                      type="number"
                      value={props.editProdQtyAfter}
                      onChange={(e) => props.setEditProdQtyAfter(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                  <Field label="Rejected qty (after)">
                    <Input
                      type="number"
                      value={props.editRejectedQtyAfter}
                      onChange={(e) => props.setEditRejectedQtyAfter(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-line">
                  <Field label="Monthly customer demand">
                    <Input
                      type="number"
                      value={props.editCustDemandQtyMonth}
                      onChange={(e) => props.setEditCustDemandQtyMonth(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                  <Field label="Per set rejection cost (₹)">
                    <Input
                      type="number"
                      value={props.editPerSetRejectionCost}
                      onChange={(e) => props.setEditPerSetRejectionCost(Math.max(0, Number(e.target.value)))}
                    />
                  </Field>
                </div>

                <div className="bg-sunken border border-line p-4 rounded-md space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">% rejection (before):</span>
                    <span className="text-danger-ink font-semibold tabular-nums">
                      {(props.editProdQtyBefore > 0 ? (props.editRejectedQtyBefore / props.editProdQtyBefore * 100) : 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">% rejection (after):</span>
                    <span className="text-ok-ink font-semibold tabular-nums">
                      {(props.editProdQtyAfter > 0 ? (props.editRejectedQtyAfter / props.editProdQtyAfter * 100) : 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-1.5 mt-1.5 font-semibold">
                    <span className="text-ink">Projected savings / month:</span>
                    <span className="text-ok-ink tabular-nums">
                      ₹{Math.round(
                        Math.max(0,
                          (props.editProdQtyBefore > 0 ? (props.editRejectedQtyBefore / props.editProdQtyBefore) : 0) -
                          (props.editProdQtyAfter > 0 ? (props.editRejectedQtyAfter / props.editProdQtyAfter) : 0)
                        ) * props.editCustDemandQtyMonth * props.editPerSetRejectionCost
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </Card>

              <Field label="Effectivity results summary">
                <Input
                  type="text"
                  placeholder="e.g. Zero defects achieved after implementation."
                  value={props.editEffectivityText}
                  onChange={(e) => props.setEditEffectivityText(e.target.value)}
                />
              </Field>

              <Field label="Remarks">
                <Textarea
                  rows={2}
                  placeholder="Any additional feedback or validation results..."
                  value={props.editRemarks}
                  onChange={(e) => props.setEditRemarks(e.target.value)}
                />
              </Field>

              <div className="flex gap-2 shrink-0 pt-4 border-t border-line justify-end">
                <Button variant="secondary" onClick={() => props.setEditingReport(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save metrics
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
