import React from 'react';
import { HelpCircle, Lock } from 'lucide-react';
import {
  Banner,
  Button,
  Dialog,
  Field,
  Input,
  Select,
  Table,
  Td,
  Textarea,
  Th,
  Tr
} from '../../../../ui';
import { DeliveryCommitmentStatus, MonthlyPlanItem } from '../../types';
import { ConsolidatedComponentRow } from './vendorScheduleModels';

interface SingleScheduleFormState {
  id?: string;
  poNumber: string;
  componentCode: string;
  componentDescription: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  expectedDeliveryDate: string;
  weekId: string;
  promisedQty: number;
  carrierOrTracking: string;
  deliveryStatus: DeliveryCommitmentStatus;
  notes: string;
  reasonForChange: string;
}

interface VendorScheduleFormAndCommonModalsProps {
  isSingleScheduleModalOpen: boolean;
  onCloseSingleModal: () => void;
  singleScheduleForm: SingleScheduleFormState;
  setSingleScheduleForm: React.Dispatch<React.SetStateAction<SingleScheduleFormState>>;
  consolidatedRows: ConsolidatedComponentRow[];
  getUploadDate: (compCode: string) => string;
  handleSaveSingleSchedule: (e: React.FormEvent) => void;
  isCommonPartsModalOpen: boolean;
  onCloseCommonPartsModal: () => void;
  selectedCommonComp: ConsolidatedComponentRow | null;
  monthlyPlans: MonthlyPlanItem[];
  selectedMonth: string;
}

