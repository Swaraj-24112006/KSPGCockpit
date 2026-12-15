import React, { useState, useEffect, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { LineCapacityConfigState, LineCapacityMasterItem } from '../../types';
import lineCapacityService, {
  LineCapacityMasterDTO,
  LineCapacityUploadResponse,
  dtoToLineCapacityConfig,
  dtoToLineCapacityMaster
} from '../../services/lineCapacityService';
import fgHeaderService, { FGHeaderDTO } from '../../services/fgHeaderService';
import { ApiError } from '../../services/api';
import { extractUniqueMiniFactories, matchesMiniFactoryFilter } from '../../utils/lineCapacityEngine';

function downloadBlobFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function useLineCapacityMaster(params: {
  onUpdateCapacityMasters?: (items: LineCapacityMasterItem[]) => void;
  capacityConfig?: LineCapacityConfigState;
  onUpdateCapacityConfig?: (cfg: LineCapacityConfigState) => void;
  onRefreshCapacity?: () => Promise<void> | void;
  canManage: boolean;
}) {
  const {
    onUpdateCapacityMasters,
    capacityConfig,
    onUpdateCapacityConfig,
    onRefreshCapacity,
    canManage
  } = params;

  const [apiData, setApiData] = useState<LineCapacityMasterDTO[]>([]);
  const [allRecords, setAllRecords] = useState<LineCapacityMasterDTO[]>([]);
  const [fgOptions, setFgOptions] = useState<FGHeaderDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [miniFactoryFilter, setMiniFactoryFilter] = useState<string>('ALL');
  const [lineFilter, setLineFilter] = useState<string>('ALL');

  const [inlineEditFg, setInlineEditFg] = useState<string | null>(null);
  const [inlineOutput, setInlineOutput] = useState<string>('');
  const [inlineEfficiency, setInlineEfficiency] = useState<string>('');

  const [lineEfficiencyInputs, setLineEfficiencyInputs] = useState<Record<string, string>>({});
  const [applyingLine, setApplyingLine] = useState<string | null>(null);

  const [defaultEffPctInput, setDefaultEffPctInput] = useState<string>(
    String(capacityConfig?.defaultEfficiencyPct ?? 80)
  );
  const [hoursPerShiftInput, setHoursPerShiftInput] = useState<string>(
    String(capacityConfig?.hoursPerShift ?? 7.5)
  );
  const [shiftsPerDayInput, setShiftsPerDayInput] = useState<string>(
    String(capacityConfig?.shiftsPerDay ?? 3)
  );
  const [savingConfig, setSavingConfig] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    fg_code: '',
    max_output_per_hr: '100',
    efficiency: ''
  });

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<LineCapacityUploadResponse | null>(null);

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

  const fetchAllAndSync = useCallback(async () => {
    try {
      const all = await lineCapacityService.listAll();
      setAllRecords(all);
      if (onUpdateCapacityMasters) {
        onUpdateCapacityMasters(all.map(dtoToLineCapacityMaster));
      }
    } catch {
      // Non-fatal background sync
    }
  }, [onUpdateCapacityMasters]);

  const fetchConfig = useCallback(async () => {
    try {
      const cfgDto = await lineCapacityService.getConfig();
      const mapped = dtoToLineCapacityConfig(cfgDto);
      setDefaultEffPctInput(String(mapped.defaultEfficiencyPct));
      setHoursPerShiftInput(String(mapped.hoursPerShift));
      setShiftsPerDayInput(String(mapped.shiftsPerDay));
      if (onUpdateCapacityConfig) {
        onUpdateCapacityConfig(mapped);
      }
    } catch {
      // Non-fatal
    }
  }, [onUpdateCapacityConfig]);

  const fetchRates = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const filters: Record<string, string> = { page: String(page) };
        if (searchTerm.trim()) filters.search = searchTerm.trim();
        if (miniFactoryFilter !== 'ALL') filters.mini_factory = miniFactoryFilter;
        if (lineFilter !== 'ALL') filters.line = lineFilter;

        const res = await lineCapacityService.list(filters);
        setApiData(res.results);
        setTotalCount(res.count);
        setCurrentPage(res.current_page || page);
        setTotalPages(res.total_pages || 1);
      } catch (err: unknown) {
        const apiErr = err as ApiError;
        setError(apiErr?.message || 'Failed to load line capacity master records.');
      } finally {
        setLoading(false);
      }
    },
    [searchTerm, miniFactoryFilter, lineFilter]
  );

  useEffect(() => {
    fetchRates(1);
  }, [fetchRates]);

  useEffect(() => {
    fetchAllAndSync();
    fetchConfig();
    fgHeaderService.listAll().then(setFgOptions).catch(() => {});
  }, [fetchAllAndSync, fetchConfig]);

  const uniqueMiniFactories = useMemo(
    () => extractUniqueMiniFactories(allRecords.map((r) => r.mini_factory)),
    [allRecords]
  );

  const uniqueLines = useMemo(() => {
    const set = new Set<string>();
    allRecords.forEach((r) => {
      if (r.line && matchesMiniFactoryFilter(r.mini_factory, miniFactoryFilter)) {
        set.add(r.line);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [allRecords, miniFactoryFilter]);

  const lineSummaries = useMemo(() => {
    const map = new Map<
      string,
      { line: string; count: number; effSum: number; fgCodes: string[]; customCount: number }
    >();
    allRecords.forEach((r) => {
      const lineKey = r.line || 'Unassigned';
      const entry = map.get(lineKey) || {
        line: lineKey,
        count: 0,
        effSum: 0,
        fgCodes: [],
        customCount: 0
      };
      entry.count += 1;
      entry.effSum += Number(r.effective_efficiency || 80);
      entry.fgCodes.push(r.fg_code);
      if (r.efficiency !== null && r.efficiency !== undefined) {
        entry.customCount += 1;
      }
      map.set(lineKey, entry);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        avgEfficiency: item.count > 0 ? Math.round((item.effSum / item.count) * 10) / 10 : 80
      }))
      .sort((a, b) => a.line.localeCompare(b.line, undefined, { numeric: true }));
  }, [allRecords]);

  const availableFgsToAdd = useMemo(() => {
    const existingSet = new Set(allRecords.map((r) => r.fg_code));
    return fgOptions.filter((fg) => !existingSet.has(fg.fg_code));
  }, [fgOptions, allRecords]);

  const startInlineEdit = (row: LineCapacityMasterDTO) => {
    if (!canManage) return;
    setInlineEditFg(row.fg_code);
    setInlineOutput(String(row.max_output_per_hr));
    setInlineEfficiency(
      row.efficiency !== null && row.efficiency !== undefined ? String(row.efficiency) : ''
    );
  };

  const cancelInlineEdit = () => {
    setInlineEditFg(null);
    setInlineOutput('');
    setInlineEfficiency('');
  };

  const saveInlineEdit = async (fgCode: string) => {
    if (!canManage) return;
    const parsedOut = Number(inlineOutput);
    if (!Number.isFinite(parsedOut) || parsedOut <= 0) {
      setError('Output/Hr must be a number greater than 0.');
      return;
    }

    let parsedEff: number | null = null;
    if (inlineEfficiency.trim() !== '') {
      const effNum = Number(inlineEfficiency);
      if (!Number.isFinite(effNum) || effNum <= 0 || effNum > 100) {
        setError('Line Efficiency (%) must be between 0 (exclusive) and 100, or blank for default.');
        return;
      }
      parsedEff = effNum;
    }

    setSaving(true);
    setError(null);
    try {
      await lineCapacityService.update(fgCode, {
        max_output_per_hr: parsedOut,
        efficiency: parsedEff,
        reason: `Inline edit for ${fgCode} from Line Capacity Master`
      });
      setSuccessMsg(`Updated capacity rate for ${fgCode}.`);
      cancelInlineEdit();
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
      await onRefreshCapacity?.();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to update ${fgCode}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyLineEfficiency = async (line: string, fgCodes: string[], resetToDefault = false) => {
    if (!canManage || fgCodes.length === 0) return;

    let targetEff: number | null = null;
    if (!resetToDefault) {
      const rawVal = (lineEfficiencyInputs[line] || '').trim();
      const numVal = Number(rawVal);
      if (!rawVal || !Number.isFinite(numVal) || numVal <= 0 || numVal > 100) {
        setError(`Enter a valid efficiency % (1–100) for ${line}.`);
        return;
      }
      targetEff = numVal;
    }

    setApplyingLine(line);
    setError(null);
    try {
      await Promise.all(
        fgCodes.map((fgCode) =>
          lineCapacityService.update(fgCode, {
            efficiency: targetEff,
            reason: resetToDefault
              ? `Reset efficiency to plant default for ${line}`
              : `Applied ${targetEff}% per-line efficiency for ${line}`
          })
        )
      );
      setSuccessMsg(
        resetToDefault
          ? `Reset ${fgCodes.length} FG(s) on ${line} to plant default efficiency.`
          : `Applied ${targetEff}% efficiency across ${fgCodes.length} FG(s) on ${line}.`
      );
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
      await onRefreshCapacity?.();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to update efficiency for ${line}.`);
    } finally {
      setApplyingLine(null);
    }
  };

  const handleSaveGlobalConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    const effPct = Number(defaultEffPctInput);
    const hrs = Number(hoursPerShiftInput);
    const shifts = Number(shiftsPerDayInput);

    if (!Number.isFinite(effPct) || effPct <= 0 || effPct > 100) {
      setError('Default Efficiency % must be between 1 and 100.');
      return;
    }
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 24) {
      setError('Hours per shift must be between 0.5 and 24.');
      return;
    }
    if (!Number.isInteger(shifts) || shifts < 1 || shifts > 4) {
      setError('Shifts per day must be an integer between 1 and 4.');
      return;
    }

    setSavingConfig(true);
    setError(null);
    try {
      const updated = await lineCapacityService.updateConfig({
        default_efficiency: Math.round((effPct / 100) * 10000) / 10000,
        hours_per_shift: hrs,
        shifts_per_day: shifts,
        reason: 'Updated global shift & default efficiency configuration from Master screen'
      });
      if (onUpdateCapacityConfig) {
        onUpdateCapacityConfig(dtoToLineCapacityConfig(updated));
      }
      setSuccessMsg('Updated global efficiency & shift configuration.');
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to update configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    if (!addForm.fg_code.trim()) {
      setError('Please select a Finished Good.');
      return;
    }
    const maxOut = Number(addForm.max_output_per_hr);
    if (!Number.isFinite(maxOut) || maxOut <= 0) {
      setError('Output/Hr must be greater than 0.');
      return;
    }

    let effVal: number | null = null;
    if (addForm.efficiency.trim() !== '') {
      const parsedEff = Number(addForm.efficiency);
      if (!Number.isFinite(parsedEff) || parsedEff <= 0 || parsedEff > 100) {
        setError('Efficiency (%) must be between 1 and 100, or left blank for default.');
        return;
      }
      effVal = parsedEff;
    }

    setSaving(true);
    setError(null);
    try {
      await lineCapacityService.create({
        fg_code: addForm.fg_code.trim(),
        max_output_per_hr: maxOut,
        efficiency: effVal
      });
      setSuccessMsg(`Added capacity rate for ${addForm.fg_code}.`);
      setIsAddModalOpen(false);
      setAddForm({ fg_code: '', max_output_per_hr: '100', efficiency: '' });
      await Promise.all([fetchRates(1), fetchAllAndSync()]);
      await onRefreshCapacity?.();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to add capacity record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: LineCapacityMasterDTO) => {
    if (!canManage) return;
    if (!window.confirm(`Delete capacity rate for ${row.fg_code} (${row.fg_description})?`)) {
      return;
    }
    setError(null);
    try {
      await lineCapacityService.delete(row.fg_code);
      setSuccessMsg(`Deleted capacity record for ${row.fg_code}.`);
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
      await onRefreshCapacity?.();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to delete ${row.fg_code}.`);
    }
  };

  const handleUploadCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !uploadFile) return;

    setUploading(true);
    setError(null);
    try {
      let fileToUpload = uploadFile;
      if (uploadFile.name.toLowerCase().endsWith('.xls')) {
        const buffer = await uploadFile.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const csvText = XLSX.utils.sheet_to_csv(firstSheet);
        fileToUpload = new File(
          [csvText],
          uploadFile.name.replace(/\.xls$/i, '.csv'),
          { type: 'text/csv' }
        );
      }

      const res = await lineCapacityService.uploadCSV(fileToUpload);
      setUploadResult(res);
      setSuccessMsg(`Imported ${res.imported_rows} line capacity record(s).`);
      await Promise.all([
        fetchRates(1),
        fetchAllAndSync(),
        fgHeaderService.listAll().then(setFgOptions).catch(() => {})
      ]);
      await onRefreshCapacity?.();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to upload line capacity file.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setError(null);
    try {
      const blob = await lineCapacityService.downloadTemplate();
      downloadBlobFile(blob, 'line_capacity_master_template.csv');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to download CSV template.');
    }
  };

  const handleExportCSV = async () => {
    setError(null);
    try {
      const filters: Record<string, string> = {};
      if (searchTerm.trim()) filters.search = searchTerm.trim();
      if (miniFactoryFilter !== 'ALL') filters.mini_factory = miniFactoryFilter;
      if (lineFilter !== 'ALL') filters.line = lineFilter;
      const blob = await lineCapacityService.exportCSV(filters);
      downloadBlobFile(blob, `line_capacity_master_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to export CSV.');
    }
  };

  return {
    apiData,
    fgOptions,
    availableFgsToAdd,
    uniqueMiniFactories,
    uniqueLines,
    lineSummaries,
    loading,
    saving,
    error,
    setError,
    successMsg,
    setSuccessMsg,
    currentPage,
    totalPages,
    totalCount,
    searchTerm,
    setSearchTerm,
    miniFactoryFilter,
    setMiniFactoryFilter,
    lineFilter,
    setLineFilter,
    inlineEditFg,
    inlineOutput,
    setInlineOutput,
    inlineEfficiency,
    setInlineEfficiency,
    lineEfficiencyInputs,
    setLineEfficiencyInputs,
    applyingLine,
    defaultEffPctInput,
    setDefaultEffPctInput,
    hoursPerShiftInput,
    setHoursPerShiftInput,
    shiftsPerDayInput,
    setShiftsPerDayInput,
    savingConfig,
    isAddModalOpen,
    setIsAddModalOpen,
    addForm,
    setAddForm,
    isUploadModalOpen,
    setIsUploadModalOpen,
    uploadFile,
    setUploadFile,
    uploading,
    uploadResult,
    setUploadResult,
    fetchRates,
    fetchAllAndSync,
    fetchConfig,
    startInlineEdit,
    cancelInlineEdit,
    saveInlineEdit,
    handleApplyLineEfficiency,
    handleSaveGlobalConfig,
    handleCreateRecord,
    handleDelete,
    handleUploadCSV,
    handleDownloadTemplate,
    handleExportCSV
  };
}
