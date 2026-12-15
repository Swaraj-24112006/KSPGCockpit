import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  MonthlyPlanItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  DeliveryCommitmentStatus,
  UserRole,
  FGPlanFreezeItem
} from '../../types';
import { isScheduleReadOnly, getLineItemMB52UploadDate } from '../../utils/mb52LockEngine';
import { HistoryDrawerFilter } from './HistoryDrawer';
import {
  ConsolidatedComponentRow,
  ParsedScheduleRow,
  downloadBlankScheduleTemplate,
  downloadPrefilledScheduleTemplate,
  exportConsolidatedScheduleMatrix,
  parseRawScheduleRows
} from './vendorScheduleModels';
import { computeConsolidatedVendorRows } from './vendorScheduleCalc';
import {
  buildAutoFillSchedulesAndLogs,
  buildBulkUploadSchedulesAndLogs,
  buildSingleScheduleSaveResult
} from './vendorScheduleActions';

interface UseVendorScheduleManagerOptions {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  onUpdateVendorDeliverySchedules: (schedules: VendorDeliverySchedule[]) => void;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  onUpdateDeliveryScheduleChangeLogs: (logs: VendorDeliveryScheduleChangeLog[]) => void;
  selectedMonth: string;
  currentRole: UserRole;
  openingStockDate?: string;
  planFreezeList?: FGPlanFreezeItem[];
  globalSearchTerm: string;
  selectedWeekIdProp?: string;
  onSelectWeekProp?: (weekId: string) => void;
}