export const VendorScheduleFormAndCommonModals: React.FC<VendorScheduleFormAndCommonModalsProps> = ({
  isSingleScheduleModalOpen,
  onCloseSingleModal,
  singleScheduleForm,
  setSingleScheduleForm,
  consolidatedRows,
  getUploadDate,
  handleSaveSingleSchedule,
  isCommonPartsModalOpen,
  onCloseCommonPartsModal,
  selectedCommonComp,
  monthlyPlans,
  selectedMonth
}) => {
  return (
    <>
      <Dialog
        open={isSingleScheduleModalOpen}
        onClose={onCloseSingleModal}
        size="md"
        title={
          singleScheduleForm.id
            ? 'Edit vendor delivery commitment'
            : 'Add vendor delivery commitment'
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" size="md" onClick={onCloseSingleModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="vendor-schedule-single-form"
              variant="primary"
              size="md"
            >
              {singleScheduleForm.id ? 'Save commitment changes' : 'Add delivery schedule'}
            </Button>
          </div>
        }
      >
        <form
          id="vendor-schedule-single-form"
          onSubmit={handleSaveSingleSchedule}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Component part no" required>
              <Select
                value={singleScheduleForm.componentCode}
                onChange={(e) => {
                  const code = e.target.value;
                  const matched = consolidatedRows.find((c) => c.componentCode === code);
                  setSingleScheduleForm((prev) => ({
                    ...prev,
                    componentCode: code,
                    componentDescription:
                      matched?.componentDescription || prev.componentDescription,
                    vendorCode: matched?.vendorCode || prev.vendorCode,
                    vendorName: matched?.vendorName || prev.vendorName,
                    buyerName: matched?.buyerName || prev.buyerName
                  }));
                }}
                className="font-code"
              >
                {consolidatedRows.map((c) => (
                  <option key={c.componentCode} value={c.componentCode}>
                    {c.componentCode} - {c.componentDescription.slice(0, 24)}...
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="PO / reference #" required>
              <Input
                type="text"
                value={singleScheduleForm.poNumber}
                onChange={(e) =>
                  setSingleScheduleForm({ ...singleScheduleForm, poNumber: e.target.value })
                }
                className="font-code font-semibold"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Vendor name" required>
              <Input
                type="text"
                value={singleScheduleForm.vendorName}
                onChange={(e) =>
                  setSingleScheduleForm({ ...singleScheduleForm, vendorName: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Assigned buyer" required>
              <Input
                type="text"
                value={singleScheduleForm.buyerName}
                onChange={(e) =>
                  setSingleScheduleForm({ ...singleScheduleForm, buyerName: e.target.value })
                }
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Field label="Expected delivery date" required>
                <Input
                  type="date"
                  min={getUploadDate(singleScheduleForm.componentCode)}
                  value={singleScheduleForm.expectedDeliveryDate}
                  onChange={(e) =>
                    setSingleScheduleForm({
                      ...singleScheduleForm,
                      expectedDeliveryDate: e.target.value
                    })
                  }
                  className="tabular-nums font-semibold"
                  required
                />
              </Field>
              <div className="mt-1.5">
                <Banner tone="warn">
                  <span className="inline-flex items-start gap-1">
                    <Lock className="w-3 h-3 mt-0.5 shrink-0" />
                    <span>
                      MB52 baseline:{' '}
                      <span className="font-semibold tabular-nums">
                        {getUploadDate(singleScheduleForm.componentCode)}
                      </span>
                      . Schedules must be on or after this date.
                    </span>
                  </span>
                </Banner>
              </div>
            </div>

            <Field label="Promised inward qty" required>
              <Input
                type="number"
                min="1"
                value={singleScheduleForm.promisedQty}
                onChange={(e) =>
                  setSingleScheduleForm({
                    ...singleScheduleForm,
                    promisedQty: Number(e.target.value)
                  })
                }
                className="tabular-nums font-semibold text-ok-ink"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Delivery status">
              <Select
                value={singleScheduleForm.deliveryStatus}
                onChange={(e) =>
                  setSingleScheduleForm({
                    ...singleScheduleForm,
                    deliveryStatus: e.target.value as any
                  })
                }
              >
                <option value="CONFIRMED_ON_TRACK">Confirmed on track</option>
                <option value="IN_TRANSIT">In transit</option>
                <option value="PARTIAL_PROMISE">Partial promise</option>
                <option value="DELAYED_AT_RISK">Delayed at risk</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
            </Field>
            <Field label="Carrier / tracking">
              <Input
                type="text"
                value={singleScheduleForm.carrierOrTracking}
                onChange={(e) =>
                  setSingleScheduleForm({
                    ...singleScheduleForm,
                    carrierOrTracking: e.target.value
                  })
                }
              />
            </Field>
          </div>

          <Field label="Mandatory reason / notes for change log" required>
            <Textarea
              rows={2}
              value={singleScheduleForm.reasonForChange}
              onChange={(e) =>
                setSingleScheduleForm({
                  ...singleScheduleForm,
                  reasonForChange: e.target.value
                })
              }
              placeholder="Explain reason for this commitment/date adjustment..."
              required
            />
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(isCommonPartsModalOpen && selectedCommonComp)}
        onClose={onCloseCommonPartsModal}
        size="md"
        title={
          selectedCommonComp
            ? `Common part: ${selectedCommonComp.componentCode}`
            : 'Common part'
        }
        footer={
          <Button type="button" variant="secondary" size="md" onClick={onCloseCommonPartsModal}>
            Close
          </Button>
        }
      >
        {selectedCommonComp && (
          <div className="space-y-3 text-xs">
            <p className="text-xs text-ink-muted">{selectedCommonComp.componentDescription}</p>

            <Banner tone="info">
              <span className="inline-flex items-start gap-2">
                <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This component is a{' '}
                  <span className="font-semibold">common / shared part</span> required by{' '}
                  <span className="font-semibold">
                    {selectedCommonComp.sharedInFGsCount} finished goods
                  </span>
                  . Total demand is consolidated across all lines.
                </span>
              </span>
            </Banner>

            <Table>
              <thead>
                <tr>
                  <Th>Finished good (FG)</Th>
                  <Th className="text-center">BOM usage / FG</Th>
                  <Th numeric>FG monthly plan</Th>
                  <Th numeric>Component demand</Th>
                </tr>
              </thead>
              <tbody>
                {selectedCommonComp.usedInFGs.map((fg) => {
                  const fgPlan = monthlyPlans.find(
                    (p) => p.fgCode === fg.fgCode && p.month === selectedMonth
                  );
                  const monthlyTarget = fgPlan ? fgPlan.monthlyTarget : 0;
                  const compDemand = monthlyTarget * fg.usagePerFG;
                  return (
                    <Tr key={fg.fgCode}>
                      <Td>
                        <div className="font-code font-semibold text-ink">{fg.fgCode}</div>
                        <div className="text-xs text-ink-muted">{fg.fgDescription}</div>
                      </Td>
                      <Td className="text-center tabular-nums font-medium">
                        {fg.usagePerFG} {selectedCommonComp.uom}
                      </Td>
                      <Td numeric className="text-ink-muted">
                        {monthlyTarget.toLocaleString()} units
                      </Td>
                      <Td numeric className="font-semibold text-brand-ink">
                        {compDemand.toLocaleString()} {selectedCommonComp.uom}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </Dialog>
    </>
  );
};
