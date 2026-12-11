import React, { useState, useRef, useEffect } from 'react';
import { StockReportItem } from '../../types';
import { stockService } from '../../services/stockService';
import { todayISO } from '../../utils/dateContext';
import { isStockRecordReadOnly } from '../../utils/mb52LockEngine';
import { deriveStockMaterialType, parseStockCsvFallback } from './stockReportUtils';

interface UseStockReportOptions {
  stockList: StockReportItem[];
  onUpdateStock: (items: StockReportItem[]) => void;
  openingStockDate: string;
  onUpdateOpeningStockDate?: (date: string) => void;
  globalSearchTerm: string;
}

export function useStockReport({
  stockList,
  onUpdateStock,
  openingStockDate,
  onUpdateOpeningStockDate,
  globalSearchTerm
}: UseStockReportOptions) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'FG' | 'RM' | 'PM'>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockReportItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadMode, setUploadMode] = useState<'replace' | 'append'>('replace');
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const [uploadStockDate, setUploadStockDate] = useState<string>(openingStockDate || todayISO());

  const [formData, setFormData] = useState<Partial<StockReportItem>>({
    partNumber: '',
    materialDescription: '',
    materialType: 'RM',
    unrestrictedStock: 1000,
    inQualityInsp: 0,
    blocked: 0,
    storageLocation: 'SL01',
    uom: 'PC',
    safetyStock: 500,
    plant: '1001',
    stockDate: openingStockDate || todayISO()
  });

  const [csvInput, setCsvInput] = useState('');

  const isItemReadOnly = (item: StockReportItem) => isStockRecordReadOnly(item, stockList, openingStockDate);

  const filteredStocks = stockList.filter((item) => {
    const term = searchTerm.trim().toLowerCase();
    const globalTerm = globalSearchTerm.trim().toLowerCase();
    const matchesInternal =
      !term ||
      item.partNumber.toLowerCase().includes(term) ||
      item.materialDescription.toLowerCase().includes(term) ||
      item.storageLocation.toLowerCase().includes(term) ||
      (item.stockDate && item.stockDate.toLowerCase().includes(term));
    const matchesGlobal =
      !globalTerm ||
      item.partNumber.toLowerCase().includes(globalTerm) ||
      item.materialDescription.toLowerCase().includes(globalTerm) ||
      item.storageLocation.toLowerCase().includes(globalTerm) ||
      (item.stockDate && item.stockDate.toLowerCase().includes(globalTerm));
    const matchesType = typeFilter === 'ALL' || item.materialType === typeFilter;
    return matchesInternal && matchesGlobal && matchesType;
  });

  const selectableFiltered = filteredStocks.filter((item) => !isItemReadOnly(item));
  const isAllSelected =
    selectableFiltered.length > 0 && selectableFiltered.every((item) => selectedIds.has(item.id));
  const isSomeSelected =
    selectableFiltered.some((item) => selectedIds.has(item.id)) && !isAllSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = isSomeSelected;
    }
  }, [isSomeSelected]);

  const handleToggleSelectAll = () => {
    const next = new Set(selectedIds);
    if (isAllSelected) {
      selectableFiltered.forEach((item) => next.delete(item.id));
    } else {
      selectableFiltered.forEach((item) => next.add(item.id));
    }
    setSelectedIds(next);
  };

  const handleToggleSelect = (id: string) => {
    const item = stockList.find((s) => s.id === id);
    if (item && isItemReadOnly(item)) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    const toDelete = Array.from(selectedIds).filter((id: string) => {
      const item = stockList.find((s) => s.id === id);
      return item && !isItemReadOnly(item);
    });
    if (toDelete.length === 0) return;
    const count = toDelete.length;
    if (
      window.confirm(
        `Are you sure you want to delete ${count} selected stock record${count > 1 ? 's' : ''}?`
      )
    ) {
      for (const id of toDelete) {
        if (!id.startsWith('stk-') && !isNaN(Number(id))) {
          try {
            await stockService.deleteStockItem(id);
          } catch (err) {
            console.warn(`Failed to delete stock item ${id} on server:`, err);
          }
        }
      }
      onUpdateStock(stockList.filter((item) => !toDelete.includes(item.id)));
      setSelectedIds(new Set());
    }
  };

  const totalFGStock = stockList
    .filter((s) => s.materialType === 'FG' && !s.isPreviousUpload)
    .reduce((sum, s) => sum + s.unrestrictedStock, 0);
  const totalRMStock = stockList
    .filter((s) => s.materialType === 'RM' && !s.isPreviousUpload)
    .reduce((sum, s) => sum + s.unrestrictedStock, 0);
  const totalPMStock = stockList
    .filter((s) => s.materialType === 'PM' && !s.isPreviousUpload)
    .reduce((sum, s) => sum + s.unrestrictedStock, 0);
  const lowStockCount = stockList.filter(
    (s) => !isItemReadOnly(s) && s.unrestrictedStock < s.safetyStock
  ).length;

  const handleOpenAddModal = (existing?: StockReportItem) => {
    if (existing && isItemReadOnly(existing)) {
      alert(`This stock record is read-only because it was uploaded before the MB52 upload baseline date (${existing.stockDate || openingStockDate}). All prior data is locked.`);
      return;
    }
    if (existing) {
      setEditingItem(existing);
      setFormData(existing);
    } else {
      setEditingItem(null);
      setFormData({
        partNumber: '',
        materialDescription: '',
        materialType: 'RM',
        unrestrictedStock: 1000,
        inQualityInsp: 0,
        blocked: 0,
        storageLocation: 'SL01-Raw Materials',
        uom: 'PC',
        safetyStock: 500,
        plant: '1001',
        stockDate: openingStockDate || todayISO()
      });
    }
    setIsAddModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partNumber || formData.unrestrictedStock === undefined) {
      alert('Please fill part number and unrestricted stock quantity.');
      return;
    }

    const type = deriveStockMaterialType(formData.partNumber, formData.materialType);
    const recordDate = formData.stockDate || openingStockDate || todayISO();

    setIsSubmitting(true);
    try {
      if (editingItem && !editingItem.id.startsWith('stk-') && !isNaN(Number(editingItem.id))) {
        await stockService.updateStockItem(editingItem.id, {
          partNumber: formData.partNumber.trim(),
          materialDescription: formData.materialDescription?.trim() || 'Material',
          unrestrictedStock: Number(formData.unrestrictedStock) || 0,
          inQualityInsp: Number(formData.inQualityInsp) || 0,
          blocked: Number(formData.blocked) || 0,
          storageLocation: formData.storageLocation || 'SL01',
          uom: formData.uom || 'PC',
          safetyStock: Number(formData.safetyStock) || 500,
          plant: formData.plant || '1001',
          stockDate: recordDate
        });
      } else {
        await stockService.createStockItem({
          partNumber: formData.partNumber.trim(),
          materialDescription: formData.materialDescription?.trim() || 'Material',
          unrestrictedStock: Number(formData.unrestrictedStock) || 0,
          inQualityInsp: Number(formData.inQualityInsp) || 0,
          blocked: Number(formData.blocked) || 0,
          storageLocation: formData.storageLocation || 'SL01',
          uom: formData.uom || 'PC',
          safetyStock: Number(formData.safetyStock) || 500,
          plant: formData.plant || '1001',
          stockDate: recordDate
        });
      }

      const refreshed = await stockService.getStockReport();
      if (refreshed && Array.isArray(refreshed)) {
        onUpdateStock(refreshed);
      }
      setIsAddModalOpen(false);
    } catch (err) {
      console.warn('Backend stock save error, falling back to local state:', err);
      if (editingItem) {
        onUpdateStock(
          stockList.map((s) =>
            s.id === editingItem.id
              ? ({ ...s, ...formData, materialType: type, stockDate: recordDate, lastUpdated: recordDate } as StockReportItem)
              : s
          )
        );
      } else {
        onUpdateStock([
          {
            id: `stk-${Date.now()}`,
            partNumber: formData.partNumber.trim(),
            materialDescription: formData.materialDescription?.trim() || 'Material',
            materialType: type,
            unrestrictedStock: Number(formData.unrestrictedStock) || 0,
            inQualityInsp: Number(formData.inQualityInsp) || 0,
            blocked: Number(formData.blocked) || 0,
            storageLocation: formData.storageLocation || 'SL01',
            uom: formData.uom || 'PC',
            safetyStock: Number(formData.safetyStock) || 500,
            plant: formData.plant || '1001',
            stockDate: recordDate,
            lastUpdated: recordDate
          },
          ...stockList
        ]);
      }
      setIsAddModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const item = stockList.find((s) => s.id === id);
    if (item && isItemReadOnly(item)) {
      alert('Cannot delete this stock record: data prior to MB52 upload baseline date is read-only.');
      return;
    }
    if (window.confirm('Delete this stock record?')) {
      try {
        if (!id.startsWith('stk-') && !isNaN(Number(id))) {
          await stockService.deleteStockItem(id);
        }
      } catch (err) {
        console.warn('Backend stock delete error, falling back to local state:', err);
      }
      onUpdateStock(stockList.filter((s) => s.id !== id));
      if (selectedIds.has(id)) {
        const next = new Set(selectedIds);
        next.delete(id);
        setSelectedIds(next);
      }
    }
  };

  const handleCSVUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !csvInput.trim()) {
      alert('Please select a file (.csv, .xlsx, .tsv) or paste SAP MB52 stock export rows.');
      return;
    }

    setIsSubmitting(true);
    setUploadWarnings([]);
    try {
      const resp = await stockService.bulkUpload({
        file: selectedFile || undefined,
        csv_text: selectedFile ? undefined : csvInput.trim(),
        mode: uploadMode,
        stockDate: uploadStockDate
      });

      const refreshed = await stockService.getStockReport();
      if (refreshed && Array.isArray(refreshed)) {
        onUpdateStock(refreshed);
      }
      if (resp.warnings && resp.warnings.length > 0) {
        setUploadWarnings(resp.warnings);
      }
      onUpdateOpeningStockDate?.(uploadStockDate);

      alert(
        `SAP MB52 Stock Report imported successfully!\n` +
          `• Total Rows: ${resp.total_rows}\n` +
          `• Successfully Processed: ${resp.imported_rows}\n` +
          `• Errors / Skipped: ${resp.error_rows}\n` +
          `• Mode: ${uploadMode === 'replace' ? 'Replace / Upsert' : 'Append'}\n` +
          `• Baseline Opening Stock Date: ${uploadStockDate}` +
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

      const parsed = parseStockCsvFallback(rawText, uploadStockDate);
      if (parsed.length === 0) {
        alert('No valid stock records found.');
        return;
      }

      onUpdateOpeningStockDate?.(uploadStockDate);
      if (uploadMode === 'replace') {
        onUpdateStock(parsed);
        setSelectedIds(new Set());
      } else {
        onUpdateStock([...parsed, ...stockList]);
      }
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setCsvInput('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    searchTerm,
    setSearchTerm,
    typeFilter,
    setTypeFilter,
    isAddModalOpen,
    setIsAddModalOpen,
    isUploadModalOpen,
    setIsUploadModalOpen,
    editingItem,
    isSubmitting,
    selectedFile,
    setSelectedFile,
    isDragging,
    setIsDragging,
    uploadMode,
    setUploadMode,
    uploadWarnings,
    setUploadWarnings,
    selectedIds,
    setSelectedIds,
    selectAllCheckboxRef,
    uploadStockDate,
    setUploadStockDate,
    formData,
    setFormData,
    csvInput,
    setCsvInput,
    isItemReadOnly,
    filteredStocks,
    isAllSelected,
    handleToggleSelectAll,
    handleToggleSelect,
    handleDeleteSelected,
    totalFGStock,
    totalRMStock,
    totalPMStock,
    lowStockCount,
    handleOpenAddModal,
    handleSave,
    handleDelete,
    handleCSVUpload
  };
}
