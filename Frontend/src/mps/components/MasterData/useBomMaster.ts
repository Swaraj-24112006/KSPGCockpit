import React, { useState, useEffect, useCallback } from 'react';
import { BOMItem } from '../../types';
import bomService, {
  BOMLineDTO,
  BOMLineCreatePayload,
  BOMLineUpdatePayload,
  BOMUploadResponse
} from '../../services/bomService';
import fgHeaderService, { FGHeaderDTO } from '../../services/fgHeaderService';
import componentService, { ComponentDTO } from '../../services/componentService';
import { ApiError } from '../../services/api';
import { bomDtoToFrontend } from './bomMasterUtils';
import { BOMFormState, NewFgFormState, NewComponentFormState } from './BOMFormModal';

interface UseBomMasterOptions {
  boms: BOMItem[];
  syncBoms?: (boms: BOMItem[]) => void;
}

export function useBomMaster({ boms, syncBoms }: UseBomMasterOptions) {
  const [apiData, setApiData] = useState<BOMLineDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [fgOptions, setFgOptions] = useState<FGHeaderDTO[]>([]);
  const [componentOptions, setComponentOptions] = useState<ComponentDTO[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [selectedFGFilter, setSelectedFGFilter] = useState<string>('ALL');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBOM, setEditingBOM] = useState<BOMLineDTO | null>(null);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<BOMUploadResponse | null>(null);

  const [formData, setFormData] = useState<BOMFormState>({
    fg_code: '',
    component_code: '',
    qty: 1.0,
    uom: 'PC',
    component_role: '',
    bom_version: 'v1',
    is_active: true,
    lead_time_days_override: null
  });

  const [fgMode, setFgMode] = useState<'existing' | 'new'>('existing');
  const [newFgData, setNewFgData] = useState<NewFgFormState>({
    fg_code: '',
    fg_description: '',
    mini_factory: '',
    line: '',
    unit_price_inr: 1000
  });

  const [componentMode, setComponentMode] = useState<'existing' | 'new'>('existing');
  const [newComponentData, setNewComponentData] = useState<NewComponentFormState>({
    component_code: '',
    component_description: '',
    category: 'RM',
    safety_stock: 0
  });

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(t);
    }
  }, [error]);

  useEffect(() => {
    fgHeaderService.listAll().then(setFgOptions).catch(() => {});
    componentService.listAll().then(setComponentOptions).catch(() => {});
  }, []);

  const fetchBOMs = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = { page: String(page) };
      if (searchTerm) filters.search = searchTerm;
      if (categoryFilter !== 'ALL') filters.category = categoryFilter;
      if (selectedFGFilter !== 'ALL') filters.fg_code = selectedFGFilter;

      const res = await bomService.list(filters);
      setApiData(res.results);
      setCurrentPage(res.current_page);
      setTotalPages(res.total_pages);
      setTotalCount(res.count);

      if (syncBoms) {
        const allItems = await bomService.listAll();
        syncBoms(allItems.map(bomDtoToFrontend));
      }
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.status === undefined) {
        setError('Backend unreachable — showing cached data. Start the MPS backend on port 8000.');
      } else {
        setError(apiErr.message || 'Failed to fetch BOM data');
      }
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter, selectedFGFilter, syncBoms]);

  useEffect(() => {
    fetchBOMs(1);
  }, [searchTerm, categoryFilter, selectedFGFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayData: BOMItem[] =
    apiData.length > 0 || !error
      ? apiData.map(bomDtoToFrontend)
      : boms.filter((bom) => {
          const matchesSearch =
            bom.fgCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bom.fgDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bom.componentCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bom.componentDescription.toLowerCase().includes(searchTerm.toLowerCase());
          const matchesCategory = categoryFilter === 'ALL' || bom.category === categoryFilter;
          const matchesFG = selectedFGFilter === 'ALL' || bom.fgCode === selectedFGFilter;
          return matchesSearch && matchesCategory && matchesFG;
        });

  const uniqueFGs: { code: string; desc: string }[] =
    fgOptions.length > 0
      ? fgOptions.map((fg) => ({ code: fg.fg_code, desc: fg.fg_description }))
      : Array.from(
          new Map<string, { code: string; desc: string }>(
            boms.map((b) => [b.fgCode, { code: b.fgCode, desc: b.fgDescription }])
          ).values()
        );

  const handleOpenAddModal = (existing?: BOMLineDTO) => {
    setError(null);
    setFgMode('existing');
    setComponentMode('existing');
    setNewFgData({ fg_code: '', fg_description: '', mini_factory: '', line: '', unit_price_inr: 1000 });
    setNewComponentData({ component_code: '', component_description: '', category: 'RM', safety_stock: 0 });

    if (existing) {
      setEditingBOM(existing);
      setFormData({
        fg_code: existing.fg_code,
        component_code: existing.component_code,
        qty: existing.qty,
        uom: existing.uom,
        component_role: existing.component_role || '',
        bom_version: existing.bom_version || 'v1',
        is_active: existing.is_active,
        lead_time_days_override: existing.lead_time_days_override
      });
    } else {
      setEditingBOM(null);
      setFormData({
        fg_code: '',
        component_code: '',
        qty: 1.0,
        uom: 'PC',
        component_role: '',
        bom_version: 'v1',
        is_active: true,
        lead_time_days_override: null
      });
    }
    setIsAddModalOpen(true);
  };

  const handleSaveBOM = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.qty <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingBOM) {
        const payload: BOMLineUpdatePayload = {
          fg_code: formData.fg_code,
          component_code: formData.component_code,
          qty: formData.qty,
          uom: formData.uom,
          component_role: formData.component_role || undefined,
          bom_version: formData.bom_version,
          is_active: formData.is_active,
          lead_time_days_override: formData.lead_time_days_override
        };
        await bomService.update(editingBOM.id, payload);
        setSuccessMsg('BOM item updated successfully.');
      } else {
        let finalFgCode = formData.fg_code;
        let finalComponentCode = formData.component_code;

        if (fgMode === 'new') {
          const code = newFgData.fg_code.trim();
          const desc = newFgData.fg_description.trim();
          if (!code) { setError('Please enter a Finished Good part number.'); setSaving(false); return; }
          if (!code.startsWith('7')) { setError("SAP Rule Violation: Finished Good part number must start with '7' (e.g. 7.06496.04.0)."); setSaving(false); return; }
          if (!desc) { setError('Please enter a description for the new Finished Good.'); setSaving(false); return; }

          if (!fgOptions.find((f) => f.fg_code === code)) {
            await fgHeaderService.create({
              fg_code: code,
              fg_description: desc,
              mini_factory: newFgData.mini_factory.trim() || undefined,
              line: newFgData.line.trim() || undefined,
              unit_price_inr: newFgData.unit_price_inr || 1000,
              active_bom_version: formData.bom_version || 'v1',
              uom: formData.uom || 'PC',
              is_active: true
            });
            setFgOptions(await fgHeaderService.listAll());
          }
          finalFgCode = code;
        }

        if (componentMode === 'new') {
          const compCode = newComponentData.component_code.trim();
          const compDesc = newComponentData.component_description.trim();
          if (!compCode) { setError('Please enter a Component part number.'); setSaving(false); return; }
          if (compCode.startsWith('7')) { setError("SAP Rule Violation: Component part numbers cannot start with '7' (codes starting with '7' are reserved for Finished Goods)."); setSaving(false); return; }
          if (!compDesc) { setError('Please enter a description for the new Component.'); setSaving(false); return; }

          if (!componentOptions.find((c) => c.component_code === compCode)) {
            await componentService.create({
              component_code: compCode,
              component_description: compDesc,
              category: newComponentData.category,
              uom: formData.uom || 'PC',
              safety_stock: newComponentData.safety_stock || 0,
              is_critical: false,
              is_active: true
            });
            setComponentOptions(await componentService.listAll());
          }
          finalComponentCode = compCode;
        }

        if (!finalFgCode || !finalComponentCode) {
          setError('Please specify both an FG code and a Component code.');
          setSaving(false);
          return;
        }

        const payload: BOMLineCreatePayload = {
          fg_code: finalFgCode,
          component_code: finalComponentCode,
          qty: formData.qty,
          uom: formData.uom,
          component_role: formData.component_role || undefined,
          bom_version: formData.bom_version || 'v1',
          is_active: formData.is_active,
          lead_time_days_override: formData.lead_time_days_override
        };
        await bomService.create(payload);
        setSuccessMsg(`BOM relationship created successfully (${finalFgCode} → ${finalComponentCode}).`);
      }
      setIsAddModalOpen(false);
      fetchBOMs(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to save BOM item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBOM = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this BOM component relationship?')) return;
    setSaving(true);
    setError(null);
    try {
      await bomService.delete(id);
      setSuccessMsg('BOM item deleted successfully.');
      fetchBOMs(currentPage);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to delete BOM item.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Please choose a valid CSV file to upload.');
      return;
    }
    setUploading(true);
    setUploadResult(null);
    setError(null);
    try {
      const res = await bomService.uploadCSV(uploadFile);
      setUploadResult(res);
      setSuccessMsg(res.message);
      fetchBOMs(1);
      fgHeaderService.listAll().then(setFgOptions).catch(() => {});
      componentService.listAll().then(setComponentOptions).catch(() => {});
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to upload BOM CSV.');
    } finally {
      setUploading(false);
    }
  };

  return {
    apiData,
    loading,
    error,
    setError,
    successMsg,
    saving,
    currentPage,
    totalPages,
    totalCount,
    fgOptions,
    componentOptions,
    searchTerm,
    setSearchTerm,
    categoryFilter,
    setCategoryFilter,
    selectedFGFilter,
    setSelectedFGFilter,
    isAddModalOpen,
    setIsAddModalOpen,
    editingBOM,
    isUploadModalOpen,
    setIsUploadModalOpen,
    uploadFile,
    setUploadFile,
    uploading,
    uploadResult,
    setUploadResult,
    formData,
    setFormData,
    fgMode,
    setFgMode,
    newFgData,
    setNewFgData,
    componentMode,
    setComponentMode,
    newComponentData,
    setNewComponentData,
    fetchBOMs,
    displayData,
    uniqueFGs,
    handleOpenAddModal,
    handleSaveBOM,
    handleDeleteBOM,
    handleUploadCSV
  };
}
