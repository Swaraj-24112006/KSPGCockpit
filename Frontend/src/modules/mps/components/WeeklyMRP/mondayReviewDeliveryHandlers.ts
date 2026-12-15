import {
  DeliveryCommitmentStatus,
  ExplodedBOMComponentSummary,
  StockReportItem,
  VendorBuyerItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog
} from '../../types';
import { getLineItemMB52UploadDate, isScheduleReadOnly } from '../../utils/mb52LockEngine';
import { todayISO } from '../../utils/dateContext';
import { DeliveryFormData } from './mondayReviewModels';

export const buildSingleDeliveryUpdate = (
  updatedSchedule: VendorDeliverySchedule,
  vendorDeliverySchedules: VendorDeliverySchedule[],
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[],
  roleLabel: string
) => {
  const exists = vendorDeliverySchedules.some((s) => s.id === updatedSchedule.id);
  const updatedList = exists
    ? vendorDeliverySchedules.map((s) => (s.id === updatedSchedule.id ? updatedSchedule : s))
    : [...vendorDeliverySchedules, updatedSchedule];

  const changeLog: VendorDeliveryScheduleChangeLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    scheduleId: updatedSchedule.id,
    poNumber: updatedSchedule.poNumber || updatedSchedule.id,
    componentCode: updatedSchedule.componentCode,
    componentDescription: updatedSchedule.vendorName,
    vendorName: updatedSchedule.vendorName,
    changedBy: roleLabel,
    changedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    fieldChanged: 'Expected Delivery Date / Quantity (Gantt Schedule Alignment)',
    oldValue: updatedSchedule.expectedDeliveryDate,
    newValue: updatedSchedule.expectedDeliveryDate,
    reasonForChange: updatedSchedule.notes || 'Adjusted arrival date on Gantt chart to meet per-day production run'
  };

  return {
    updatedList,
    updatedLogs: [changeLog, ...deliveryScheduleChangeLogs]
  };
};

export const buildDeliveryFormFromComponent = (
  comp: ExplodedBOMComponentSummary,
  existingSched: VendorDeliverySchedule | undefined,
  stockList: StockReportItem[],
  selectedWeekId: string,
  defaultPlannerName: string
): { blockedAlert?: string; editingId: string | null; formData: DeliveryFormData } => {
  if (existingSched) {
    if (isScheduleReadOnly(existingSched, stockList)) {
      return {
        blockedAlert: `This delivery schedule is read-only: Expected delivery date (${existingSched.expectedDeliveryDate}) is prior to the MB52 upload date (${getLineItemMB52UploadDate(existingSched.componentCode, stockList)}). All data prior to the upload date is locked.`,
        editingId: null,
        formData: null as unknown as DeliveryFormData
      };
    }
    return {
      editingId: existingSched.id,
      formData: {
        scheduleRefId: existingSched.id,
        componentCode: existingSched.componentCode,
        componentDescription: comp.componentDescription,
        vendorCode: existingSched.vendorCode,
        vendorName: existingSched.vendorName,
        buyerName: existingSched.buyerName || comp.buyerName,
        expectedDeliveryDate: existingSched.expectedDeliveryDate,
        weekId: existingSched.weekId || selectedWeekId,
        promisedQty: existingSched.promisedQty,
        carrierOrTracking: existingSched.carrierOrTracking || 'Direct Road Express',
        deliveryStatus: existingSched.deliveryStatus as DeliveryFormData['deliveryStatus'],
        notes: existingSched.notes || '',
        plannerName: defaultPlannerName,
        reasonForChange: 'Rescheduled arrival date & quantity commitment for weekly production plan.'
      }
    };
  }

  const minDate = getLineItemMB52UploadDate(comp.componentCode, stockList);
  const targetDate = todayISO();
  const defaultDate = targetDate >= minDate ? targetDate : minDate;

  return {
    editingId: null,
    formData: {
      scheduleRefId: `SCH-${Date.now().toString().slice(-6)}`,
      componentCode: comp.componentCode,
      componentDescription: comp.componentDescription,
      vendorCode: comp.vendorCode,
      vendorName: comp.vendorName,
      buyerName: comp.buyerName,
      expectedDeliveryDate: defaultDate,
      weekId: selectedWeekId,
      promisedQty: Math.max(500, Math.abs(comp.stockDeficit) || 1000),
      carrierOrTracking: 'Direct Road Express',
      deliveryStatus: 'CONFIRMED_ON_TRACK',
      notes: 'Delivery commitment confirmed with vendor',
      plannerName: defaultPlannerName,
      reasonForChange: 'New delivery commitment assigned during Monday review.'
    }
  };
};

