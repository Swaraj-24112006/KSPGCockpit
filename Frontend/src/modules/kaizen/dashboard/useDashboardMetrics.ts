import { useMemo } from 'react';
import { Kaizen } from '../../../types';
import { SFC_PALETTE } from './common/SfcPowerBiShared';
import {
  Pre2026HistoricalRow,
  cleanEmployeeName,
  getKaizenYear,
  getKaizenMonth,
  normalizeDepartment,
} from './dashboardHelpers';

export function useDashboardMetrics(params: {
  liveKaizens: Kaizen[];
  pre2026Data: Pre2026HistoricalRow[];
  selectedYear: string;
  selectedMonth: string;
  selectedDept: string;
  selectedStatus: string;
  selectedPillar: string;
  selectedEmployee: string;
  drillDept: string | null;
  drillArea: string | null;
  drillMachine: string | null;
  drillLevel: number;
  decompDept: string | null;
  decompArea: string | null;
}) {
  const {
    liveKaizens, pre2026Data, selectedYear, selectedMonth, selectedDept,
    selectedStatus, selectedPillar, selectedEmployee,
    drillDept, drillArea, drillMachine, drillLevel, decompDept, decompArea,
  } = params;

  const isPre2026YearSelected = useMemo(() => {
    if (selectedYear === 'ALL') return false;
    const y = parseInt(selectedYear, 10);
    return !isNaN(y) && y < 2026;
  }, [selectedYear]);

  const selectedStaticRow = useMemo(() => {
    if (!isPre2026YearSelected) return null;
    return pre2026Data.find((r) => r.year === selectedYear) || null;
  }, [isPre2026YearSelected, selectedYear, pre2026Data]);

  // LIVE 2026+ DATA AGGREGATION FROM REAL DATABASE RECORDS
  // ============================================================================
  const live2026Stats = useMemo(() => {
    // Real live database records for 2026 onwards
    const live2026Kaizens = liveKaizens.filter(k => {
      const yr = getKaizenYear(k);
      return yr >= 2026;
    });

    const totalLive = live2026Kaizens.length;
    const approvedLive = live2026Kaizens.filter(k => k.status === 'Approved' || k.status === 'Good Point').length;
    const costSavedLive = live2026Kaizens
      .filter(k => k.status === 'Approved' || k.status === 'Good Point')
      .reduce((s, k) => s + (Number(k.costSave) || 0), 0);
    const uniqueEmployees = new Set(live2026Kaizens.map(k => cleanEmployeeName(k.ideaBy)).filter(Boolean)).size;

    // Real per-employee ratio: implemented kaizens per active unique employee
    const perEmp = uniqueEmployees > 0
      ? Number((approvedLive / uniqueEmployees).toFixed(2))
      : 0;

    // Real department counts from database records
    const mf1 = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'MF1' && (k.status === 'Approved' || k.status === 'Good Point')).length;
    const mf2 = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'MF2' && (k.status === 'Approved' || k.status === 'Good Point')).length;
    const mf3 = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'MF3' && (k.status === 'Approved' || k.status === 'Good Point')).length;
    const mc = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'Machining' && (k.status === 'Approved' || k.status === 'Good Point')).length;
    const maint = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'Maintenance' && (k.status === 'Approved' || k.status === 'Good Point')).length;
    const qa = live2026Kaizens.filter(k => normalizeDepartment(k.minifactory) === 'Quality' && (k.status === 'Approved' || k.status === 'Good Point')).length;

    // Real top contributor
    const contributorScores: Record<string, number> = {};
    live2026Kaizens.forEach(k => {
      const name = cleanEmployeeName(k.ideaBy);
      if (name && name !== 'Shopfloor Contributor') {
        contributorScores[name] = (contributorScores[name] || 0) + (k.status === 'Approved' || k.status === 'Good Point' ? 1 : 0.5);
      }
    });

    let topContributor = 'Pending First Log';
    let maxScore = -1;
    Object.entries(contributorScores).forEach(([name, score]) => {
      if (score > maxScore) {
        maxScore = score;
        topContributor = name;
      }
    });

    if (maxScore <= 0 && live2026Kaizens.length > 0) {
      topContributor = cleanEmployeeName(live2026Kaizens[0].ideaBy) || 'Active Team';
    }

    return {
      year: '2026 YTD (Live)',
      rawYear: '2026',
      isLive: true,
      totalImplemented: approvedLive,
      liveActualSheets: totalLive,
      liveApprovedSheets: approvedLive,
      activeEmployees: uniqueEmployees,
      perEmployee: perEmp,
      costSavedINR: costSavedLive,
      mf1Count: mf1,
      mf2Count: mf2,
      mf3Count: mf3,
      machiningCount: mc,
      maintenanceCount: maint,
      qualityCount: qa,
      topContributor
    };
  }, [liveKaizens]);

  // Combined Multi-Year Series: Hardcoded Pre-2026 Static Baseline + 2026+ Live Operational Database Data
  const combinedYearlySeries = useMemo(() => {
    // 1. Static pre-2026 historical rows (2021-2025)
    const staticRows = pre2026Data.map((row, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1].totalImplemented : row.totalImplemented;
      const yoyNum = idx > 0 && prev > 0 ? Math.round(((row.totalImplemented - prev) / prev) * 100) : 0;
      return {
        year: row.year,
        rawYear: row.year,
        dataSource: 'Static Baseline (Pre-2026)',
        isLive: false,
        implemented: row.totalImplemented,
        perEmployee: Number(row.perEmployee),
        costSavedLakh: Number((row.costSavedINR / 100000).toFixed(1)),
        costSavedINR: row.costSavedINR,
        yoyGrowth: `${yoyNum >= 0 ? '+' : ''}${yoyNum}%`,
        yoyNum,
        mf1Count: row.mf1Count,
        mf2Count: row.mf2Count,
        mf3Count: row.mf3Count,
        machiningCount: row.machiningCount,
        maintenanceCount: row.maintenanceCount,
        qualityCount: row.qualityCount,
        topContributor: row.topContributor
      };
    });

    // 2. Real-time Live row for 2026 onwards
    const lastStaticImplemented = staticRows[staticRows.length - 1]?.implemented || 312;
    const liveYoy = lastStaticImplemented > 0
      ? Math.round(((live2026Stats.totalImplemented - lastStaticImplemented) / lastStaticImplemented) * 100)
      : 0;

    const liveRow = {
      year: '2026 YTD (Live)',
      rawYear: '2026',
      dataSource: 'Live Shopfloor Data (2026+)',
      isLive: true,
      implemented: live2026Stats.totalImplemented,
      perEmployee: live2026Stats.perEmployee,
      costSavedLakh: Number((live2026Stats.costSavedINR / 100000).toFixed(1)),
      costSavedINR: live2026Stats.costSavedINR,
      yoyGrowth: `${liveYoy >= 0 ? '+' : ''}${liveYoy}%`,
      yoyNum: liveYoy,
      mf1Count: live2026Stats.mf1Count,
      mf2Count: live2026Stats.mf2Count,
      mf3Count: live2026Stats.mf3Count,
      machiningCount: live2026Stats.machiningCount,
      maintenanceCount: live2026Stats.maintenanceCount,
      qualityCount: live2026Stats.qualityCount,
      topContributor: live2026Stats.topContributor
    };

    return [...staticRows, liveRow];
  }, [pre2026Data, live2026Stats]);
  // CROSS-FILTERED KAIZEN RECORDS FROM REAL-TIME DATABASE
  // ============================================================================
  const filteredKaizens = useMemo(() => {
    return liveKaizens.filter(k => {
      // 1. Year Filter
      if (selectedYear !== 'ALL') {
        const yr = getKaizenYear(k);
        if (String(yr) !== String(selectedYear)) return false;
      }
      // 2. Month Filter
      if (selectedMonth !== 'ALL') {
        const m = getKaizenMonth(k);
        if (m.toLowerCase() !== selectedMonth.toLowerCase()) return false;
      }
      // 3. Department Filter
      if (selectedDept !== 'ALL') {
        const d = normalizeDepartment(k.minifactory);
        if (d !== selectedDept) return false;
      }
      // 4. Status Filter
      if (selectedStatus !== 'ALL') {
        const isImpl = k.status === 'Approved' || k.status === 'Good Point';
        if (selectedStatus === 'Implemented' && !isImpl) return false;
        if (selectedStatus === 'Pending' && isImpl) return false;
      }
      // 5. PQCDSM Pillar Filter
      if (selectedPillar !== 'ALL') {
        const key = selectedPillar.toLowerCase() as keyof typeof k.benefits;
        if (!k.benefits?.[key]) return false;
      }
      // 6. Employee Filter
      if (selectedEmployee !== 'ALL') {
        const empName = cleanEmployeeName(k.ideaBy);
        if (empName !== selectedEmployee) return false;
      }
      // 7. Drill-down Filters
      if (drillDept && normalizeDepartment(k.minifactory) !== drillDept) return false;
      if (drillArea && (k.area || 'Assembly Line') !== drillArea) return false;
      if (drillMachine && (k.machine || 'Station 1') !== drillMachine) return false;
      return true;
    });
  }, [
    liveKaizens,
    selectedYear,
    selectedMonth,
    selectedDept,
    selectedStatus,
    selectedPillar,
    selectedEmployee,
    drillDept,
    drillArea,
    drillMachine
  ]);

  // ============================================================================
  // TOPPERS & HALL OF FAME ANALYTICS (EMPLOYEE, MINIFACTORY & ROI KAIZEN TOPPERS)
  // ============================================================================
  const employeeLeaderboard = useMemo(() => {
    const targetList = isPre2026YearSelected ? [] : liveKaizens;
    const map: Record<string, {
      name: string;
      rawName: string;
      dept: string;
      area: string;
      total: number;
      implemented: number;
      pending: number;
      savings: number;
      kaizenList: Kaizen[];
    }> = {};

    targetList.forEach(k => {
      const name = cleanEmployeeName(k.ideaBy);
      if (!map[name]) {
        map[name] = {
          name,
          rawName: k.ideaBy,
          dept: normalizeDepartment(k.minifactory),
          area: k.area || 'Assembly Line',
          total: 0,
          implemented: 0,
          pending: 0,
          savings: 0,
          kaizenList: []
        };
      }
      map[name].total += 1;
      if (k.status === 'Approved' || k.status === 'Good Point') {
        map[name].implemented += 1;
      } else {
        map[name].pending += 1;
      }
      map[name].savings += Number(k.costSave) || 0;
      map[name].kaizenList.push(k);
    });

    return Object.values(map)
      .map(emp => ({
        ...emp,
        implRate: emp.total > 0 ? Math.round((emp.implemented / emp.total) * 100) : 0,
        savingsLakh: Number((emp.savings / 100000).toFixed(2))
      }))
      .sort((a, b) => b.total - a.total || b.savings - a.savings)
      .map((emp, idx) => ({ ...emp, rank: idx + 1 }));
  }, [liveKaizens, isPre2026YearSelected]);

  const top3EmployeeToppers = useMemo(() => employeeLeaderboard.slice(0, 3), [employeeLeaderboard]);

  const top3RoiKaizens = useMemo(() => {
    return [...liveKaizens]
      .filter(k => k.status === 'Approved' || k.status === 'Good Point' || (Number(k.costSave) || 0) > 0)
      .sort((a, b) => (Number(b.costSave) || 0) - (Number(a.costSave) || 0))
      .slice(0, 3);
  }, [liveKaizens]);

  const minifactoryToppers = useMemo(() => {
    const map: Record<string, { dept: string; total: number; implemented: number; savings: number }> = {};
    if (selectedStaticRow) {
      map['MF1'] = { dept: 'MF1', total: selectedStaticRow.mf1Count, implemented: selectedStaticRow.mf1Count, savings: Math.round(selectedStaticRow.costSavedINR * 0.35) };
      map['MF2'] = { dept: 'MF2', total: selectedStaticRow.mf2Count, implemented: selectedStaticRow.mf2Count, savings: Math.round(selectedStaticRow.costSavedINR * 0.25) };
      map['MF3'] = { dept: 'MF3', total: selectedStaticRow.mf3Count, implemented: selectedStaticRow.mf3Count, savings: Math.round(selectedStaticRow.costSavedINR * 0.18) };
      map['Machining'] = { dept: 'Machining', total: selectedStaticRow.machiningCount, implemented: selectedStaticRow.machiningCount, savings: Math.round(selectedStaticRow.costSavedINR * 0.12) };
      map['Maintenance'] = { dept: 'Maintenance', total: selectedStaticRow.maintenanceCount, implemented: selectedStaticRow.maintenanceCount, savings: Math.round(selectedStaticRow.costSavedINR * 0.05) };
      map['Quality'] = { dept: 'Quality', total: selectedStaticRow.qualityCount, implemented: selectedStaticRow.qualityCount, savings: Math.round(selectedStaticRow.costSavedINR * 0.05) };
    } else {
      liveKaizens.forEach(k => {
        const d = normalizeDepartment(k.minifactory);
        if (!map[d]) map[d] = { dept: d, total: 0, implemented: 0, savings: 0 };
        map[d].total += 1;
        if (k.status === 'Approved' || k.status === 'Good Point') map[d].implemented += 1;
        map[d].savings += Number(k.costSave) || 0;
      });
    }
    return Object.values(map).sort((a, b) => b.total - a.total || b.savings - a.savings);
  }, [liveKaizens, selectedStaticRow]);

  // ============================================================================
  // KPI METRICS (DYNAMICALLY SWITCHES BETWEEN STATIC BASELINE AND REAL-TIME DB)
  // ============================================================================
  const totalCount = selectedStaticRow ? selectedStaticRow.totalImplemented : filteredKaizens.length;
  const implementedCount = selectedStaticRow
    ? selectedStaticRow.totalImplemented
    : filteredKaizens.filter(k => k.status === 'Approved' || k.status === 'Good Point').length;
  const pendingCount = selectedStaticRow ? 0 : totalCount - implementedCount;
  const implRatePct = totalCount > 0 ? Math.round((implementedCount / totalCount) * 100) : 0;
  const totalSavings = selectedStaticRow
    ? selectedStaticRow.costSavedINR
    : filteredKaizens.filter(k => k.status === 'Approved' || k.status === 'Good Point').reduce((sum, k) => sum + (Number(k.costSave) || 0), 0);
  const avgSavingsPerSheet = implementedCount > 0 ? Math.round(totalSavings / implementedCount) : 0;

  const fiveMClosedCount = selectedStaticRow
    ? selectedStaticRow.totalImplemented
    : filteredKaizens.filter(
        k => k.impactAssessment?.overallClosureStatus === 'Fully Closed'
      ).length;
  const fiveMCompliancePct = totalCount > 0 ? Math.round((fiveMClosedCount / totalCount) * 100) : 0;

  // ============================================================================
  // HIERARCHICAL DRILL-DOWN DATA (4 LEVELS)
  // ============================================================================
  const drillChartData = useMemo(() => {
    const groups: Record<string, {
      name: string;
      total: number;
      implemented: number;
      pending: number;
      savings: number;
    }> = {};

    filteredKaizens.forEach(k => {
      const key =
        drillLevel === 0 ? (k.minifactory || 'MF1') :
        drillLevel === 1 ? (k.area || 'Assembly Line') :
        drillLevel === 2 ? (k.machine || 'Station 1') :
        cleanEmployeeName(k.ideaBy);

      if (!groups[key]) {
        groups[key] = { name: key, total: 0, implemented: 0, pending: 0, savings: 0 };
      }
      groups[key].total += 1;
      if (k.status === 'Approved' || k.status === 'Good Point') {
        groups[key].implemented += 1;
      } else {
        groups[key].pending += 1;
      }
      groups[key].savings += k.costSave || 0;
    });

    const sorted = Object.values(groups).sort((a, b) => b.total - a.total || b.savings - a.savings);
    const grandTotal = sorted.reduce((s, i) => s + i.total, 0);
    let cum = 0;

    return sorted.map(g => {
      cum += g.total;
      return {
        ...g,
        savingsLakh: Number((g.savings / 100000).toFixed(2)),
        cumulativePct: grandTotal > 0 ? Math.round((cum / grandTotal) * 100) : 0
      };
    });
  }, [filteredKaizens, drillLevel]);
  // 3-DONUT ANALYTICS (DEPT SHARE, PQCDSM SHARE, STATUS SHARE)
  // ============================================================================
  const deptDonutData = useMemo(() => {
    const counts: Record<string, { name: string; value: number; savings: number }> = {};
    filteredKaizens.forEach(k => {
      const d = k.minifactory || 'MF1';
      if (!counts[d]) counts[d] = { name: d, value: 0, savings: 0 };
      counts[d].value += 1;
      counts[d].savings += k.costSave || 0;
    });
    const tot = filteredKaizens.length || 1;
    return Object.values(counts)
      .sort((a, b) => b.value - a.value)
      .map((item, idx) => ({
        ...item,
        pct: Math.round((item.value / tot) * 100),
        color: SFC_PALETTE.categorical[idx % SFC_PALETTE.categorical.length]
      }));
  }, [filteredKaizens]);

  const pqcdsmDonutData = useMemo(() => {
    const pillars = [
      { key: 'P', label: 'Productivity', field: 'p', color: 'var(--color-brand)' },
      { key: 'Q', label: 'Quality', field: 'q', color: 'var(--color-ok)' },
      { key: 'C', label: 'Cost', field: 'c', color: 'var(--color-warn)' },
      { key: 'D', label: 'Delivery', field: 'd', color: 'var(--color-ink-muted)' },
      { key: 'S', label: 'Safety', field: 's', color: 'var(--color-warn)' },
      { key: 'M', label: 'Morale', field: 'm', color: 'var(--color-brand)' },
    ];
    return pillars.map((pil) => {
      const count = filteredKaizens.filter(
        (k) => k.benefits?.[pil.field as keyof typeof k.benefits]
      ).length;
      return {
        ...pil,
        value: count,
      };
    });
  }, [filteredKaizens]);

  const statusDonutData = useMemo(() => {
    return [
      { name: 'Implemented', value: implementedCount, color: 'var(--color-ok)' },
      { name: 'Under Review', value: pendingCount, color: 'var(--color-warn)' },
    ];
  }, [implementedCount, pendingCount]);

  // ============================================================================
  // DEPARTMENT × PQCDSM HEATMAP MATRIX WITH IN-CELL DATA BARS
  // ============================================================================
  const deptMatrixRows = useMemo(() => {
    const depts = ['MF1', 'MF2', 'MF3', 'Machining', 'Maintenance', 'Quality'];
    return depts.map(d => {
      const items = filteredKaizens.filter(k => (k.minifactory || 'MF1') === d);
      const impl = items.filter(k => k.status === 'Approved' || k.status === 'Good Point').length;
      const sav = items.reduce((s, k) => s + (k.costSave || 0), 0);
      return {
        dept: d,
        total: items.length,
        implemented: impl,
        implPct: items.length > 0 ? Math.round((impl / items.length) * 100) : 0,
        savings: sav,
        p: items.filter(k => k.benefits?.p).length,
        q: items.filter(k => k.benefits?.q).length,
        c: items.filter(k => k.benefits?.c).length,
        d: items.filter(k => k.benefits?.d).length,
        s: items.filter(k => k.benefits?.s).length,
        m: items.filter(k => k.benefits?.m).length
      };
    }).filter(r => r.total > 0 || selectedDept === 'ALL');
  }, [filteredKaizens, selectedDept]);

  const maxDeptSavings = Math.max(...deptMatrixRows.map(r => r.savings), 1);
  // Active decomposition tree nodes
  const activeDecompDept = decompDept || deptDonutData[0]?.name || 'MF1';
  const decompAreas = useMemo(() => {
    const map: Record<string, { name: string; count: number; savings: number }> = {};
    filteredKaizens
      .filter(k => (k.minifactory || 'MF1') === activeDecompDept)
      .forEach(k => {
        const a = k.area || 'Assembly Line';
        if (!map[a]) map[a] = { name: a, count: 0, savings: 0 };
        map[a].count += 1;
        map[a].savings += k.costSave || 0;
      });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [filteredKaizens, activeDecompDept]);

  const activeDecompArea = decompArea || decompAreas[0]?.name || '';
  const decompMachines = useMemo(() => {
    return filteredKaizens.filter(
      k => (k.minifactory || 'MF1') === activeDecompDept && (k.area || 'Assembly Line') === activeDecompArea
    );
  }, [filteredKaizens, activeDecompDept, activeDecompArea]);


  return {
    isPre2026YearSelected,
    selectedStaticRow,
    live2026Stats,
    combinedYearlySeries,
    filteredKaizens,
    employeeLeaderboard,
    top3EmployeeToppers,
    top3RoiKaizens,
    minifactoryToppers,
    totalCount,
    implementedCount,
    pendingCount,
    implRatePct,
    totalSavings,
    avgSavingsPerSheet,
    fiveMClosedCount,
    fiveMCompliancePct,
    drillChartData,
    deptDonutData,
    pqcdsmDonutData,
    statusDonutData,
    deptMatrixRows,
    maxDeptSavings,
    activeDecompDept,
    decompAreas,
    activeDecompArea,
    decompMachines,
  };
}
