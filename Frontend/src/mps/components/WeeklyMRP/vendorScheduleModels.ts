import * as XLSX from 'xlsx';
import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  VendorDeliverySchedule,
  DeliveryCommitmentStatus
} from '../../types';
import { isDateInWeek } from '../../utils/weeklyMrpEngine';

export interface ConsolidatedComponentRow {
  componentCode: string;
  componentDescription: string;
  category: 'RM' | 'PM';
  uom: string;
  isCommonPart: boolean;
  usedInFGs: { fgCode: string; fgDescription: string; usagePerFG: number }[];
  sharedInFGsCount: number;
  buyerName: string;
  vendorName: string;
  vendorCode: string;
  leadTimeDays: number;
  totalPhysicalStock: number;
  reservedStock: number;
  availableStock: number;
  weeklyGrossReq: Record<string, number>;
  weeklyInwardDeliveries: Record<string, number>;
  weeklySchedules: Record<string, VendorDeliverySchedule[]>;
  selectedScopeGrossReq: number;
  selectedScopeInward: number;
  selectedScopeBalance: number;
  selectedScopeDeficit: number;
  hasShortage: boolean;
  activeSchedulesForScope: VendorDeliverySchedule[];
  monthTotalGrossReq: number;
  monthTotalInward: number;
  monthEndingBalance: number;
}

export interface ParsedScheduleRow {
  rowIndex: number;
  poNumber: string;
  componentCode: string;
  componentDescription: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  expectedDeliveryDate: string;
  weekNo?: number;
  weekId?: string;
  promisedQty: number;
  deliveryStatus: DeliveryCommitmentStatus;
  carrierOrTracking: string;
  notes: string;
  isValid: boolean;
  validationStatus: 'VALID' | 'WARNING' | 'ERROR';
  validationMessage: string;
}