export const buildDeliveryFormFromHeatmap = (
  componentCode: string,
  schedule: VendorDeliverySchedule | undefined,
  stockList: StockReportItem[],
  vendorBuyers: VendorBuyerItem[],
  selectedWeekId: string,
  defaultPlannerName: string
): { blockedAlert?: string; editingId: string | null; formData: DeliveryFormData } => {
  const compStock = stockList.find((s) => s.partNumber === componentCode);
  const vendorBuyer = vendorBuyers.find((vb) => vb.suppliedComponents.includes(componentCode));

  if (schedule) {
    if (isScheduleReadOnly(schedule, stockList)) {
      return {
        blockedAlert: `This delivery schedule is read-only: Expected delivery date (${schedule.expectedDeliveryDate}) is prior to the MB52 upload date (${getLineItemMB52UploadDate(schedule.componentCode, stockList)}). All data prior to the upload date is locked.`,
        editingId: null,
        formData: null as unknown as DeliveryFormData
      };
    }
    return {
      editingId: schedule.id,
      formData: {
        scheduleRefId: schedule.id,
        componentCode: schedule.componentCode,
        componentDescription: compStock?.materialDescription || `Component ${schedule.componentCode}`,
        vendorCode: schedule.vendorCode,
        vendorName: schedule.vendorName,
        buyerName: schedule.buyerName || vendorBuyer?.buyerName || 'Rajesh Kumar (Buyer)',
        expectedDeliveryDate: schedule.expectedDeliveryDate,
        weekId: schedule.weekId || selectedWeekId,
        promisedQty: schedule.promisedQty,
        carrierOrTracking: schedule.carrierOrTracking || 'Direct Road Express',
        deliveryStatus: schedule.deliveryStatus as DeliveryFormData['deliveryStatus'],
        notes: schedule.notes || '',
        plannerName: defaultPlannerName,
        reasonForChange: 'Rescheduled arrival date & quantity commitment from Supply Risk Heatmap.'
      }
    };
  }

  const minDate = getLineItemMB52UploadDate(componentCode, stockList);
  const targetDate = todayISO();
  const defaultDate = targetDate >= minDate ? targetDate : minDate;

  return {
    editingId: null,
    formData: {
      scheduleRefId: `SCH-${Date.now().toString().slice(-6)}`,
      componentCode,
      componentDescription: compStock?.materialDescription || `Component ${componentCode}`,
      vendorCode: vendorBuyer?.vendorCode || 'V-1001',
      vendorName: vendorBuyer?.vendorName || 'Vendor',
      buyerName: vendorBuyer?.buyerName || 'Rajesh Kumar (Buyer)',
      expectedDeliveryDate: defaultDate,
      weekId: selectedWeekId,
      promisedQty: 1000,
      carrierOrTracking: 'Direct Road Express',
      deliveryStatus: 'CONFIRMED_ON_TRACK',
      notes: 'Delivery commitment logged from Supply Risk Heatmap',
      plannerName: defaultPlannerName,
      reasonForChange: 'New delivery commitment from Supply Risk Heatmap review.'
    }
  };
};

