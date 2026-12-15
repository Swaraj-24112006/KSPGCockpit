import React, { useMemo } from 'react';
import { PpsrReport } from '../../../types';
import { DrillBreadcrumbItem, PPSR_CHART_TOKENS } from '../components/dashboard/PpsrChartCard';
import {
  Pre2026PpsrHistoricalRow,
  SHORT_MONTH_NAMES,
  cleanLeaderName,
  getEffectiveClosingDateStr,
  getEffectiveOpeningDateStr,
  getReportSavings,
  getReportYear,
  has6MCategory,
  parseDateYearMonth,
  shortPlantName
} from '../components/dashboard/ppsrDashboardUtils';

interface UsePpsrDashboardAnalyticsParams {
  liveReports: PpsrReport[];
  pre2026Data: Pre2026PpsrHistoricalRow[];
  selectedYear: string;
  selectedPlant: string;
  selectedStatus: string;
  selected6MPillar: string;
  selectedLeader: string;
  selectedVelocityYear: number;
  drillLevel: number;
  setDrillLevel: React.Dispatch<React.SetStateAction<number>>;
  drillPlant: string | null;
  setDrillPlant: React.Dispatch<React.SetStateAction<string | null>>;
  drillStation: string | null;
  setDrillStation: React.Dispatch<React.SetStateAction<string | null>>;
  drillComponent: string | null;
  setDrillComponent: React.Dispatch<React.SetStateAction<string | null>>;
  drillModeActive: boolean;
  setSelectedPlant: React.Dispatch<React.SetStateAction<string>>;
  setSelectedLeader: React.Dispatch<React.SetStateAction<string>>;
  decompPlant: string | null;
  decompStation: string | null;
  inspectLeaderModal: string | null;
}