export function downloadBlankScheduleTemplate(selectedMonth: string, activeWeek?: WeekDefinition): string {
  const headers = [
    'PO_Number',
    'Component_Code',
    'Component_Description',
    'Vendor_Code',
    'Vendor_Name',
    'Buyer_Name',
    'Expected_Delivery_Date',
    'Week_No',
    'Promised_Quantity',
    'Delivery_Status',
    'Carrier_Or_Tracking',
    'Notes'
  ];

  const sampleRows = [
    {
      PO_Number: 'PO-2026-8801',
      Component_Code: '100201',
      Component_Description: 'Die-Cast Aluminum Housing (Panther)',
      Vendor_Code: 'V-1020',
      Vendor_Name: 'CastAlu Technologies GmbH',
      Buyer_Name: 'Rajesh Kumar',
      Expected_Delivery_Date: `${selectedMonth}-10`,
      Week_No: activeWeek?.weekNo || 1,
      Promised_Quantity: 3500,
      Delivery_Status: 'CONFIRMED_ON_TRACK',
      Carrier_Or_Tracking: 'Direct Express Truck (TN-04-AB-9821)',
      Notes: 'Confirmed by vendor for Monday morning dock receipt'
    },
    {
      PO_Number: 'PO-2026-8802',
      Component_Code: '200405',
      Component_Description: 'Composite Carbon Sliding Vane (3-Set)',
      Vendor_Code: 'V-1030',
      Vendor_Name: 'CarbonTech Materials AG',
      Buyer_Name: 'Ananya Sharma',
      Expected_Delivery_Date: `${selectedMonth}-12`,
      Week_No: activeWeek?.weekNo || 1,
      Promised_Quantity: 4000,
      Delivery_Status: 'CONFIRMED_ON_TRACK',
      Carrier_Or_Tracking: 'DHL Freight Logistics',
      Notes: 'Weekly batch shipment'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows, { header: headers });
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 16 },
    { wch: 38 },
    { wch: 14 },
    { wch: 28 },
    { wch: 18 },
    { wch: 24 },
    { wch: 10 },
    { wch: 18 },
    { wch: 22 },
    { wch: 30 },
    { wch: 40 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule_Template');

  const fileName = `SAP_Vendor_Delivery_Schedule_Blank_Template_${selectedMonth}.xlsx`;
  XLSX.writeFile(workbook, fileName);
  return fileName;
}

export function downloadPrefilledScheduleTemplate(
  selectedMonth: string,
  scopeMode: 'WEEK' | 'MONTH',
  activeWeek: WeekDefinition | undefined,
  consolidatedRows: ConsolidatedComponentRow[]
): string {
  const scopeLabel = scopeMode === 'WEEK' ? `Week_${activeWeek?.weekNo || 1}` : 'Full_Month';

  const dataToExport = consolidatedRows.map((r, idx) => {
    const suggestedDate = scopeMode === 'WEEK' && activeWeek?.startDate ? activeWeek.startDate : `${selectedMonth}-10`;
    const suggestedQty = r.hasShortage ? r.selectedScopeDeficit : r.selectedScopeGrossReq > 0 ? r.selectedScopeGrossReq : 1000;

    return {
      PO_Number: `PO-${selectedMonth.replace('-', '')}-${(9000 + idx).toString()}`,
      Component_Code: r.componentCode,
      Component_Description: r.componentDescription,
      Category: r.category,
      Is_Common_Part: r.isCommonPart ? `YES (${r.sharedInFGsCount} FGs)` : 'NO',
      Vendor_Code: r.vendorCode,
      Vendor_Name: r.vendorName,
      Buyer_Name: r.buyerName,
      Lead_Time_Days: r.leadTimeDays,
      MB52_Available_Stock: r.availableStock,
      Gross_Requirement: r.selectedScopeGrossReq,
      Current_Scheduled_Inward: r.selectedScopeInward,
      Deficit_Shortage: r.selectedScopeDeficit,
      Expected_Delivery_Date: suggestedDate,
      Week_No: activeWeek?.weekNo || 1,
      Promised_Quantity: suggestedQty,
      Delivery_Status: r.hasShortage ? 'CONFIRMED_ON_TRACK' : 'CONFIRMED_ON_TRACK',
      Carrier_Or_Tracking: 'Road Logistics Standard',
      Notes: r.isCommonPart
        ? `Shared in ${r.sharedInFGsCount} Finished Goods. Maintain priority inward.`
        : 'Standard production replenishment'
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(dataToExport);
  worksheet['!cols'] = [
    { wch: 18 },
    { wch: 16 },
    { wch: 38 },
    { wch: 10 },
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
    { wch: 18 },
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
    { wch: 24 },
    { wch: 18 },
    { wch: 22 },
    { wch: 10 },
    { wch: 18 },
    { wch: 22 },
    { wch: 26 },
    { wch: 40 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Consolidated_Requirements');

  const fileName = `SAP_RM_Requirements_PreFilled_Schedule_${selectedMonth}_${scopeLabel}.xlsx`;
  XLSX.writeFile(workbook, fileName);
  return fileName;
}

export function exportConsolidatedScheduleMatrix(
  selectedMonth: string,
  filteredRows: ConsolidatedComponentRow[],
  monthWeeks: WeekDefinition[]
): string {
  const dataToExport = filteredRows.map((r) => {
    const rowObj: Record<string, string | number> = {
      'Component Code': r.componentCode,
      Description: r.componentDescription,
      Category: r.category,
      UOM: r.uom,
      'Is Common Item': r.isCommonPart ? `Shared in ${r.sharedInFGsCount} FGs` : 'Single FG',
      Buyer: r.buyerName,
      Vendor: r.vendorName,
      'Vendor Code': r.vendorCode,
      'MB52 Physical Stock': r.totalPhysicalStock,
      'Frozen Reserved': r.reservedStock,
      'Available Stock': r.availableStock
    };

    monthWeeks.forEach((w) => {
      rowObj[`${w.weekLabel} Gross Req`] = r.weeklyGrossReq[w.id] || 0;
      rowObj[`${w.weekLabel} Inward Inbound`] = r.weeklyInwardDeliveries[w.id] || 0;
    });

    rowObj['Total Month Gross Demand'] = r.monthTotalGrossReq;
    rowObj['Total Month Inward Scheduled'] = r.monthTotalInward;
    rowObj['Ending Balance'] = r.monthEndingBalance;
    rowObj['Current Status'] = r.hasShortage ? 'SHORTAGE_DEFICIT' : 'ADEQUATE';

    return rowObj;
  });

  const worksheet = XLSX.utils.json_to_sheet(dataToExport);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Consolidated_RM_Matrix');

  const fileName = `Consolidated_RM_Schedule_Matrix_${selectedMonth}.xlsx`;
  XLSX.writeFile(workbook, fileName);
  return fileName;
}

export function parseRawScheduleRows(params: {
  rawRows: any[];
  selectedMonth: string;
  monthWeeks: WeekDefinition[];
  activeWeek?: WeekDefinition;
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  getUploadDate: (compCode: string) => string;
}): ParsedScheduleRow[] {
  const { rawRows, selectedMonth, monthWeeks, activeWeek, boms, vendorBuyers, getUploadDate } = params;
  const parsed: ParsedScheduleRow[] = [];

  rawRows.forEach((row, idx) => {
    const normalizedRow: Record<string, any> = {};
    Object.keys(row).forEach((key) => {
      const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      normalizedRow[cleanKey] = row[key];
    });

    const compCode = String(
      normalizedRow['componentcode'] ||
        normalizedRow['component'] ||
        normalizedRow['partnumber'] ||
        normalizedRow['material'] ||
        normalizedRow['itemcode'] ||
        ''
    ).trim();

    const poNumber = String(
      normalizedRow['ponumber'] ||
        normalizedRow['po'] ||
        normalizedRow['scheduleref'] ||
        normalizedRow['schedulerefid'] ||
        `PO-UP-${Date.now().toString().slice(-4)}-${idx + 1}`
    ).trim();

    const promisedQty = Number(
      normalizedRow['promisedquantity'] ||
        normalizedRow['promisedqty'] ||
        normalizedRow['quantity'] ||
        normalizedRow['qty'] ||
        normalizedRow['inwardqty'] ||
        0
    );

    let deliveryDateStr = String(
      normalizedRow['expecteddeliverydate'] ||
        normalizedRow['deliverydate'] ||
        normalizedRow['date'] ||
        normalizedRow['arrivaldate'] ||
        ''
    ).trim();

    if (!isNaN(Number(deliveryDateStr)) && Number(deliveryDateStr) > 40000) {
      const jsDate = new Date((Number(deliveryDateStr) - 25569) * 86400 * 1000);
      deliveryDateStr = jsDate.toISOString().split('T')[0];
    }

    if (!deliveryDateStr || deliveryDateStr.length < 5) {
      deliveryDateStr = activeWeek?.startDate || `${selectedMonth}-10`;
    }

    const weekNoVal = Number(normalizedRow['weekno'] || normalizedRow['week'] || 0);
    let matchedWeek = monthWeeks.find((w) => isDateInWeek(deliveryDateStr, w));
    if (!matchedWeek && weekNoVal > 0) {
      matchedWeek = monthWeeks.find((w) => w.weekNo === weekNoVal);
    }
    if (!matchedWeek) {
      matchedWeek = activeWeek || monthWeeks[0];
    }

    const matchedBOM = boms.find((b) => b.componentCode === compCode);
    const matchedVB = vendorBuyers.find((vb) => vb.suppliedComponents.includes(compCode));

    const compDesc = String(
      normalizedRow['componentdescription'] ||
        normalizedRow['description'] ||
        matchedBOM?.componentDescription ||
        'Direct Component'
    );

    const vendorCode = String(normalizedRow['vendorcode'] || matchedVB?.vendorCode || 'V-1000');
    const vendorName = String(normalizedRow['vendorname'] || matchedVB?.vendorName || 'Designated Supplier');
    const buyerName = String(normalizedRow['buyername'] || matchedVB?.buyerName || 'Rajesh Kumar (Buyer)');

    const rawStatus = String(normalizedRow['deliverystatus'] || normalizedRow['status'] || 'CONFIRMED_ON_TRACK')
      .toUpperCase()
      .replace(/\s+/g, '_');

    let deliveryStatus: DeliveryCommitmentStatus = 'CONFIRMED_ON_TRACK';
    if (rawStatus.includes('TRANSIT')) deliveryStatus = 'IN_TRANSIT';
    else if (rawStatus.includes('PARTIAL')) deliveryStatus = 'PARTIAL_PROMISE';
    else if (rawStatus.includes('DELAY') || rawStatus.includes('RISK')) deliveryStatus = 'DELAYED_AT_RISK';
    else if (rawStatus.includes('CANCEL')) deliveryStatus = 'CANCELLED';

    const carrierOrTracking = String(
      normalizedRow['carrierortracking'] || normalizedRow['carrier'] || normalizedRow['tracking'] || 'Direct Road Logistics'
    );

    const notes = String(
      normalizedRow['notes'] || normalizedRow['remark'] || 'Uploaded via Excel bulk schedule updater'
    );

    let isValid = true;
    let validationStatus: 'VALID' | 'WARNING' | 'ERROR' = 'VALID';
    let validationMessage = 'Valid & verified against Master Data';

    if (!compCode) {
      isValid = false;
      validationStatus = 'ERROR';
      validationMessage = 'Missing Component Code';
    } else if (!matchedBOM) {
      validationStatus = 'WARNING';
      validationMessage = 'Component Code not found in BOM master (will register as standalone)';
    }

    if (promisedQty <= 0) {
      isValid = false;
      validationStatus = 'ERROR';
      validationMessage = 'Promised quantity must be greater than 0';
    }

    const minAllowedDate = getUploadDate(compCode);
    if (compCode && deliveryDateStr < minAllowedDate) {
      isValid = false;
      validationStatus = 'ERROR';
      validationMessage = `Invalid Delivery Date: ${deliveryDateStr} is before MB52 upload date (${minAllowedDate}) for ${compCode}. Buyer can only add schedules for future dates on or after upload date.`;
    }

    parsed.push({
      rowIndex: idx + 1,
      poNumber,
      componentCode: compCode,
      componentDescription: compDesc,
      vendorCode,
      vendorName,
      buyerName,
      expectedDeliveryDate: deliveryDateStr,
      weekNo: matchedWeek?.weekNo,
      weekId: matchedWeek?.id,
      promisedQty,
      deliveryStatus,
      carrierOrTracking,
      notes,
      isValid,
      validationStatus,
      validationMessage
    });
  });

  return parsed;
}
