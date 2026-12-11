import { useState, useEffect, useRef, useCallback, useMemo, type ChangeEvent } from 'react';
import { Kaizen } from '../../../types';
import { DrillBreadcrumbItem } from './common/SfcPowerBiShared';
import { authFetch } from '../../../lib/auth';
import { ANALYTICS_INVALIDATE_EVENT } from '../../../api/analytics';
import {
  Pre2026HistoricalRow,
  STORAGE_KEY_PRE2026,
  DEFAULT_PRE2026_BASELINE,
  normalizeKaizenRecord,
} from './dashboardHelpers';
import { downloadPre2026Csv, parsePre2026CsvText } from './dashboardCsvHelpers';
import { useDashboardMetrics } from './useDashboardMetrics';

export function useDashboardState(kaizens: Kaizen[]) {
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  // Pre-2026 Static Historical Baseline State (Loaded from LocalStorage or Default Template)
  const [pre2026Data, setPre2026Data] = useState<Pre2026HistoricalRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRE2026);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to read pre-2026 baseline from storage:', e);
    }
    return DEFAULT_PRE2026_BASELINE;
  });

  // Almost Full-Screen Popup Modal States
  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);
  const [draftPre2026, setDraftPre2026] = useState<Pre2026HistoricalRow[]>(pre2026Data);
  const [templateToast, setTemplateToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Employee Full-Screen Dossier Popup Modal
  const [inspectEmployeeModal, setInspectEmployeeModal] = useState<string | null>(null);

  useEffect(() => {
    setDraftPre2026(pre2026Data);
  }, [pre2026Data]);

  // Global Cross-Filtering Slicers
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedPillar, setSelectedPillar] = useState<string>('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState<string>('ALL');

  // 4-Level Hierarchical Drill-Down State
  // Level 0: Department / Minifactory -> Level 1: Line / Area -> Level 2: Machine / Station -> Level 3: Operator / Kaizen
  const [drillLevel, setDrillLevel] = useState<number>(0);
  const [drillDept, setDrillDept] = useState<string | null>(null);
  const [drillArea, setDrillArea] = useState<string | null>(null);
  const [drillMachine, setDrillMachine] = useState<string | null>(null);
  const [drillModeActive, setDrillModeActive] = useState<boolean>(true);

  // Decomposition Tree Active Path
  const [decompDept, setDecompDept] = useState<string | null>(null);
  const [decompArea, setDecompArea] = useState<string | null>(null);

  // ============================================================================
  // REAL-TIME DATABASE STATE & EVENT LISTENERS
  // ============================================================================
  const [liveKaizens, setLiveKaizens] = useState<Kaizen[]>(kaizens);
  const [isLiveLoading, setIsLiveLoading] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchRealTimeKaizens = useCallback(async () => {
    setIsLiveLoading(true);
    setSyncError(null);
    try {
      const res = await authFetch('/api/v1/kaizens/?all=true');
      if (res.ok) {
        const data = await res.json();
        let rawList: any[] = [];
        if (Array.isArray(data)) rawList = data;
        else if (data.data && Array.isArray(data.data)) rawList = data.data;
        else if (data.results && Array.isArray(data.results)) rawList = data.results;

        if (rawList && rawList.length > 0) {
          const normalized = rawList.map(normalizeKaizenRecord);
          setLiveKaizens(normalized);
        }
        setLastSynced(new Date());
      } else {
        setSyncError(`Backend returned ${res.status}`);
      }
    } catch (err: any) {
      console.warn('Real-time database fetch error:', err);
      setSyncError(err?.message || 'Sync error');
    } finally {
      setIsLiveLoading(false);
    }
  }, []);

  // Sync when parent kaizens prop updates
  useEffect(() => {
    if (kaizens && kaizens.length > 0) {
      setLiveKaizens(kaizens);
    }
  }, [kaizens]);

  // Real-time Listeners (Mount, Invalidation event, 60s Freshness polling, Window focus)
  useEffect(() => {
    fetchRealTimeKaizens();

    const handleInvalidate = () => {
      fetchRealTimeKaizens();
    };
    window.addEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchRealTimeKaizens();
      }
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchRealTimeKaizens();
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);
      window.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(interval);
    };
  }, [fetchRealTimeKaizens]);

  // CSV Template Download Handler
  const handleDownloadPre2026Template = () => {
    downloadPre2026Csv(pre2026Data);
    setTemplateToast('Downloaded SFC_Kaizen_Pre2026_Historical_Template.csv');
    setTimeout(() => setTemplateToast(null), 4000);
  };

  const handleUploadPre2026Csv = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsedRows = parsePre2026CsvText(String(evt.target?.result || ''));
        if (!parsedRows) {
          setTemplateToast('CSV file must contain a header row and at least one pre-2026 historical year row.');
          setTimeout(() => setTemplateToast(null), 4000);
          return;
        }
        if (parsedRows.length > 0) {
          setDraftPre2026(parsedRows);
          setPre2026Data(parsedRows);
          localStorage.setItem(STORAGE_KEY_PRE2026, JSON.stringify(parsedRows));
          setTemplateToast(`Successfully imported ${parsedRows.length} pre-2026 historical baseline years from ${file.name}!`);
          setTimeout(() => setTemplateToast(null), 4500);
        }
      } catch (err) {
        console.error('Error parsing uploaded CSV:', err);
        setTemplateToast('Could not parse CSV file. Please use the downloadable CSV template.');
        setTimeout(() => setTemplateToast(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveDraftBaseline = () => {
    setPre2026Data(draftPre2026);
    localStorage.setItem(STORAGE_KEY_PRE2026, JSON.stringify(draftPre2026));
    setTemplateToast('Pre-2026 Historical Baseline saved & applied to all dashboard charts!');
    setTimeout(() => setTemplateToast(null), 3500);
  };

  const handleResetDefaultBaseline = () => {
    setDraftPre2026(DEFAULT_PRE2026_BASELINE);
    setPre2026Data(DEFAULT_PRE2026_BASELINE);
    localStorage.removeItem(STORAGE_KEY_PRE2026);
    setTemplateToast('Restored default 2021–2025 historical baseline template.');
    setTimeout(() => setTemplateToast(null), 3500);
  };


  const metrics = useDashboardMetrics({
    liveKaizens, pre2026Data, selectedYear, selectedMonth, selectedDept,
    selectedStatus, selectedPillar, selectedEmployee,
    drillDept, drillArea, drillMachine, drillLevel, decompDept, decompArea,
  });

  const handleDrillBarClick = (entry: any) => {
    if (!entry || !entry.name) return;
    const clicked = entry.name;

    if (!drillModeActive) {
      if (drillLevel === 0) setSelectedDept(prev => (prev === clicked ? 'ALL' : clicked));
      return;
    }

    if (drillLevel === 0) {
      setDrillDept(clicked);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setDrillArea(clicked);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setDrillMachine(clicked);
      setDrillLevel(3);
    } else if (drillLevel === 3) {
      setSelectedEmployee(prev => (prev === clicked ? 'ALL' : clicked));
    }
  };

  const handleDrillUp = () => {
    if (drillLevel === 3) {
      setDrillMachine(null);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setDrillArea(null);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setDrillDept(null);
      setDrillLevel(0);
    }
  };

  const handleDrillToLevel = (lvl: number) => {
    if (lvl <= 0) {
      setDrillDept(null);
      setDrillArea(null);
      setDrillMachine(null);
      setDrillLevel(0);
    } else if (lvl === 1) {
      setDrillArea(null);
      setDrillMachine(null);
      setDrillLevel(1);
    } else if (lvl === 2) {
      setDrillMachine(null);
      setDrillLevel(2);
    }
  };

  const drillBreadcrumbs: DrillBreadcrumbItem[] = [
    { label: 'All Minifactories', value: drillDept || undefined, level: 0 },
    ...(drillLevel >= 1 ? [{ label: 'Line / Area', value: drillArea || undefined, level: 1 }] : []),
    ...(drillLevel >= 2 ? [{ label: 'Machine / Station', value: drillMachine || undefined, level: 2 }] : []),
    ...(drillLevel >= 3 ? [{ label: 'Employee / Contributor', level: 3 }] : [])
  ];

  const hasActiveFilters =
    selectedYear !== 'ALL' ||
    selectedMonth !== 'ALL' ||
    selectedDept !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selectedPillar !== 'ALL' ||
    selectedEmployee !== 'ALL' ||
    drillLevel > 0;

  const handleResetAll = () => {
    setSelectedYear('ALL');
    setSelectedMonth('ALL');
    setSelectedDept('ALL');
    setSelectedStatus('ALL');
    setSelectedPillar('ALL');
    setSelectedEmployee('ALL');
    setDrillDept(null);
    setDrillArea(null);
    setDrillMachine(null);
    setDrillLevel(0);
    setDecompDept(null);
    setDecompArea(null);
  };


  const inspectedEmployeeObj = useMemo(() => {
    if (!inspectEmployeeModal) return null;
    return metrics.employeeLeaderboard.find((e) => e.name === inspectEmployeeModal) || null;
  }, [inspectEmployeeModal, metrics.employeeLeaderboard]);

  return {
    darkTheme, setDarkTheme,
    pre2026Data, setPre2026Data,
    showTemplateModal, setShowTemplateModal,
    draftPre2026, setDraftPre2026,
    templateToast, fileInputRef,
    inspectEmployeeModal, setInspectEmployeeModal,
    selectedYear, setSelectedYear,
    selectedMonth, setSelectedMonth,
    selectedDept, setSelectedDept,
    selectedStatus, setSelectedStatus,
    selectedPillar, setSelectedPillar,
    selectedEmployee, setSelectedEmployee,
    drillLevel, setDrillLevel,
    drillDept, drillArea, drillMachine,
    drillModeActive, setDrillModeActive,
    decompDept, setDecompDept,
    decompArea, setDecompArea,
    isLiveLoading, lastSynced, syncError,
    fetchRealTimeKaizens,
    handleDownloadPre2026Template,
    handleUploadPre2026Csv,
    handleSaveDraftBaseline,
    handleResetDefaultBaseline,
    handleDrillBarClick,
    handleDrillUp,
    handleDrillToLevel,
    drillBreadcrumbs,
    hasActiveFilters,
    handleResetAll,
    inspectedEmployeeObj,
    ...metrics,
  };
}