export function useVendorScheduleManager({
  monthlyPlans,
  weeks,
  boms,
  vendorBuyers,
  stockList,
  vendorDeliverySchedules,
  onUpdateVendorDeliverySchedules,
  deliveryScheduleChangeLogs,
  onUpdateDeliveryScheduleChangeLogs,
  selectedMonth,
  currentRole,
  openingStockDate,
  planFreezeList,
  globalSearchTerm,
  selectedWeekIdProp,
  onSelectWeekProp
}: UseVendorScheduleManagerOptions) {
  const getUploadDate = (compCode: string) => {
    return getLineItemMB52UploadDate(compCode, stockList, openingStockDate);
  };

  const [activeTab, setActiveTab] = useState<'supply_risk_heatmap' | 'consolidated_matrix' | 'schedules_list'>('consolidated_matrix');
  const [scopeMode, setScopeMode] = useState<'WEEK' | 'MONTH'>('WEEK');

  const monthWeeks = useMemo(() => {
    return weeks.filter((w) => w.month === selectedMonth).sort((a, b) => a.weekNo - b.weekNo);
  }, [weeks, selectedMonth]);

  const [localWeekId, setLocalWeekId] = useState<string>(() => monthWeeks[0]?.id || '');
  const activeWeekId = selectedWeekIdProp || localWeekId;
  const setActiveWeekId = (id: string) => {
    if (onSelectWeekProp) onSelectWeekProp(id);
    else setLocalWeekId(id);
  };

  React.useEffect(() => {
    if (monthWeeks.length > 0 && !monthWeeks.some((w) => w.id === activeWeekId)) {
      setActiveWeekId(monthWeeks[0].id);
    }
  }, [monthWeeks, activeWeekId]);

  const activeWeek = monthWeeks.find((w) => w.id === activeWeekId) || monthWeeks[0];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBuyer, setSelectedBuyer] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [criticalityFilter, setCriticalityFilter] = useState<'ALL' | 'SHORTAGES_ONLY' | 'COMMON_ONLY' | 'SCHEDULED_ONLY'>('ALL');

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isSingleScheduleModalOpen, setIsSingleScheduleModalOpen] = useState(false);
  const [isCommonPartsModalOpen, setIsCommonPartsModalOpen] = useState(false);
  const [selectedCommonComp, setSelectedCommonComp] = useState<ConsolidatedComponentRow | null>(null);

  const [singleScheduleForm, setSingleScheduleForm] = useState<{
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
  }>({
    poNumber: '',
    componentCode: '',
    componentDescription: '',
    vendorCode: '',
    vendorName: '',
    buyerName: '',
    expectedDeliveryDate: '',
    weekId: '',
    promisedQty: 1000,
    carrierOrTracking: 'Direct Express Truck',
    deliveryStatus: 'CONFIRMED_ON_TRACK',
    notes: '',
    reasonForChange: ''
  });

  const [uploadScope, setUploadScope] = useState<'SELECTED_WEEK' | 'FULL_MONTH'>('SELECTED_WEEK');
  const [importMode, setImportMode] = useState<'APPEND' | 'OVERWRITE'>('APPEND');
  const [parsedRows, setParsedRows] = useState<ParsedScheduleRow[]>([]);
  const [pastedText, setPastedText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadPlannerName, setUploadPlannerName] = useState(() =>
    currentRole === 'supply_planner' ? 'Rajesh Kumar (Supply Planner / Buyer)' : 'Supply Operations Lead'
  );

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historyDrawerFilter, setHistoryDrawerFilter] = useState<HistoryDrawerFilter | null>(null);

  const handleOpenHistoryDrawer = (filter?: HistoryDrawerFilter) => {
    setHistoryDrawerFilter(filter || null);
    setIsHistoryDrawerOpen(true);
  };

  const buyerOptions = useMemo(() => {
    const buyers = new Set<string>();
    vendorBuyers.forEach((vb) => {
      if (vb.buyerName) buyers.add(vb.buyerName);
    });
    return Array.from(buyers).sort();
  }, [vendorBuyers]);

  const consolidatedRows = useMemo(
    () =>
      computeConsolidatedVendorRows({
        monthlyPlans,
        boms,
        vendorBuyers,
        stockList,
        vendorDeliverySchedules,
        selectedMonth,
        monthWeeks,
        scopeMode,
        activeWeek,
        openingStockDate,
        planFreezeList
      }),
    [monthlyPlans, boms, vendorBuyers, stockList, vendorDeliverySchedules, selectedMonth, monthWeeks, scopeMode, activeWeek, openingStockDate, planFreezeList]
  );

  const filteredRows = useMemo(() => {
    return consolidatedRows.filter((r) => {
      if (selectedBuyer !== 'ALL' && r.buyerName !== selectedBuyer) return false;
      if (selectedCategory !== 'ALL' && r.category !== selectedCategory) return false;
      if (criticalityFilter === 'SHORTAGES_ONLY' && !r.hasShortage) return false;
      if (criticalityFilter === 'COMMON_ONLY' && !r.isCommonPart) return false;
      if (criticalityFilter === 'SCHEDULED_ONLY' && r.selectedScopeInward <= 0) return false;

      const term = searchTerm.trim().toLowerCase();
      const globalTerm = globalSearchTerm.trim().toLowerCase();

      const matchesInternal =
        !term ||
        r.componentCode.toLowerCase().includes(term) ||
        r.componentDescription.toLowerCase().includes(term) ||
        r.vendorName.toLowerCase().includes(term) ||
        r.buyerName.toLowerCase().includes(term) ||
        r.usedInFGs.some((fg) => fg.fgCode.toLowerCase().includes(term) || fg.fgDescription.toLowerCase().includes(term));

      const matchesGlobal =
        !globalTerm ||
        r.componentCode.toLowerCase().includes(globalTerm) ||
        r.componentDescription.toLowerCase().includes(globalTerm) ||
        r.vendorName.toLowerCase().includes(globalTerm) ||
        r.buyerName.toLowerCase().includes(globalTerm) ||
        r.usedInFGs.some((fg) => fg.fgCode.toLowerCase().includes(globalTerm) || fg.fgDescription.toLowerCase().includes(globalTerm));

      return matchesInternal && matchesGlobal;
    });
  }, [consolidatedRows, selectedBuyer, selectedCategory, criticalityFilter, searchTerm, globalSearchTerm]);

  const summaryMetrics = useMemo(() => {
    return {
      totalComponents: consolidatedRows.length,
      commonPartsCount: consolidatedRows.filter((r) => r.isCommonPart).length,
      shortagesCount: consolidatedRows.filter((r) => r.hasShortage).length,
      totalGrossReq: consolidatedRows.reduce((sum, r) => sum + r.selectedScopeGrossReq, 0),
      totalInwardPromised: consolidatedRows.reduce((sum, r) => sum + r.selectedScopeInward, 0),
      totalDeficitQty: consolidatedRows.reduce((sum, r) => sum + r.selectedScopeDeficit, 0)
    };
  }, [consolidatedRows]);

  const handleDownloadBlankTemplate = () => {
    showNotification(`Blank Excel template generated: ${downloadBlankScheduleTemplate(selectedMonth, activeWeek)}`, 'success');
  };

  const handleDownloadPrefilledTemplate = () => {
    showNotification(`Pre-filled Excel template generated: ${downloadPrefilledScheduleTemplate(selectedMonth, scopeMode, activeWeek, consolidatedRows)}`, 'success');
  };

  const handleExportConsolidatedReport = () => {
    showNotification(`Report exported: ${exportConsolidatedScheduleMatrix(selectedMonth, filteredRows, monthWeeks)}`, 'success');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    const fileExt = file.name.split('.').pop()?.toLowerCase();

    if (fileExt === 'xlsx' || fileExt === 'xls') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const workbook = XLSX.read(evt.target?.result, { type: 'binary' });
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(sheet);
          setParsedRows(parseRawScheduleRows({ rawRows: json, selectedMonth, monthWeeks, activeWeek, boms, vendorBuyers, getUploadDate }));
        } catch (err) {
          console.error(err);
          alert('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
        }
      };
      reader.readAsBinaryString(file);
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setParsedRows(parseRawScheduleRows({ rawRows: results.data, selectedMonth, monthWeeks, activeWeek, boms, vendorBuyers, getUploadDate }));
        },
        error: (error) => alert(`CSV Parse Error: ${error.message}`)
      });
    }
  };

  const handleParsePastedText = () => {
    if (!pastedText.trim()) {
      alert('Please paste CSV or tab-separated data from Excel into the text box.');
      return;
    }
    Papa.parse(pastedText.trim(), {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setParsedRows(parseRawScheduleRows({ rawRows: results.data, selectedMonth, monthWeeks, activeWeek, boms, vendorBuyers, getUploadDate }));
        setUploadFileName('Pasted Clipboard Spreadsheet Text');
      },
      error: (error) => alert(`Parsing error: ${error.message}`)
    });
  };

  const handleApplyUploadSchedules = () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      alert('No valid rows to import. Please resolve error rows first.');
      return;
    }
    const { newSchedules, newAuditLogs, nextSchedules } = buildBulkUploadSchedulesAndLogs({
      validRows,
      uploadPlannerName,
      uploadFileName,
      uploadScope,
      importMode,
      activeWeek,
      selectedMonth,
      monthWeeks,
      vendorDeliverySchedules
    });
    onUpdateVendorDeliverySchedules(nextSchedules);
    onUpdateDeliveryScheduleChangeLogs([...newAuditLogs, ...deliveryScheduleChangeLogs]);
    setIsUploadModalOpen(false);
    setParsedRows([]);
    setPastedText('');
    setUploadFileName('');
    showNotification(
      `Successfully uploaded and applied ${newSchedules.length} vendor delivery schedules (${validRows.reduce((sum, r) => sum + r.promisedQty, 0).toLocaleString()} units)!`,
      'success'
    );
  };

  const handleOpenAddSingleModal = (comp?: ConsolidatedComponentRow, existingSchedule?: VendorDeliverySchedule) => {
    if (existingSchedule) {
      if (isScheduleReadOnly(existingSchedule, stockList, openingStockDate)) {
        alert(
          `This delivery schedule is read-only because its delivery date (${existingSchedule.expectedDeliveryDate}) is prior to the MB52 upload baseline date (${getUploadDate(existingSchedule.componentCode)}). All data prior to the upload date is locked.`
        );
        return;
      }
      setSingleScheduleForm({
        id: existingSchedule.id,
        poNumber: existingSchedule.poNumber,
        componentCode: existingSchedule.componentCode,
        componentDescription: comp?.componentDescription || 'Component',
        vendorCode: existingSchedule.vendorCode,
        vendorName: existingSchedule.vendorName,
        buyerName: existingSchedule.buyerName,
        expectedDeliveryDate: existingSchedule.expectedDeliveryDate,
        weekId: existingSchedule.weekId,
        promisedQty: existingSchedule.promisedQty,
        carrierOrTracking: existingSchedule.carrierOrTracking || 'Direct Express Truck',
        deliveryStatus: existingSchedule.deliveryStatus,
        notes: existingSchedule.notes || '',
        reasonForChange: 'Rescheduled arrival date and quantity for production requirements.'
      });
    } else if (comp) {
      const minDate = getUploadDate(comp.componentCode);
      const targetWeekStartDate = scopeMode === 'WEEK' && activeWeek?.startDate ? activeWeek.startDate : `${selectedMonth}-10`;
      setSingleScheduleForm({
        poNumber: `PO-${selectedMonth.replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`,
        componentCode: comp.componentCode,
        componentDescription: comp.componentDescription,
        vendorCode: comp.vendorCode,
        vendorName: comp.vendorName,
        buyerName: comp.buyerName,
        expectedDeliveryDate: targetWeekStartDate >= minDate ? targetWeekStartDate : minDate,
        weekId: activeWeek?.id || monthWeeks[0]?.id || 'w-1',
        promisedQty: comp.hasShortage ? comp.selectedScopeDeficit : 1500,
        carrierOrTracking: 'Direct Road Express',
        deliveryStatus: 'CONFIRMED_ON_TRACK',
        notes: comp.isCommonPart ? `Common part commitment shared in ${comp.sharedInFGsCount} FGs` : 'Replenishment for weekly build target',
        reasonForChange: 'New vendor delivery commitment assigned.'
      });
    } else {
      const firstComp = consolidatedRows[0];
      const compCode = firstComp?.componentCode || '100201';
      const minDate = getUploadDate(compCode);
      const targetWeekStartDate = activeWeek?.startDate || `${selectedMonth}-10`;
      setSingleScheduleForm({
        poNumber: `PO-${selectedMonth.replace('-', '')}-${Math.floor(1000 + Math.random() * 9000)}`,
        componentCode: compCode,
        componentDescription: firstComp?.componentDescription || 'Component',
        vendorCode: firstComp?.vendorCode || 'V-1020',
        vendorName: firstComp?.vendorName || 'CastAlu Technologies',
        buyerName: firstComp?.buyerName || 'Rajesh Kumar',
        expectedDeliveryDate: targetWeekStartDate >= minDate ? targetWeekStartDate : minDate,
        weekId: activeWeek?.id || 'w-1',
        promisedQty: 2000,
        carrierOrTracking: 'Direct Road Express',
        deliveryStatus: 'CONFIRMED_ON_TRACK',
        notes: '',
        reasonForChange: 'Manual schedule entry by buyer.'
      });
    }
    setIsSingleScheduleModalOpen(true);
  };

  const handleSaveSingleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const minAllowedDate = getUploadDate(singleScheduleForm.componentCode);
    if (singleScheduleForm.expectedDeliveryDate < minAllowedDate) {
      alert(
        `Invalid Delivery Date: Expected delivery date (${singleScheduleForm.expectedDeliveryDate}) cannot be before the MB52 upload baseline date (${minAllowedDate}) for line item ${singleScheduleForm.componentCode}. Buyer can add data for future dates only.`
      );
      return;
    }
    const { nextSchedules, logEntry, isEdit, createdQty } = buildSingleScheduleSaveResult({
      singleScheduleForm,
      vendorDeliverySchedules,
      uploadPlannerName
    });
    onUpdateVendorDeliverySchedules(nextSchedules);
    onUpdateDeliveryScheduleChangeLogs([logEntry, ...deliveryScheduleChangeLogs]);
    showNotification(
      isEdit
        ? `Delivery schedule for ${singleScheduleForm.componentCode} updated successfully.`
        : `New delivery schedule created for ${singleScheduleForm.componentCode} (+${createdQty?.toLocaleString()} units).`,
      'success'
    );
    setIsSingleScheduleModalOpen(false);
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    const target = vendorDeliverySchedules.find((s) => s.id === scheduleId);
    if (!target) return;
    if (isScheduleReadOnly(target, stockList, openingStockDate)) {
      alert(
        `Cannot delete schedule: delivery date (${target.expectedDeliveryDate}) is prior to the MB52 upload baseline date (${getUploadDate(target.componentCode)}). Historical schedules are locked as read-only.`
      );
      return;
    }
    if (window.confirm(`Are you sure you want to cancel and remove PO #${target.poNumber || target.id} for component ${target.componentCode}?`)) {
      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      const logEntry: VendorDeliveryScheduleChangeLog = {
        id: `log-del-${Date.now()}`,
        scheduleId: target.id,
        poNumber: target.poNumber,
        componentCode: target.componentCode,
        vendorName: target.vendorName,
        changedBy: uploadPlannerName,
        changedAt: formattedTimestamp,
        fieldChanged: 'Delivery Commitment Deleted/Cancelled',
        oldValue: `${target.promisedQty} pcs on ${target.expectedDeliveryDate}`,
        newValue: 'REMOVED (0 pcs)',
        reasonForChange: 'Schedule commitment cancelled and deleted from system by user.'
      };
      onUpdateVendorDeliverySchedules(vendorDeliverySchedules.filter((s) => s.id !== scheduleId));
      onUpdateDeliveryScheduleChangeLogs([logEntry, ...deliveryScheduleChangeLogs]);
      showNotification(`Schedule PO #${target.poNumber} removed successfully.`, 'info');
    }
  };

  const handleAutoFillAllDeficits = () => {
    const deficitItems = consolidatedRows.filter((r) => r.hasShortage);
    if (deficitItems.length === 0) {
      alert('No component shortages found for the current scope. All requirements are already adequately covered!');
      return;
    }
    if (!window.confirm(`Generate suggested delivery commitments for all ${deficitItems.length} shortage items (${summaryMetrics.totalDeficitQty.toLocaleString()} total units)?`)) {
      return;
    }
    const { generatedSchedules, generatedLogs } = buildAutoFillSchedulesAndLogs({
      deficitItems,
      scopeMode,
      activeWeek,
      selectedMonth,
      monthWeeks,
      uploadPlannerName
    });
    onUpdateVendorDeliverySchedules([...vendorDeliverySchedules, ...generatedSchedules]);
    onUpdateDeliveryScheduleChangeLogs([...generatedLogs, ...deliveryScheduleChangeLogs]);
    showNotification(`Auto-scheduled ${generatedSchedules.length} delivery commitments covering all deficits!`, 'success');
  };

  return {
    getUploadDate, activeTab, setActiveTab, scopeMode, setScopeMode, monthWeeks,
    activeWeekId, setActiveWeekId, activeWeek, searchTerm, setSearchTerm,
    selectedBuyer, setSelectedBuyer, selectedCategory, setSelectedCategory,
    criticalityFilter, setCriticalityFilter, isUploadModalOpen, setIsUploadModalOpen,
    isSingleScheduleModalOpen, setIsSingleScheduleModalOpen, isCommonPartsModalOpen,
    setIsCommonPartsModalOpen, selectedCommonComp, setSelectedCommonComp,
    singleScheduleForm, setSingleScheduleForm, uploadScope, setUploadScope,
    importMode, setImportMode, parsedRows, setParsedRows, pastedText, setPastedText,
    uploadFileName, uploadPlannerName, setUploadPlannerName, notification,
    setNotification, isHistoryDrawerOpen, setIsHistoryDrawerOpen, historyDrawerFilter,
    setHistoryDrawerFilter, handleOpenHistoryDrawer, buyerOptions, consolidatedRows,
    filteredRows, summaryMetrics, handleDownloadBlankTemplate,
    handleDownloadPrefilledTemplate, handleExportConsolidatedReport, handleFileUpload,
    handleParsePastedText, handleApplyUploadSchedules, handleOpenAddSingleModal,
    handleSaveSingleSchedule, handleDeleteSchedule, handleAutoFillAllDeficits
  };
}