export const applyCancelDeliverySchedule = (
  editingScheduleId: string,
  deliveryFormData: DeliveryFormData,
  vendorDeliverySchedules: VendorDeliverySchedule[],
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[]
) => {
  const existing = vendorDeliverySchedules.find((s) => s.id === editingScheduleId);
  if (!existing) return null;

  const cancelReason =
    deliveryFormData.reasonForChange.trim() || 'Delivery schedule cancelled by user during Monday review';
  const now = new Date();
  const formattedTimestamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

  const logEntry: VendorDeliveryScheduleChangeLog = {
    id: `log-${Date.now()}`,
    scheduleId: existing.id,
    poNumber: existing.poNumber || 'SCH-CANCELLED',
    componentCode: existing.componentCode,
    componentDescription: deliveryFormData.componentDescription,
    vendorName: existing.vendorName,
    changedBy: deliveryFormData.plannerName || 'Planner',
    changedAt: formattedTimestamp,
    fieldChanged: 'Delivery Commitment Cancelled (0 pcs)',
    oldValue: `${existing.promisedQty} pcs on ${existing.expectedDeliveryDate} [${existing.deliveryStatus}]`,
    newValue: 'CANCELLED (0 pcs)',
    reasonForChange: cancelReason
  };

  const updatedSchedules = vendorDeliverySchedules.map((s) =>
    s.id === editingScheduleId
      ? {
          ...s,
          promisedQty: 0,
          deliveryStatus: 'CANCELLED' as DeliveryCommitmentStatus,
          notes: `Cancelled on ${formattedTimestamp}: ${cancelReason}`
        }
      : s
  );

  return {
    updatedLogs: [logEntry, ...deliveryScheduleChangeLogs],
    updatedSchedules
  };
};

export const applySaveDeliverySchedule = (
  editingScheduleId: string | null,
  deliveryFormData: DeliveryFormData,
  stockList: StockReportItem[],
  vendorDeliverySchedules: VendorDeliverySchedule[],
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[]
): {
  errorAlert?: string;
  updatedLogs?: VendorDeliveryScheduleChangeLog[];
  updatedSchedules?: VendorDeliverySchedule[];
} => {
  const minAllowedDate = getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList);
  if (deliveryFormData.expectedDeliveryDate < minAllowedDate) {
    return {
      errorAlert: `Invalid Delivery Date: Expected delivery date (${deliveryFormData.expectedDeliveryDate}) cannot be before the MB52 upload baseline date (${minAllowedDate}) for line item ${deliveryFormData.componentCode}. Buyer can only add schedules for future dates on or after the upload date.`
    };
  }

  const changeReason = deliveryFormData.reasonForChange.trim() || 'Delivery commitment updated during Monday review.';
  const now = new Date();
  const formattedTimestamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

  if (editingScheduleId) {
    const existing = vendorDeliverySchedules.find((s) => s.id === editingScheduleId);
    if (!existing) return {};

    const fieldChanges: string[] = [];
    if (existing.expectedDeliveryDate !== deliveryFormData.expectedDeliveryDate) {
      fieldChanges.push(`Arrival Date Changed (${existing.expectedDeliveryDate} -> ${deliveryFormData.expectedDeliveryDate})`);
    }
    if (existing.promisedQty !== deliveryFormData.promisedQty) {
      fieldChanges.push(`Promised Qty (${existing.promisedQty} -> ${deliveryFormData.promisedQty})`);
    }
    if (existing.deliveryStatus !== deliveryFormData.deliveryStatus) {
      fieldChanges.push(`Status (${existing.deliveryStatus} -> ${deliveryFormData.deliveryStatus})`);
    }
    if (existing.vendorName !== deliveryFormData.vendorName) {
      fieldChanges.push(`Vendor (${existing.vendorName} -> ${deliveryFormData.vendorName})`);
    }
    if (existing.buyerName !== deliveryFormData.buyerName) {
      fieldChanges.push(`Buyer (${existing.buyerName} -> ${deliveryFormData.buyerName})`);
    }

    const logEntry: VendorDeliveryScheduleChangeLog = {
      id: `log-${Date.now()}`,
      scheduleId: existing.id,
      poNumber: existing.poNumber || 'SCH-UPDATED',
      componentCode: existing.componentCode,
      componentDescription: deliveryFormData.componentDescription,
      vendorName: deliveryFormData.vendorName,
      changedBy: deliveryFormData.plannerName || 'Planner',
      changedAt: formattedTimestamp,
      fieldChanged: fieldChanges.join('; ') || 'Schedule Parameters Updated',
      oldValue: `${existing.promisedQty} pcs on ${existing.expectedDeliveryDate} [${existing.deliveryStatus}]`,
      newValue: `${deliveryFormData.promisedQty} pcs on ${deliveryFormData.expectedDeliveryDate} [${deliveryFormData.deliveryStatus}]`,
      reasonForChange: changeReason
    };

    const updatedSchedules = vendorDeliverySchedules.map((s) =>
      s.id === editingScheduleId
        ? {
            ...s,
            vendorName: deliveryFormData.vendorName,
            buyerName: deliveryFormData.buyerName,
            promisedQty: Number(deliveryFormData.promisedQty),
            expectedDeliveryDate: deliveryFormData.expectedDeliveryDate,
            deliveryStatus: deliveryFormData.deliveryStatus,
            carrierOrTracking: deliveryFormData.carrierOrTracking,
            notes: deliveryFormData.notes
          }
        : s
    );

    return {
      updatedLogs: [logEntry, ...deliveryScheduleChangeLogs],
      updatedSchedules
    };
  }

  const newSchedule: VendorDeliverySchedule = {
    id: `vds-${Date.now()}`,
    poNumber: `SCH-${Date.now().toString().slice(-6)}`,
    componentCode: deliveryFormData.componentCode,
    vendorCode: deliveryFormData.vendorCode,
    vendorName: deliveryFormData.vendorName,
    buyerName: deliveryFormData.buyerName,
    expectedDeliveryDate: deliveryFormData.expectedDeliveryDate,
    weekId: deliveryFormData.weekId,
    promisedQty: Number(deliveryFormData.promisedQty),
    carrierOrTracking: deliveryFormData.carrierOrTracking,
    deliveryStatus: deliveryFormData.deliveryStatus,
    notes: deliveryFormData.notes
  };

  const logEntry: VendorDeliveryScheduleChangeLog = {
    id: `log-${Date.now()}`,
    scheduleId: newSchedule.id,
    poNumber: newSchedule.poNumber,
    componentCode: newSchedule.componentCode,
    componentDescription: deliveryFormData.componentDescription,
    vendorName: newSchedule.vendorName,
    changedBy: deliveryFormData.plannerName || 'Planner',
    changedAt: formattedTimestamp,
    fieldChanged: 'New Delivery Commitment Created',
    oldValue: 'None',
    newValue: `${newSchedule.promisedQty} pcs on ${newSchedule.expectedDeliveryDate} [${newSchedule.deliveryStatus}]`,
    reasonForChange: changeReason
  };

  return {
    updatedLogs: [logEntry, ...deliveryScheduleChangeLogs],
    updatedSchedules: [...vendorDeliverySchedules, newSchedule]
  };
};

