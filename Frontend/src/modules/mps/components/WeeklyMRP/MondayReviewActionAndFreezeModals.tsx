import React from 'react';
import { Lock, Unlock } from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  Field,
  Input,
  Select,
  Textarea
} from '../../../../ui';
import { ActionFormData, FreezeTargetFG } from './mondayReviewModels';

interface MondayReviewActionAndFreezeModalsProps {
  isActionModalOpen: boolean;
  setIsActionModalOpen: (open: boolean) => void;
  actionFormData: ActionFormData;
  setActionFormData: React.Dispatch<React.SetStateAction<ActionFormData>>;
  handleSaveAction: (e: React.FormEvent) => void;
  isFreezeModalOpen: boolean;
  setIsFreezeModalOpen: (open: boolean) => void;
  freezeTargetFG: FreezeTargetFG | null;
  freezePlannerName: string;
  setFreezePlannerName: (val: string) => void;
  freezeNotes: string;
  setFreezeNotes: (val: string) => void;
  handleConfirmFreeze: () => void;
}

export const MondayReviewActionAndFreezeModals: React.FC<MondayReviewActionAndFreezeModalsProps> = ({
  isActionModalOpen,
  setIsActionModalOpen,
  actionFormData,
  setActionFormData,
  handleSaveAction,
  isFreezeModalOpen,
  setIsFreezeModalOpen,
  freezeTargetFG,
  freezePlannerName,
  setFreezePlannerName,
  freezeNotes,
  setFreezeNotes,
  handleConfirmFreeze
}) => {
  return (
    <>
      <Dialog
        open={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        size="md"
        title="Record Monday review action and escalation"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsActionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="monday-review-action-form" variant="primary" size="md">
              Save action
            </Button>
          </div>
        }
      >
        <form
          id="monday-review-action-form"
          onSubmit={handleSaveAction}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="FG part number">
              <Input
                type="text"
                value={actionFormData.fgCode}
                readOnly
                className="bg-sunken font-code font-semibold"
              />
            </Field>
            <Field label="Component code">
              <Input
                type="text"
                value={actionFormData.componentCode || 'All FG line components'}
                readOnly
                className="bg-sunken font-code"
              />
            </Field>
          </div>

          <Field label="Issue type">
            <Select
              value={actionFormData.issueType}
              onChange={(e) =>
                setActionFormData({ ...actionFormData, issueType: e.target.value as any })
              }
            >
              <option value="RM_SHORTAGE">Raw material / component shortage</option>
              <option value="BACKLOG_RECOVERY">Prior week backlog recovery</option>
              <option value="VENDOR_DELAY">Vendor dispatch delay / logistics</option>
              <option value="CAPACITY_LINE_SPEED">Assembly line speed and capacity</option>
              <option value="QUALITY_HOLD">Supplier quality hold / inspection</option>
            </Select>
          </Field>

          <Field label="Production impact summary" required>
            <Input
              type="text"
              value={actionFormData.impactSummary}
              onChange={(e) =>
                setActionFormData({ ...actionFormData, impactSummary: e.target.value })
              }
              required
            />
          </Field>

          <Field label="Agreed recovery action" required>
            <Textarea
              rows={2}
              value={actionFormData.agreedAction}
              onChange={(e) =>
                setActionFormData({ ...actionFormData, agreedAction: e.target.value })
              }
              placeholder="Specify action agreed during Monday review..."
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Assigned owner (buyer / planner)" required>
              <Input
                type="text"
                value={actionFormData.assignedOwner}
                onChange={(e) =>
                  setActionFormData({ ...actionFormData, assignedOwner: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Target resolution date" required>
              <Input
                type="date"
                value={actionFormData.targetResolutionDate}
                onChange={(e) =>
                  setActionFormData({
                    ...actionFormData,
                    targetResolutionDate: e.target.value
                  })
                }
                className="tabular-nums"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Action status / escalation">
              <Select
                value={actionFormData.status}
                onChange={(e) =>
                  setActionFormData({ ...actionFormData, status: e.target.value as any })
                }
              >
                <option value="AMICABLE_SOLUTION_AGREED">Amicable solution agreed</option>
                <option value="ESCALATED_LEVEL_1">Escalated: Level 1 (Plant GM)</option>
                <option value="ESCALATED_LEVEL_2">Escalated: Level 2 (Head SCM)</option>
                <option value="ESCALATED_LEVEL_3">Escalated: Level 3 (Operations VP)</option>
                <option value="RESOLVED">Resolved / closed</option>
              </Select>
            </Field>
            <Field label="Escalated to (optional)">
              <Input
                type="text"
                value={actionFormData.escalatedTo}
                onChange={(e) =>
                  setActionFormData({ ...actionFormData, escalatedTo: e.target.value })
                }
                placeholder="e.g. SCM VP / Plant GM"
              />
            </Field>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(isFreezeModalOpen && freezeTargetFG)}
        onClose={() => setIsFreezeModalOpen(false)}
        size="sm"
        title={
          freezeTargetFG
            ? freezeTargetFG.currentStatus === 'FROZEN'
              ? `Unfreeze plan: ${freezeTargetFG.fgCode}`
              : `Freeze plan: ${freezeTargetFG.fgCode}`
            : 'Plan freeze'
        }
        footer={
          freezeTargetFG && (
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setIsFreezeModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={freezeTargetFG.currentStatus === 'FROZEN' ? 'danger' : 'primary'}
                size="md"
                icon={freezeTargetFG.currentStatus === 'FROZEN' ? Unlock : Lock}
                onClick={handleConfirmFreeze}
              >
                {freezeTargetFG.currentStatus === 'FROZEN'
                  ? 'Confirm unfreeze'
                  : 'Confirm freeze plan'}
              </Button>
            </div>
          )
        }
      >
        {freezeTargetFG && (
          <div className="space-y-3 text-xs">
            <Card className="bg-sunken p-3">
              <div className="font-semibold text-ink">{freezeTargetFG.fgDescription}</div>
              <div className="text-ink-muted mt-1">
                Weekly gross target:{' '}
                <span className="tabular-nums font-semibold text-ink">
                  {freezeTargetFG.grossTarget.toLocaleString()} units
                </span>
              </div>
              {freezeTargetFG.currentStatus !== 'FROZEN' && (
                <p className="text-xs text-ink-muted mt-2">
                  Freezing this plan will reserve all required BOM components and shared common parts in the MB52 unrestricted pool for this FG line.
                </p>
              )}
            </Card>

            <Field label="Supply planner" required>
              <Input
                type="text"
                value={freezePlannerName}
                onChange={(e) => setFreezePlannerName(e.target.value)}
                required
              />
            </Field>

            <Field label="Freeze / release notes">
              <Textarea
                rows={2}
                value={freezeNotes}
                onChange={(e) => setFreezeNotes(e.target.value)}
              />
            </Field>
          </div>
        )}
      </Dialog>
    </>
  );
};