export function usePpsrDashboardAnalytics(p: UsePpsrDashboardAnalyticsParams) {
  const isPre2026YearSelected = useMemo(() => {
    if (p.selectedYear === 'ALL') return false;
    const y = parseInt(p.selectedYear, 10);
    return !isNaN(y) && y < 2026;
  }, [p.selectedYear]);

  const selectedStaticRow = useMemo(() => {
    if (!isPre2026YearSelected) return null;
    return p.pre2026Data.find(r => r.year === p.selectedYear) || null;
  }, [isPre2026YearSelected, p.selectedYear, p.pre2026Data]);

  const liveYearStatsMap = useMemo(() => {
    const currentCalendarYear = Math.max(2026, new Date().getFullYear());
    const yearsSet = new Set<number>([2026, currentCalendarYear]);
    p.liveReports.forEach(r => {
      const y = getReportYear(r);
      if (y >= 2026) yearsSet.add(y);
    });

    const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
    const result: Record<number, {
      year: string; rawYear: string; isLive: boolean; closedCount: number; totalLogged: number;
      activeLeaders: number; avgResidualDefectPct: number | null; auditedDefectCount: number;
      costSavedINR: number; chassisCount: number; weldingCount: number; paintAssemblyCount: number;
      machiningCount: number; otherPlantCount: number; topProblemSolver: string;
    }> = {};

    sortedYears.forEach(yr => {
      const yrReports = p.liveReports.filter(r => getReportYear(r) === yr);
      const totalLogged = yrReports.length;
      const closedCount = yrReports.filter(r => r.status === 'Closed').length;
      const costSavedINR = yrReports.reduce((s, r) => s + getReportSavings(r), 0);

      const namedLeaders = new Set(
        yrReports.map(r => cleanLeaderName(r.projectLeader || r.leadOwner)).filter(n => n !== 'Unassigned')
      );
      const auditedAfter = yrReports.filter(r => typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter));
      const avgResidualDefectPct =
        auditedAfter.length > 0
          ? Number((auditedAfter.reduce((s, r) => s + (r.pctAfter as number), 0) / auditedAfter.length).toFixed(2))
          : null;

      const leaderScores: Record<string, { name: string; closed: number; total: number; savings: number }> = {};
      yrReports.forEach(r => {
        const name = cleanLeaderName(r.projectLeader || r.leadOwner);
        if (name === 'Unassigned') return;
        if (!leaderScores[name]) leaderScores[name] = { name, closed: 0, total: 0, savings: 0 };
        leaderScores[name].total += 1;
        if (r.status === 'Closed') leaderScores[name].closed += 1;
        leaderScores[name].savings += getReportSavings(r);
      });
      const rankedLeaders = Object.values(leaderScores).sort(
        (a, b) => b.closed - a.closed || b.total - a.total || b.savings - a.savings
      );

      let chassisCount = 0, weldingCount = 0, paintAssemblyCount = 0, machiningCount = 0, otherPlantCount = 0;
      yrReports.forEach(r => {
        const sp = shortPlantName(r.plant);
        if (sp === 'Pune Chassis') chassisCount++;
        else if (sp === 'Pune Welding') weldingCount++;
        else if (sp === 'Pune Assembly') paintAssemblyCount++;
        else if (sp.toLowerCase().includes('machin')) machiningCount++;
        else otherPlantCount++;
      });

      result[yr] = {
        year: yr === currentCalendarYear ? `${yr} YTD (Live)` : `${yr} (Live)`,
        rawYear: String(yr), isLive: true, closedCount, totalLogged,
        activeLeaders: namedLeaders.size, avgResidualDefectPct, auditedDefectCount: auditedAfter.length,
        costSavedINR, chassisCount, weldingCount, paintAssemblyCount, machiningCount, otherPlantCount,
        topProblemSolver: rankedLeaders[0]?.name || (totalLogged > 0 ? 'Pending Assignment' : 'No Logs Yet')
      };
    });

    return { sortedYears, byYear: result };
  }, [p.liveReports]);

  const live2026Stats = liveYearStatsMap.byYear[2026] || {
    year: '2026 YTD (Live)', rawYear: '2026', isLive: true, closedCount: 0, totalLogged: 0,
    activeLeaders: 0, avgResidualDefectPct: null, auditedDefectCount: 0, costSavedINR: 0,
    chassisCount: 0, weldingCount: 0, paintAssemblyCount: 0, machiningCount: 0, otherPlantCount: 0,
    topProblemSolver: 'No Logs Yet'
  };

  const combinedYearlySeries = useMemo(() => {
    const staticRows = p.pre2026Data.map((row, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1].totalClosed : row.totalClosed;
      const yoyNum = idx > 0 && prev > 0 ? Math.round(((row.totalClosed - prev) / prev) * 100) : 0;
      return {
        year: row.year, rawYear: row.year, dataSource: 'Static Baseline (Pre-2026)', isLive: false,
        closedCount: row.totalClosed, totalLogged: row.totalClosed,
        avgResidualDefectPct: Number(row.avgResidualDefectPct), auditedDefectCount: row.totalClosed,
        costSavedLakh: Number((row.costSavedINR / 100000).toFixed(2)), costSavedINR: row.costSavedINR,
        yoyGrowth: `${yoyNum >= 0 ? '+' : ''}${yoyNum}%`, yoyNum, topProblemSolver: row.topProblemSolver
      };
    });

    const liveRows = liveYearStatsMap.sortedYears.map((yr, idx) => {
      const st = liveYearStatsMap.byYear[yr];
      const prevClosed = idx === 0
        ? (staticRows[staticRows.length - 1]?.closedCount || 0)
        : (liveYearStatsMap.byYear[liveYearStatsMap.sortedYears[idx - 1]]?.closedCount || 0);
      const liveYoy = prevClosed > 0 ? Math.round(((st.closedCount - prevClosed) / prevClosed) * 100) : 0;
      return {
        year: st.year, rawYear: st.rawYear, dataSource: `Live Shopfloor Data (${st.rawYear})`, isLive: true,
        closedCount: st.closedCount, totalLogged: st.totalLogged,
        avgResidualDefectPct: st.avgResidualDefectPct, auditedDefectCount: st.auditedDefectCount,
        costSavedLakh: Number((st.costSavedINR / 100000).toFixed(2)), costSavedINR: st.costSavedINR,
        yoyGrowth: `${liveYoy >= 0 ? '+' : ''}${liveYoy}%`, yoyNum: liveYoy, topProblemSolver: st.topProblemSolver
      };
    });

    return [...staticRows, ...liveRows];
  }, [p.pre2026Data, liveYearStatsMap]);

  const plantOptions = useMemo(() => {
    const set = new Set<string>();
    p.liveReports.forEach(r => set.add(shortPlantName(r.plant)));
    return ['ALL', ...Array.from(set).sort()];
  }, [p.liveReports]);

  const baseScopedReports = useMemo(() => {
    if (isPre2026YearSelected) return [];
    return p.liveReports.filter(r => {
      if (p.selectedYear !== 'ALL' && String(getReportYear(r)) !== String(p.selectedYear)) return false;
      const pName = shortPlantName(r.plant);
      if (p.selectedPlant !== 'ALL' && pName !== p.selectedPlant) return false;
      if (p.selectedStatus !== 'ALL') {
        if (p.selectedStatus === 'Closed' && r.status !== 'Closed') return false;
        if (p.selectedStatus === 'Open' && r.status !== 'Open') return false;
        if (p.selectedStatus === 'In-Progress' && r.status !== 'In-Progress') return false;
        if (p.selectedStatus === 'Active' && r.status === 'Closed') return false;
      }
      if (p.selected6MPillar !== 'ALL' && !has6MCategory(r, p.selected6MPillar)) return false;
      return true;
    });
  }, [p.liveReports, isPre2026YearSelected, p.selectedYear, p.selectedPlant, p.selectedStatus, p.selected6MPillar]);

  const filteredReports = useMemo(() => {
    return baseScopedReports.filter(r => {
      const pName = shortPlantName(r.plant);
      if (p.selectedLeader !== 'ALL' && cleanLeaderName(r.projectLeader || r.leadOwner) !== p.selectedLeader) return false;
      if (p.drillPlant && pName !== p.drillPlant) return false;
      if (p.drillStation && (r.lineStation || 'Unassigned Line') !== p.drillStation) return false;
      if (p.drillComponent && (r.productComponent || 'General Component') !== p.drillComponent) return false;
      return true;
    });
  }, [baseScopedReports, p.selectedLeader, p.drillPlant, p.drillStation, p.drillComponent]);

  const monthlyOpenCloseStats = useMemo(() => {
    const now = new Date();
    const currentCalYear = now.getFullYear();
    const currentCalMonth = now.getMonth();
    const scopedReports = p.liveReports.filter(r => {
      const pName = shortPlantName(r.plant);
      if (p.selectedPlant !== 'ALL' && pName !== p.selectedPlant) return false;
      if (p.selected6MPillar !== 'ALL' && !has6MCategory(r, p.selected6MPillar)) return false;
      if (p.selectedLeader !== 'ALL' && cleanLeaderName(r.projectLeader || r.leadOwner) !== p.selectedLeader) return false;
      if (p.drillPlant && pName !== p.drillPlant) return false;
      if (p.drillStation && (r.lineStation || 'Unassigned Line') !== p.drillStation) return false;
      if (p.drillComponent && (r.productComponent || 'General Component') !== p.drillComponent) return false;
      return true;
    });

    const yearsSet = new Set<number>([Math.max(2026, currentCalYear)]);
    scopedReports.forEach(r => {
      const openYm = parseDateYearMonth(getEffectiveOpeningDateStr(r));
      if (openYm && openYm.year >= 2026) yearsSet.add(openYm.year);
      const closeYm = parseDateYearMonth(getEffectiveClosingDateStr(r));
      if (closeYm && closeYm.year >= 2026) yearsSet.add(closeYm.year);
    });
    const availableYears = Array.from(yearsSet).sort((a, b) => a - b);
    const parsedGlobalYear = p.selectedYear !== 'ALL' && !isPre2026YearSelected ? parseInt(p.selectedYear, 10) : NaN;
    const activeYear = !isNaN(parsedGlobalYear)
      ? parsedGlobalYear
      : availableYears.includes(p.selectedVelocityYear)
        ? p.selectedVelocityYear
        : availableYears[availableYears.length - 1];

    let thisMonthOpened = 0, thisMonthClosed = 0;
    const monthlySeries = SHORT_MONTH_NAMES.map((shortName, mIdx) => {
      const isCurrentMonth = activeYear === currentCalYear && mIdx === currentCalMonth;
      return {
        monthIndex: mIdx, monthShort: shortName,
        monthAxisLabel: isCurrentMonth ? `${shortName} *` : shortName,
        monthFull: `${shortName} ${activeYear}`, isCurrentMonth,
        openedCount: 0, closedCount: 0, netFlow: 0,
      };
    });

    scopedReports.forEach(r => {
      const openYm = parseDateYearMonth(getEffectiveOpeningDateStr(r));
      if (openYm) {
        if (openYm.year === currentCalYear && openYm.month === currentCalMonth) thisMonthOpened += 1;
        if (openYm.year === activeYear) monthlySeries[openYm.month].openedCount += 1;
      }
      const closeYm = parseDateYearMonth(getEffectiveClosingDateStr(r));
      if (closeYm) {
        if (closeYm.year === currentCalYear && closeYm.month === currentCalMonth) thisMonthClosed += 1;
        if (closeYm.year === activeYear) monthlySeries[closeYm.month].closedCount += 1;
      }
    });

    let yearTotalOpened = 0, yearTotalClosed = 0;
    let currentMonthAxisLabel: string | null = null;
    monthlySeries.forEach(entry => {
      entry.netFlow = entry.openedCount - entry.closedCount;
      yearTotalOpened += entry.openedCount;
      yearTotalClosed += entry.closedCount;
      if (entry.isCurrentMonth) currentMonthAxisLabel = entry.monthAxisLabel;
    });

    return {
      availableYears, activeYear,
      thisMonthLabel: `${SHORT_MONTH_NAMES[currentCalMonth]} ${currentCalYear}`,
      thisMonthOpened, thisMonthClosed, yearTotalOpened, yearTotalClosed,
      currentMonthAxisLabel, monthlySeries,
    };
  }, [p.liveReports, p.selectedYear, isPre2026YearSelected, p.selectedVelocityYear, p.selectedPlant, p.selected6MPillar, p.selectedLeader, p.drillPlant, p.drillStation, p.drillComponent]);

  const leaderLeaderboard = useMemo(() => {
    const map: Record<string, {
      name: string; rawName: string; plant: string; cft: string; total: number; closed: number;
      active: number; savings: number; beforeSum: number; beforeCount: number; afterSum: number; afterCount: number;
      reportList: PpsrReport[];
    }> = {};
    baseScopedReports.forEach(r => {
      const name = cleanLeaderName(r.projectLeader || r.leadOwner);
      if (!map[name]) {
        map[name] = { name, rawName: r.leadOwner || name, plant: shortPlantName(r.plant), cft: r.cft || 'Unassigned CFT', total: 0, closed: 0, active: 0, savings: 0, beforeSum: 0, beforeCount: 0, afterSum: 0, afterCount: 0, reportList: [] };
      }
      if (map[name].cft === 'Unassigned CFT' && r.cft) map[name].cft = r.cft;
      map[name].total += 1;
      if (r.status === 'Closed') map[name].closed += 1; else map[name].active += 1;
      map[name].savings += getReportSavings(r);
      if (typeof r.pctBefore === 'number' && Number.isFinite(r.pctBefore)) { map[name].beforeSum += r.pctBefore; map[name].beforeCount += 1; }
      if (typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter)) { map[name].afterSum += r.pctAfter; map[name].afterCount += 1; }
      map[name].reportList.push(r);
    });
    return Object.values(map)
      .map(ldr => ({
        name: ldr.name, rawName: ldr.rawName, plant: ldr.plant, cft: ldr.cft,
        total: ldr.total, closed: ldr.closed, active: ldr.active, savings: ldr.savings,
        reportList: ldr.reportList,
        closureRate: ldr.total > 0 ? Math.round((ldr.closed / ldr.total) * 100) : 0,
        savingsLakh: Number((ldr.savings / 100000).toFixed(2)),
        beforePct: ldr.beforeCount > 0 ? Number((ldr.beforeSum / ldr.beforeCount).toFixed(2)) : null,
        afterPct: ldr.afterCount > 0 ? Number((ldr.afterSum / ldr.afterCount).toFixed(2)) : null
      }))
      .sort((a, b) => b.closed - a.closed || b.total - a.total || b.savings - a.savings)
      .map((ldr, idx) => ({ ...ldr, rank: idx + 1 }));
  }, [baseScopedReports]);

  const top3LeaderToppers = useMemo(() => leaderLeaderboard.filter(l => l.name !== 'Unassigned').slice(0, 3), [leaderLeaderboard]);
  const top3RoiReports = useMemo(() => [...filteredReports].filter(r => getReportSavings(r) > 0).sort((a, b) => getReportSavings(b) - getReportSavings(a)).slice(0, 3), [filteredReports]);

  const plantZoneToppers = useMemo(() => {
    const map: Record<string, { plant: string; total: number; closed: number; savings: number }> = {};
    if (selectedStaticRow) {
      map['Pune Chassis'] = { plant: 'Pune Chassis', total: selectedStaticRow.chassisCount, closed: selectedStaticRow.chassisCount, savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.chassisCount / Math.max(1, selectedStaticRow.totalClosed))) };
      map['Pune Welding'] = { plant: 'Pune Welding', total: selectedStaticRow.weldingCount, closed: selectedStaticRow.weldingCount, savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.weldingCount / Math.max(1, selectedStaticRow.totalClosed))) };
      map['Pune Assembly'] = { plant: 'Pune Assembly', total: selectedStaticRow.paintAssemblyCount, closed: selectedStaticRow.paintAssemblyCount, savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.paintAssemblyCount / Math.max(1, selectedStaticRow.totalClosed))) };
      map['Machining'] = { plant: 'Machining', total: selectedStaticRow.machiningCount, closed: selectedStaticRow.machiningCount, savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.machiningCount / Math.max(1, selectedStaticRow.totalClosed))) };
    } else {
      filteredReports.forEach(r => {
        const pl = shortPlantName(r.plant);
        if (!map[pl]) map[pl] = { plant: pl, total: 0, closed: 0, savings: 0 };
        map[pl].total += 1;
        if (r.status === 'Closed') map[pl].closed += 1;
        map[pl].savings += getReportSavings(r);
      });
    }
    return Object.values(map).sort((a, b) => b.total - a.total || b.savings - a.savings);
  }, [filteredReports, selectedStaticRow]);

  const totalCount = selectedStaticRow ? selectedStaticRow.totalClosed : filteredReports.length;
  const closedCount = selectedStaticRow ? selectedStaticRow.totalClosed : filteredReports.filter(r => r.status === 'Closed').length;
  const openCount = selectedStaticRow ? 0 : filteredReports.filter(r => r.status === 'Open').length;
  const inProgressCount = selectedStaticRow ? 0 : filteredReports.filter(r => r.status === 'In-Progress').length;
  const activeCount = selectedStaticRow ? 0 : totalCount - closedCount;
  const closureRatePct = totalCount > 0 ? Math.round((closedCount / totalCount) * 100) : 0;
  const costedReports = selectedStaticRow ? [] : filteredReports.filter(r => getReportSavings(r) > 0);
  const totalSavings = selectedStaticRow ? selectedStaticRow.costSavedINR : filteredReports.reduce((sum, r) => sum + getReportSavings(r), 0);
  const avgSavingsPerReport = selectedStaticRow
    ? (selectedStaticRow.totalClosed > 0 ? Math.round(totalSavings / selectedStaticRow.totalClosed) : 0)
    : (costedReports.length > 0 ? Math.round(totalSavings / costedReports.length) : 0);

  const auditedBeforeList = selectedStaticRow ? [] : filteredReports.filter(r => typeof r.pctBefore === 'number' && Number.isFinite(r.pctBefore));
  const auditedAfterList = selectedStaticRow ? [] : filteredReports.filter(r => typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter));
  const avgBeforeDefectPct: number | null = selectedStaticRow ? null : auditedBeforeList.length > 0 ? Number((auditedBeforeList.reduce((s, r) => s + (r.pctBefore as number), 0) / auditedBeforeList.length).toFixed(2)) : null;
  const avgAfterDefectPct: number | null = selectedStaticRow ? Number(selectedStaticRow.avgResidualDefectPct) : auditedAfterList.length > 0 ? Number((auditedAfterList.reduce((s, r) => s + (r.pctAfter as number), 0) / auditedAfterList.length).toFixed(2)) : null;
  const defectReductionPct = useMemo(() => {
    if (avgBeforeDefectPct !== null && avgAfterDefectPct !== null && avgBeforeDefectPct > 0) {
      return Math.max(0, Math.min(100, Math.round(((avgBeforeDefectPct - avgAfterDefectPct) / avgBeforeDefectPct) * 100)));
    }
    return 0;
  }, [avgBeforeDefectPct, avgAfterDefectPct]);

  const stdVerifiedCount = selectedStaticRow ? selectedStaticRow.totalClosed : filteredReports.filter(r => r.stdStatusMF === 'Completed').length;
  const stdLoggedCount = selectedStaticRow ? selectedStaticRow.totalClosed : filteredReports.filter(r => r.stdStatusMF === 'Completed' || (r.standardizationList && r.standardizationList.length > 0)).length;
  const readAcrossCount = selectedStaticRow ? selectedStaticRow.repeatCasesEliminated : filteredReports.filter(r => (r.readAcrossList && r.readAcrossList.length > 0) || Boolean(r.readAcrossExplanation?.trim())).length;
  const stdCompliancePct = totalCount > 0 ? Math.round((stdVerifiedCount / totalCount) * 100) : 0;

  const drillChartData = useMemo(() => {
    const groups: Record<string, { name: string; total: number; closed: number; active: number; savings: number }> = {};
    filteredReports.forEach(r => {
      const key =
        p.drillLevel === 0 ? shortPlantName(r.plant) :
        p.drillLevel === 1 ? (r.lineStation || 'Unassigned Line') :
        p.drillLevel === 2 ? (r.productComponent || 'General Component') :
        cleanLeaderName(r.projectLeader || r.leadOwner);
      if (!groups[key]) groups[key] = { name: key, total: 0, closed: 0, active: 0, savings: 0 };
      groups[key].total += 1;
      if (r.status === 'Closed') groups[key].closed += 1; else groups[key].active += 1;
      groups[key].savings += getReportSavings(r);
    });
    const sorted = Object.values(groups).sort((a, b) => b.total - a.total || b.savings - a.savings);
    const grandTotal = sorted.reduce((s, i) => s + i.total, 0);
    let cum = 0;
    return sorted.map(g => {
      cum += g.total;
      return { ...g, savingsLakh: Number((g.savings / 100000).toFixed(2)), cumulativePct: grandTotal > 0 ? Math.round((cum / grandTotal) * 100) : 0 };
    });
  }, [filteredReports, p.drillLevel]);

  const handleDrillBarClick = (entry: any) => {
    if (!entry || !entry.name) return;
    const clicked = entry.name;
    if (!p.drillModeActive) {
      if (p.drillLevel === 0) p.setSelectedPlant(prev => (prev === clicked ? 'ALL' : clicked));
      return;
    }
    if (p.drillLevel === 0) { p.setDrillPlant(clicked); p.setDrillLevel(1); }
    else if (p.drillLevel === 1) { p.setDrillStation(clicked); p.setDrillLevel(2); }
    else if (p.drillLevel === 2) { p.setDrillComponent(clicked); p.setDrillLevel(3); }
    else if (p.drillLevel === 3) { p.setSelectedLeader(prev => (prev === clicked ? 'ALL' : clicked)); }
  };

  const handleDrillUp = () => {
    if (p.drillLevel === 3) { p.setDrillComponent(null); p.setDrillLevel(2); }
    else if (p.drillLevel === 2) { p.setDrillStation(null); p.setDrillLevel(1); }
    else if (p.drillLevel === 1) { p.setDrillPlant(null); p.setDrillLevel(0); }
  };

  const handleDrillToLevel = (lvl: number) => {
    if (lvl <= 0) { p.setDrillPlant(null); p.setDrillStation(null); p.setDrillComponent(null); p.setDrillLevel(0); }
    else if (lvl === 1) { p.setDrillStation(null); p.setDrillComponent(null); p.setDrillLevel(1); }
    else if (lvl === 2) { p.setDrillComponent(null); p.setDrillLevel(2); }
  };

  const drillBreadcrumbs: DrillBreadcrumbItem[] = [
    { label: 'All Plants', value: p.drillPlant || undefined, level: 0 },
    ...(p.drillLevel >= 1 ? [{ label: 'Line / Station', value: p.drillStation || undefined, level: 1 }] : []),
    ...(p.drillLevel >= 2 ? [{ label: 'Product / Component', value: p.drillComponent || undefined, level: 2 }] : []),
    ...(p.drillLevel >= 3 ? [{ label: 'Project Leader', level: 3 }] : [])
  ];

  const plantDonutData = useMemo(() => {
    const counts: Record<string, { name: string; value: number; savings: number }> = {};
    filteredReports.forEach(r => {
      const pl = shortPlantName(r.plant);
      if (!counts[pl]) counts[pl] = { name: pl, value: 0, savings: 0 };
      counts[pl].value += 1;
      counts[pl].savings += getReportSavings(r);
    });
    const tot = filteredReports.length || 1;
    return Object.values(counts).sort((a, b) => b.value - a.value).map((item, idx) => ({
      ...item, pct: Math.round((item.value / tot) * 100), color: PPSR_CHART_TOKENS[idx % PPSR_CHART_TOKENS.length]
    }));
  }, [filteredReports]);

  const sixMDonutData = useMemo(() => {
    const pillars = [
      { key: 'Man', label: 'Manpower', color: 'var(--color-ink)' },
      { key: 'Machine', label: 'Machine / Jig', color: 'var(--color-brand)' },
      { key: 'Material', label: 'Material', color: 'var(--color-ok)' },
      { key: 'Method', label: 'Method / SOP', color: 'var(--color-brand-strong)' },
      { key: 'Milieu', label: 'Environment', color: 'var(--color-warn)' },
      { key: 'Measure', label: 'Measurement', color: 'var(--color-ink-muted)' }
    ];
    return pillars.map(pil => ({ ...pil, value: filteredReports.filter(r => has6MCategory(r, pil.key)).length }));
  }, [filteredReports]);

  const statusDonutData = useMemo(() => [
    { name: 'Closed', statusKey: 'Closed', value: closedCount, color: 'var(--color-ok)' },
    { name: 'In-Progress', statusKey: 'In-Progress', value: inProgressCount, color: 'var(--color-brand)' },
    { name: 'Open', statusKey: 'Open', value: openCount, color: 'var(--color-warn)' }
  ].filter(s => s.value > 0), [closedCount, inProgressCount, openCount]);

  const plantMatrixRows = useMemo(() => {
    const uniquePlants = Array.from(new Set(p.liveReports.map(r => shortPlantName(r.plant)))).sort();
    return uniquePlants.map(pl => {
      const items = filteredReports.filter(r => shortPlantName(r.plant) === pl);
      const closed = items.filter(r => r.status === 'Closed').length;
      const sav = items.reduce((s, r) => s + getReportSavings(r), 0);
      return {
        plant: pl, total: items.length, closed, savings: sav,
        Man: items.filter(r => has6MCategory(r, 'Man')).length,
        Machine: items.filter(r => has6MCategory(r, 'Machine')).length,
        Material: items.filter(r => has6MCategory(r, 'Material')).length,
        Method: items.filter(r => has6MCategory(r, 'Method')).length,
        Milieu: items.filter(r => has6MCategory(r, 'Milieu')).length,
        Measure: items.filter(r => has6MCategory(r, 'Measure')).length
      };
    }).filter(r => r.total > 0 || p.selectedPlant === 'ALL');
  }, [p.liveReports, filteredReports, p.selectedPlant]);

  const maxPlantSavings = Math.max(...plantMatrixRows.map(r => r.savings), 1);
  const activeDecompPlant = p.decompPlant && plantDonutData.some(pl => pl.name === p.decompPlant) ? p.decompPlant : (plantDonutData[0]?.name || '');
  const decompStations = useMemo(() => {
    if (!activeDecompPlant) return [];
    const map: Record<string, { name: string; count: number; savings: number }> = {};
    filteredReports.filter(r => shortPlantName(r.plant) === activeDecompPlant).forEach(r => {
      const st = r.lineStation || 'Unassigned Line';
      if (!map[st]) map[st] = { name: st, count: 0, savings: 0 };
      map[st].count += 1; map[st].savings += getReportSavings(r);
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [filteredReports, activeDecompPlant]);

  const activeDecompStation = p.decompStation && decompStations.some(s => s.name === p.decompStation) ? p.decompStation : (decompStations[0]?.name || '');
  const decompReports = useMemo(() => {
    if (!activeDecompPlant || !activeDecompStation) return [];
    return filteredReports.filter(r => shortPlantName(r.plant) === activeDecompPlant && (r.lineStation || 'Unassigned Line') === activeDecompStation);
  }, [filteredReports, activeDecompPlant, activeDecompStation]);

  const inspectedLeaderObj = useMemo(() => {
    if (!p.inspectLeaderModal) return null;
    return leaderLeaderboard.find(l => l.name === p.inspectLeaderModal) || null;
  }, [p.inspectLeaderModal, leaderLeaderboard]);

  return {
    isPre2026YearSelected, selectedStaticRow, live2026Stats, combinedYearlySeries,
    plantOptions, filteredReports, monthlyOpenCloseStats, leaderLeaderboard,
    top3LeaderToppers, top3RoiReports, plantZoneToppers,
    totalCount, closedCount, openCount, inProgressCount, activeCount, closureRatePct,
    costedReports, totalSavings, avgSavingsPerReport,
    avgBeforeDefectPct, avgAfterDefectPct, defectReductionPct,
    stdVerifiedCount, stdLoggedCount, readAcrossCount, stdCompliancePct,
    drillChartData, handleDrillBarClick, handleDrillUp, handleDrillToLevel, drillBreadcrumbs,
    plantDonutData, sixMDonutData, statusDonutData, plantMatrixRows, maxPlantSavings,
    activeDecompPlant, decompStations, activeDecompStation, decompReports, inspectedLeaderObj
  };
}