export const applyDeleteDeliverySchedule = (
  scheduleId: string,
  stockList: StockReportItem[],
  vendorDeliverySchedules: VendorDeliverySchedule[],
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[],
  changedByLabel: string
): {
  blockedAlert?: string;
  updatedLogs?: VendorDeliveryScheduleChangeLog[];
  updatedSchedules?: VendorDeliverySchedule[];
} | null => {
  const existing = vendorDeliverySchedules.find((s) => s.id === scheduleId);
  if (!existing) return null;

  if (isScheduleReadOnly(existing, stockList)) {
    return {
      blockedAlert: `Cannot delete this delivery schedule: delivery date (${existing.expectedDeliveryDate}) is prior to the MB52 upload baseline date (${getLineItemMB52UploadDate(existing.componentCode, stockList)}). All data prior to the upload date is read-only.`
    };
  }

  const reason = prompt(
    'Please enter reason for deleting/cancelling this delivery schedule:',
    'Vendor cancelled order / Line rescheduled'
  );
  if (reason === null) return null;

  const now = new Date();
  const formattedTimestamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

  const logEntry: VendorDeliveryScheduleChangeLog = {
    id: `log-${Date.now()}`,
    scheduleId: existing.id,
    poNumber: existing.poNumber || 'SCH-DELETED',
    componentCode: existing.componentCode,
    vendorName: existing.vendorName,
    changedBy: changedByLabel,
    changedAt: formattedTimestamp,
    fieldChanged: 'Schedule Removed / Deleted',
    oldValue: `${existing.promisedQty} pcs on ${existing.expectedDeliveryDate} [${existing.deliveryStatus}]`,
    newValue: 'REMOVED',
    reasonForChange: reason || 'Schedule removed during Monday review'
  };

  return {
    updatedLogs: [logEntry, ...deliveryScheduleChangeLogs],
    updatedSchedules: vendorDeliverySchedules.filter((s) => s.id !== scheduleId)
  };
};
