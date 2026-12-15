import React from 'react';
import { History, Lock } from 'lucide-react';
import {
  Button,
  Card,
  Dialog,
  Field,
  Input,
  Select,
  Textarea
} from '../../../../ui';
import { StockReportItem, VendorDeliverySchedule } from '../../types';
import { getLineItemMB52UploadDate } from '../../utils/mb52LockEngine';
import { HistoryDrawerFilter } from './HistoryDrawer';
import { DeliveryFormData } from './mondayReviewModels';

interface MondayReviewDeliveryModalProps {
  isDeliveryModalOpen: boolean;
  setIsDeliveryModalOpen: (open: boolean) => void;
  editingScheduleId: string | null;
  deliveryFormData: DeliveryFormData;
  setDeliveryFormData: React.Dispatch<React.SetStateAction<DeliveryFormData>>;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  stockList: StockReportItem[];
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleSaveDeliverySchedule: (e: React.FormEvent) => void;
  handleCancelDeliveryScheduleInModal: () => void;
}

export const MondayReviewDeliveryModal: React.FC<MondayReviewDeliveryModalProps> = ({
  isDeliveryModalOpen,
  setIsDeliveryModalOpen,
  editingScheduleId,
  deliveryFormData,
  setDeliveryFormData,
  vendorDeliverySchedules,
  stockList,
  handleOpenHistoryDrawer,
  handleSaveDeliverySchedule,
  handleCancelDeliveryScheduleInModal
}) => {
  return (
    <Dialog
      open={isDeliveryModalOpen}
      onClose={() => setIsDeliveryModalOpen(false)}
      size="md"
      title={
        editingScheduleId
          ? 'Reschedule / update delivery commitment'
          : 'Add vendor inward commitment'
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div>
            {editingScheduleId && (
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={handleCancelDeliveryScheduleInModal}
                title="Cancel this delivery commitment (sets promised qty to 0 and marks Cancelled in audit log)"
              >
                Cancel schedule (0 pcs)
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsDeliveryModalOpen(false)}
            >
              Discard
            </Button>
            <Button
              type="submit"
              form="monday-review-delivery-form"
              variant="primary"
              size="md"
            >
              Save and log change
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={History}
            onClick={() =>
              handleOpenHistoryDrawer({
                poNumber: editingScheduleId
                  ? vendorDeliverySchedules.find((s) => s.id === editingScheduleId)?.poNumber
                  : undefined,
                componentCode: deliveryFormData.componentCode,
                componentDescription: deliveryFormData.componentDescription,
                vendorName: deliveryFormData.vendorName,
                title: `History: ${deliveryFormData.componentCode}`
              })
            }
            title="View modification history for this component / PO"
          >
            View history
          </Button>
        </div>

        <form
          id="monday-review-delivery-form"
          onSubmit={handleSaveDeliverySchedule}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Component code">
              <Input
                type="text"
                value={deliveryFormData.componentCode}
                readOnly
                className="bg-sunken font-code font-semibold"
              />
            </Field>
            <Field label="Vendor name (multi-vendor)" required>
              <Input
                type="text"
                value={deliveryFormData.vendorName}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, vendorName: e.target.value })
                }
                placeholder="e.g. SteelTech Solutions Ltd / Apex Metals"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Component description">
              <Input
                type="text"
                value={deliveryFormData.componentDescription}
                readOnly
                className="bg-sunken truncate"
              />
            </Field>
            <Field label="Category buyer name" required>
              <Input
                type="text"
                value={deliveryFormData.buyerName}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, buyerName: e.target.value })
                }
                placeholder="e.g. Amit Kumar / R. Deshmukh"
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Promised quantity (pcs)" required>
              <Input
                type="number"
                value={deliveryFormData.promisedQty}
                onChange={(e) =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    promisedQty: Number(e.target.value)
                  })
                }
                className="tabular-nums font-semibold"
                required
              />
            </Field>
            <div>
              <Field
                label="Expected arrival date"
                required
                hint={`Schedules must be on or after MB52 upload date (${getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList)}).`}
              >
                <Input
                  type="date"
                  min={getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList)}
                  value={deliveryFormData.expectedDeliveryDate}
                  onChange={(e) =>
                    setDeliveryFormData({
                      ...deliveryFormData,
                      expectedDeliveryDate: e.target.value
                    })
                  }
                  className="tabular-nums font-semibold"
                  required
                />
              </Field>
              <div className="text-xs text-warn-ink font-medium flex items-center gap-1 mt-1 tabular-nums">
                <Lock className="w-3 h-3 shrink-0" />
                <span>
                  MB52 lock &ge; {getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Delivery status">
              <Select
                value={deliveryFormData.deliveryStatus}
                onChange={(e) =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    deliveryStatus: e.target.value as any
                  })
                }
              >
                <option value="CONFIRMED_ON_TRACK">Confirmed on track</option>
                <option value="IN_TRANSIT">In transit</option>
                <option value="PARTIAL_PROMISE">Partial promise</option>
                <option value="DELAYED_AT_RISK">Delayed at risk</option>
              </Select>
            </Field>
            <Field label="Carrier / tracking">
              <Input
                type="text"
                value={deliveryFormData.carrierOrTracking}
                onChange={(e) =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    carrierOrTracking: e.target.value
                  })
                }
                placeholder="e.g. Bluedart Air / Direct Truck"
              />
            </Field>
          </div>

          <Field label="Planner / author name" required>
            <Input
              type="text"
              value={deliveryFormData.plannerName}
              onChange={(e) =>
                setDeliveryFormData({ ...deliveryFormData, plannerName: e.target.value })
              }
              required
            />
          </Field>

          <Card stripe="warn" className="bg-warn-tint/40 p-3 space-y-2">
            <Field label="Reason for schedule change / vendor commitment note" required>
              <Textarea
                rows={2}
                value={deliveryFormData.reasonForChange}
                onChange={(e) =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: e.target.value
                  })
                }
                placeholder="Specify reason for reschedule (e.g. Supplier expedited batch via air express; Tier-2 raw material delay...)"
                required
              />
            </Field>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange:
                      'Supplier expedited batch via air express to prevent line stoppage.'
                  })
                }
              >
                Expedited via air
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange:
                      'Vendor rescheduled arrival due to Tier-2 raw material shortage.'
                  })
                }
              >
                Tier-2 delay
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Customer pulled in delivery date for urgent dispatch.'
                  })
                }
              >
                Customer pull-in
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Truck breakdown on highway, delivery delayed by 24 hours.'
                  })
                }
              >
                Transit delay
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </Dialog>
  );
};
