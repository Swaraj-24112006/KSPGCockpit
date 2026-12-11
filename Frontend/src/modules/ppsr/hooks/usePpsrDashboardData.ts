import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PpsrReport } from '../../../types';
import { authFetch } from '../../../lib/auth';
import { ANALYTICS_INVALIDATE_EVENT } from '../../../api/analytics';
import {
  DEFAULT_PPSR_PRE2026_BASELINE,
  Pre2026PpsrHistoricalRow,
  STORAGE_KEY_PPSR_PRE2026,
  normalizePpsrRecord
} from '../components/dashboard/ppsrDashboardUtils';

export function usePpsrDashboardData(reports: PpsrReport[]) {
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  const [pre2026Data, setPre2026Data] = useState<Pre2026PpsrHistoricalRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PPSR_PRE2026);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to read PPSR pre-2026 baseline from storage:', e);
    }
    return DEFAULT_PPSR_PRE2026_BASELINE;
  });

  const [liveReports, setLiveReports] = useState<PpsrReport[]>(() =>
    reports.filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived').map(normalizePpsrRecord)
  );
  const [isLiveLoading, setIsLiveLoading] = useState<boolean>(false);
  const [, setLastSynced] = useState<Date>(new Date());
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchRealTimeReports = useCallback(async () => {
    setIsLiveLoading(true);
    setSyncError(null);
    try {
      const res = await authFetch('/api/v1/ppsr/reports/?all=true');
      if (res.ok) {
        const data = await res.json();
        let rawList: any[] = [];
        if (Array.isArray(data)) {
          rawList = data;
        } else if (data.data && Array.isArray(data.data)) {
          rawList = data.data;
        } else if (data.results && Array.isArray(data.results)) {
          rawList = [...data.results];
          let nextUrl = data.next;
          while (nextUrl) {
            try {
              const nextRes = await authFetch(nextUrl);
              if (!nextRes.ok) break;
              const nextJson = await nextRes.json();
              if (nextJson?.results && Array.isArray(nextJson.results)) {
                rawList.push(...nextJson.results);
                nextUrl = nextJson.next;
              } else {
                break;
              }
            } catch {
              break;
            }
          }
        }
        const normalized = rawList
          .map(normalizePpsrRecord)
          .filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived');
        setLiveReports(normalized);
        setLastSynced(new Date());
      } else {
        setSyncError(`Backend returned ${res.status}`);
      }
    } catch (err: any) {
      console.warn('Real-time PPSR fetch error:', err);
      setSyncError(err?.message || 'Sync error');
    } finally {
      setIsLiveLoading(false);
    }
  }, []);

  useEffect(() => {
    if (reports) {
      setLiveReports(
        reports.filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived').map(normalizePpsrRecord)
      );
    }
  }, [reports]);

  useEffect(() => {
    fetchRealTimeReports();
    const handleInvalidate = () => fetchRealTimeReports();
    window.addEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchRealTimeReports();
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchRealTimeReports();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(interval);
    };
  }, [fetchRealTimeReports]);

  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);
  const [draftPre2026, setDraftPre2026] = useState<Pre2026PpsrHistoricalRow[]>(pre2026Data);
  const [templateToast, setTemplateToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inspectLeaderModal, setInspectLeaderModal] = useState<string | null>(null);

  useEffect(() => {
    setDraftPre2026(pre2026Data);
  }, [pre2026Data]);

  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedPlant, setSelectedPlant] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selected6MPillar, setSelected6MPillar] = useState<string>('ALL');
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [selectedVelocityYear, setSelectedVelocityYear] = useState<number>(() => Math.max(2026, new Date().getFullYear()));

  const [drillLevel, setDrillLevel] = useState<number>(0);
  const [drillPlant, setDrillPlant] = useState<string | null>(null);
  const [drillStation, setDrillStation] = useState<string | null>(null);
  const [drillComponent, setDrillComponent] = useState<string | null>(null);
  const [drillModeActive, setDrillModeActive] = useState<boolean>(true);

  const [decompPlant, setDecompPlant] = useState<string | null>(null);
  const [decompStation, setDecompStation] = useState<string | null>(null);

  const handleDownloadPre2026Template = () => {
    const headers = [
      'Year', 'Total_8D_PPSRs_Closed', 'Active_Problem_Solvers', 'Avg_Residual_Defect_Pct',
      'Annualized_Cost_Saved_INR', 'Pune_Chassis_Count', 'Pune_Welding_Count',
      'Pune_Assembly_Count', 'Machining_Count', 'Repeat_Cases_Eliminated', 'Top_Problem_Solver'
    ];
    const rows = pre2026Data.map(r => [
      r.year, r.totalClosed, r.activeLeaders, r.avgResidualDefectPct, r.costSavedINR,
      r.chassisCount, r.weldingCount, r.paintAssemblyCount, r.machiningCount,
      r.repeatCasesEliminated, `"${r.topProblemSolver}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'SFC_PPSR_Pre2026_Historical_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setTemplateToast('Downloaded SFC_PPSR_Pre2026_Historical_Template.csv');
    setTimeout(() => setTemplateToast(null), 4000);
  };

  const handleUploadPre2026Csv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = String(evt.target?.result || '');
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          setTemplateToast('Uploaded CSV file must contain a header row and at least one pre-2026 historical year row.');
          setTimeout(() => setTemplateToast(null), 4000);
          return;
        }
        const parsedRows: Pre2026PpsrHistoricalRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
          if (!cols[0]) continue;
          parsedRows.push({
            year: cols[0],
            totalClosed: Number(cols[1]) || 0,
            activeLeaders: Number(cols[2]) || 0,
            avgResidualDefectPct: Number(cols[3]) || 0,
            costSavedINR: Number(cols[4]) || 0,
            chassisCount: Number(cols[5]) || 0,
            weldingCount: Number(cols[6]) || 0,
            paintAssemblyCount: Number(cols[7]) || 0,
            machiningCount: Number(cols[8]) || 0,
            repeatCasesEliminated: Number(cols[9]) || 0,
            topProblemSolver: cols[10] || ''
          });
        }
        if (parsedRows.length > 0) {
          setDraftPre2026(parsedRows);
          setPre2026Data(parsedRows);
          localStorage.setItem(STORAGE_KEY_PPSR_PRE2026, JSON.stringify(parsedRows));
          setTemplateToast(`Successfully imported ${parsedRows.length} pre-2026 PPSR baseline years from ${file.name}!`);
          setTimeout(() => setTemplateToast(null), 4500);
        }
      } catch (err) {
        console.error('Error parsing uploaded PPSR CSV:', err);
        setTemplateToast('Could not parse CSV file. Please use the downloadable CSV template.');
        setTimeout(() => setTemplateToast(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveDraftBaseline = () => {
    setPre2026Data(draftPre2026);
    localStorage.setItem(STORAGE_KEY_PPSR_PRE2026, JSON.stringify(draftPre2026));
    setTemplateToast('Pre-2026 PPSR Historical Baseline saved & applied to all dashboard charts!');
    setTimeout(() => setTemplateToast(null), 3500);
  };

  const handleResetDefaultBaseline = () => {
    setDraftPre2026(DEFAULT_PPSR_PRE2026_BASELINE);
    setPre2026Data(DEFAULT_PPSR_PRE2026_BASELINE);
    localStorage.removeItem(STORAGE_KEY_PPSR_PRE2026);
    setTemplateToast('Restored default 2021â€“2025 PPSR historical baseline template.');
    setTimeout(() => setTemplateToast(null), 3500);
  };

  const hasActiveFilters =
    selectedYear !== 'ALL' ||
    selectedPlant !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selected6MPillar !== 'ALL' ||
    selectedLeader !== 'ALL' ||
    drillLevel > 0;

  const handleResetAll = () => {
    setSelectedYear('ALL'); setSelectedPlant('ALL'); setSelectedStatus('ALL');
    setSelected6MPillar('ALL'); setSelectedLeader('ALL');
    setDrillPlant(null); setDrillStation(null); setDrillComponent(null); setDrillLevel(0);
    setDecompPlant(null); setDecompStation(null);
  };

  return {
    darkTheme, setDarkTheme, pre2026Data, liveReports, isLiveLoading, syncError,
    fetchRealTimeReports, showTemplateModal, setShowTemplateModal,
    draftPre2026, setDraftPre2026, templateToast, fileInputRef,
    inspectLeaderModal, setInspectLeaderModal,
    selectedYear, setSelectedYear, selectedPlant, setSelectedPlant,
    selectedStatus, setSelectedStatus, selected6MPillar, setSelected6MPillar,
    selectedLeader, setSelectedLeader, selectedVelocityYear, setSelectedVelocityYear,
    drillLevel, setDrillLevel, drillPlant, setDrillPlant, drillStation, setDrillStation,
    drillComponent, setDrillComponent, drillModeActive, setDrillModeActive,
    decompPlant, setDecompPlant, decompStation, setDecompStation,
    handleDownloadPre2026Template, handleUploadPre2026Csv,
    handleSaveDraftBaseline, handleResetDefaultBaseline, hasActiveFilters, handleResetAll
  };
}
