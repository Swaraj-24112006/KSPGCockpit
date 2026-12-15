import React, { useState, useRef, useEffect } from 'react';
import { MB51TransactionItem, WeekDefinition, StockReportItem } from '../../types';
import { getWeekForTransaction } from '../../utils/weeklyMrpEngine';
import { isMB51TxReadOnly, getLineItemMB52UploadDate } from '../../utils/mb52LockEngine';
import { mb51Service } from '../../services/mb51Service';
import { todayISO } from '../../utils/dateContext';
import { deriveMb51Classification, parseMb51CsvFallback } from './mb51Utils';

interface UseMb51ReportOptions {
  mb51List: MB51TransactionItem[];
  onUpdateMB51: (items: MB51TransactionItem[]) => void;
  weeks: WeekDefinition[];
  selectedMonth: string;
  stockList: StockReportItem[];
  openingStockDate?: string;
}

export function useMb51Report({
  mb51List,
  onUpdateMB51,
  weeks,
  selectedMonth,
  stockList,
  openingStockDate
}: UseMb51ReportOptions) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState<'ALL' | '101_FG' | '101_RMPM' | '601_DISPATCH'>('ALL');
  const [selectedWeekFilter, setSelectedWeekFilter] = useState<string>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<Partial<MB51TransactionItem>>({
    materialDocument: '',
    postingDate: todayISO(),
    movementType: '101',
    partNumber: '',
    materialDescription: '',
    quantity: 1000,
    uom: 'PC',
    storageLocation: 'FG01',
    plant: '1001',
    vendorOrCustomer: '',
    poOrOrderNumber: ''
  });

  const [csvInput, setCsvInput] = useState('');

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const isTxReadOnly = (tx: MB51TransactionItem) => isMB51TxReadOnly(tx, stockList, openingStockDate);

  const filteredList = mb51List.filter((tx) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      tx.partNumber.toLowerCase().includes(term) ||
      tx.materialDescription.toLowerCase().includes(term) ||
      tx.materialDocument.toLowerCase().includes(term) ||
      (tx.vendorOrCustomer || '').toLowerCase().includes(term);

    let matchesWeek = true;
    if (selectedWeekFilter !== 'ALL') {
      const mappedWeek = getWeekForTransaction(tx, weeks);
      matchesWeek = tx.weekId === selectedWeekFilter || mappedWeek?.id === selectedWeekFilter;
    }

    let matchesTab = true;
    if (selectedTab === '101_FG') matchesTab = tx.classification === 'FG_PRODUCTION_RECEIPT';
    else if (selectedTab === '101_RMPM') matchesTab = tx.classification === 'RMPM_RECEIPT';
    else if (selectedTab === '601_DISPATCH') matchesTab = tx.classification === 'FG_DISPATCH';

    return matchesSearch && matchesWeek && matchesTab;
  });

  const selectableFiltered = filteredList.filter((tx) => !isTxReadOnly(tx));
  const isAllSelected =
    selectableFiltered.length > 0 && selectableFiltered.every((tx) => selectedIds.has(tx.id));
  const isSomeSelected =
    selectableFiltered.some((tx) => selectedIds.has(tx.id)) && !isAllSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = isSomeSelected;
    }
  }, [isSomeSelected]);

  const handleToggleSelectAll = () => {
    const next = new Set(selectedIds);
    if (isAllSelected) {
      selectableFiltered.forEach((tx) => next.delete(tx.id));
    } else {
      selectableFiltered.forEach((tx) => next.add(tx.id));
    }
    setSelectedIds(next);
  };

  const handleToggleSelect = (id: string) => {
    const tx = mb51List.find((t) => t.id === id);
    if (tx && isTxReadOnly(tx)) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    const toDelete = Array.from(selectedIds).filter((id: string) => {
      const tx = mb51List.find((t) => t.id === id);
      return tx && !isTxReadOnly(tx);
    });
    if (toDelete.length === 0) return;
    const count = toDelete.length;
    if (
      window.confirm(
        `Are you sure you want to delete ${count} selected MB51 transaction record${count > 1 ? 's' : ''}?`
      )
    ) {
      for (const id of toDelete) {
        if (!id.startsWith('mb51-') && !isNaN(Number(id))) {
          try {
            await mb51Service.deleteTransaction(id);
          } catch (err) {
            console.warn(`Failed to delete transaction ${id} on server:`, err);
          }
        }
      }
      onUpdateMB51(mb51List.filter((tx) => !toDelete.includes(tx.id)));
      setSelectedIds(new Set());
    }
  };

  const fgProductionQty = mb51List
    .filter((tx) => tx.classification === 'FG_PRODUCTION_RECEIPT')
    .reduce((sum, tx) => sum + tx.quantity, 0);
  const rmpmReceiptQty = mb51List
    .filter((tx) => tx.classification === 'RMPM_RECEIPT')
    .reduce((sum, tx) => sum + tx.quantity, 0);
  const fgDispatchQty = mb51List
    .filter((tx) => tx.classification === 'FG_DISPATCH')
    .reduce((sum, tx) => sum + tx.quantity, 0);

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.materialDocument || !formData.partNumber || !formData.quantity) {
      alert('Please fill material document, part number, and quantity.');
      return;
    }

    const postingDate = formData.postingDate || todayISO();
    const minAllowedDate = getLineItemMB52UploadDate(formData.partNumber.trim(), stockList, openingStockDate);
    if (postingDate < minAllowedDate) {
      alert(
        `Cannot add MB51 transaction: Posting date (${postingDate}) is before the MB52 upload baseline date (${minAllowedDate}) for line item ${formData.partNumber}. All data prior to the upload date is read-only.`
      );
      return;
    }

    const mvt = formData.movementType || '101';
    if (mvt !== '101' && mvt !== '601') {
      alert("Manual transaction creation only supports movement types '101' and '601'.");
      return;
    }

    setIsSubmitting(true);
    try {
      const createdItem = await mb51Service.createTransaction({
        materialDocument: formData.materialDocument.trim(),
        postingDate: formData.postingDate || todayISO(),
        movementType: mvt as '101' | '601',
        partNumber: formData.partNumber.trim(),
        materialDescription: formData.materialDescription?.trim() || 'Material Item',
        quantity: Number(formData.quantity) || 0,
        uom: formData.uom || 'PC',
        storageLocation: formData.storageLocation || 'SL01',
        plant: formData.plant || '1001',
        vendorOrCustomer: formData.vendorOrCustomer?.trim() || '',
        poOrOrderNumber: formData.poOrOrderNumber?.trim() || ''
      });
      onUpdateMB51([createdItem, ...mb51List]);
      setIsAddModalOpen(false);
    } catch (err: any) {
      console.warn('Backend create failed, falling back to local creation:', err);
      const classification = deriveMb51Classification(mvt, formData.partNumber || '');
      const mappedWeek = getWeekForTransaction({ ...formData, classification } as MB51TransactionItem, weeks);

      const newItem: MB51TransactionItem = {
        id: `mb51-${Date.now()}`,
        materialDocument: formData.materialDocument.trim(),
        postingDate: formData.postingDate || todayISO(),
        movementType: mvt,
        partNumber: formData.partNumber.trim(),
        materialDescription: formData.materialDescription?.trim() || 'Material Item',
        quantity: Number(formData.quantity) || 0,
        uom: formData.uom || 'PC',
        storageLocation: formData.storageLocation || 'SL01',
        plant: formData.plant || '1001',
        vendorOrCustomer: formData.vendorOrCustomer?.trim() || '',
        poOrOrderNumber: formData.poOrOrderNumber?.trim() || '',
        classification,
        weekId: mappedWeek?.id
      };

      onUpdateMB51([newItem, ...mb51List]);
      setIsAddModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCSVUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !csvInput.trim()) {
      alert('Please select a file (.csv, .xlsx, .tsv) or paste SAP MB51 export rows.');
      return;
    }

    setIsSubmitting(true);
    setUploadWarnings([]);
    try {
      const resp = await mb51Service.bulkUpload({
        file: selectedFile || undefined,
        csv_text: selectedFile ? undefined : csvInput.trim(),
        month: selectedMonth
      });

      const refreshed = await mb51Service.getTransactions({ month: selectedMonth });
      if (refreshed && Array.isArray(refreshed)) {
        onUpdateMB51(refreshed);
      }
      if (resp.warnings && resp.warnings.length > 0) {
        setUploadWarnings(resp.warnings);
      }
      alert(
        `SAP MB51 Movement Report processed successfully!\n` +
          `• Total Rows: ${resp.total_rows}\n` +
          `• Successfully Imported: ${resp.imported_rows}\n` +
          `• Errors / Skipped: ${resp.error_rows}` +
          (resp.warnings && resp.warnings.length > 0 ? `\n• Warnings: ${resp.warnings.length}` : '')
      );
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setCsvInput('');
    } catch (err: any) {
      console.warn('Backend bulk upload failed, parsing locally as fallback:', err);
      const rawText = csvInput.trim();
      if (!rawText && selectedFile) {
        alert(err?.message || 'Server upload failed. Please ensure the backend server is running.');
        setIsSubmitting(false);
        return;
      }

      const parsed = parseMb51CsvFallback(rawText, weeks);
      if (parsed.length === 0) {
        alert('No valid MB51 records found. Check columns format.');
        return;
      }

      onUpdateMB51([...parsed, ...mb51List]);
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setCsvInput('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const tx = mb51List.find((t) => t.id === id);
    if (tx && isTxReadOnly(tx)) {
      alert(
        `Cannot delete MB51 transaction: posting date (${tx.postingDate}) is before the MB52 upload baseline date for this material (${getLineItemMB52UploadDate(tx.partNumber, stockList, openingStockDate)}). All prior data is read-only.`
      );
      return;
    }
    if (window.confirm('Delete this MB51 transaction record?')) {
      try {
        if (!id.startsWith('mb51-') && !isNaN(Number(id))) {
          await mb51Service.deleteTransaction(id);
        }
      } catch (err) {
        console.warn('Backend delete failed, removing locally:', err);
      }
      onUpdateMB51(mb51List.filter((t) => t.id !== id));
      if (selectedIds.has(id)) {
        const next = new Set(selectedIds);
        next.delete(id);
        setSelectedIds(next);
      }
    }
  };

  return {
    searchTerm,
    setSearchTerm,
    selectedTab,
    setSelectedTab,
    selectedWeekFilter,
    setSelectedWeekFilter,
    isAddModalOpen,
    setIsAddModalOpen,
    isUploadModalOpen,
    setIsUploadModalOpen,
    isSubmitting,
    uploadWarnings,
    setUploadWarnings,
    selectedFile,
    setSelectedFile,
    isDragging,
    setIsDragging,
    selectedIds,
    setSelectedIds,
    selectAllCheckboxRef,
    formData,
    setFormData,
    csvInput,
    setCsvInput,
    monthWeeks,
    isTxReadOnly,
    filteredList,
    isAllSelected,
    handleToggleSelectAll,
    handleToggleSelect,
    handleDeleteSelected,
    fgProductionQty,
    rmpmReceiptQty,
    fgDispatchQty,
    handleSaveTransaction,
    handleCSVUpload,
    handleDelete
  };
}
