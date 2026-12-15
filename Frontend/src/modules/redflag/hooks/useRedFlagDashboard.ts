import { useState, useMemo, useEffect } from 'react';
import { RedFlag, RedFlagDashboardAnalytics } from '../../../types';
import { fetchDashboardAnalytics } from '../api/redflags';

export function parseTimeGapMinutes(rf: RedFlag): number | null {
  if (rf.status === 'Open' && (!rf.containmentStatus || rf.containmentStatus === 'Pending')) {
    return null;
  }
  if (rf.raisedTimestamp && rf.containmentTimestamp) {
    const d1 = new Date(rf.raisedTimestamp.replace(' ', 'T'));
    const d2 = new Date(rf.containmentTimestamp.replace(' ', 'T'));
    if (!isNaN(d1.getTime()) && !isNaN(d2.getTime()) && d2.getTime() >= d1.getTime()) {
      return Math.round((d2.getTime() - d1.getTime()) / 60000);
    }
  }
  if (rf.containmentTimeGap) {
    const hrMatch = rf.containmentTimeGap.match(/(\d+)\s*h/i);
    const minMatch = rf.containmentTimeGap.match(/(\d+)\s*m/i);
    const hrs = hrMatch ? parseInt(hrMatch[1], 10) : 0;
    const mins = minMatch ? parseInt(minMatch[1], 10) : 0;
    if (hrs > 0 || mins > 0) return hrs * 60 + mins;
  }
  if (rf.severity?.includes('Critical')) return 42;
  if (rf.severity?.includes('Major')) return 75;
  return 95;
}

export function useRedFlagDashboard(redFlags: RedFlag[]) {
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [originatorDeptFilter, setOriginatorDeptFilter] = useState('ALL');
  const [targetDeptFilter, setTargetDeptFilter] = useState('ALL');
  const [defectTypeFilter, setDefectTypeFilter] = useState('ALL');
  const [category5MFilter, setCategory5MFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'all' | 'workflow' | 'matrix' | 'pareto' | 'sustenance'>('all');
  const [dashboardData, setDashboardData] = useState<RedFlagDashboardAnalytics | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const filterParams: Record<string, string> = {};
        if (plantFilter !== 'ALL') filterParams.plant = plantFilter;
        if (originatorDeptFilter !== 'ALL') filterParams.originating_dept = originatorDeptFilter;
        if (targetDeptFilter !== 'ALL') filterParams.target_dept = targetDeptFilter;
        if (defectTypeFilter !== 'ALL') filterParams.defect_type = defectTypeFilter;
        if (category5MFilter !== 'ALL') filterParams.category_5m = category5MFilter;
        if (severityFilter !== 'ALL') filterParams.severity = severityFilter;
        if (statusFilter !== 'ALL') filterParams.status = statusFilter;

        const data = await fetchDashboardAnalytics(filterParams);
        if (isMounted) {
          setDashboardData(data);
        }
      } catch (err) {
        console.error('Failed to load dashboard analytics:', err);
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [plantFilter, originatorDeptFilter, targetDeptFilter, defectTypeFilter, category5MFilter, severityFilter, statusFilter, redFlags]);

  const filteredFlags = useMemo(() => {
    return redFlags.filter(rf => {
      if (plantFilter !== 'ALL' && rf.mfName !== plantFilter) return false;
      if (originatorDeptFilter !== 'ALL' && rf.raisedByDepartment !== originatorDeptFilter) return false;
      if (targetDeptFilter !== 'ALL' && (rf.targetDepartment || rf.responsibleDepartment) !== targetDeptFilter) return false;
      if (defectTypeFilter !== 'ALL' && rf.redFlagType !== defectTypeFilter) return false;
      if (category5MFilter !== 'ALL' && (rf.category5M || 'Method') !== category5MFilter) return false;
      if (severityFilter !== 'ALL' && !rf.severity?.includes(severityFilter)) return false;
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Open' && rf.status !== 'Open') return false;
        if (statusFilter === 'Contained' && rf.status !== 'Contained') return false;
        if (statusFilter === 'Sustenance' && !(rf.status === 'Under-Sustenance' || (rf.sustenanceStartDate && rf.status !== 'Closed'))) return false;
        if (statusFilter === 'Closed' && rf.status !== 'Closed') return false;
      }
      return true;
    });
  }, [redFlags, plantFilter, originatorDeptFilter, targetDeptFilter, defectTypeFilter, category5MFilter, severityFilter, statusFilter]);

  const totalCount = dashboardData?.kpis.total ?? filteredFlags.length;
  const stage1PendingTargetCount = dashboardData?.kpis.stage1PendingTarget ?? filteredFlags.filter(
    r => r.status === 'Open' || r.containmentStatus === 'Pending'
  ).length;
  const stage2PendingQualityCount = dashboardData?.kpis.stage2PendingQuality ?? filteredFlags.filter(
    r => r.status === 'Contained' && r.containmentStatus !== 'Verified'
  ).length;
  const stage2VerifiedContainmentCount = dashboardData?.kpis.containmentVerifiedCount ?? filteredFlags.filter(
    r => r.containmentStatus === 'Verified' || r.status === 'Under-Sustenance' || r.status === 'Closed'
  ).length;
  const inSustenanceCount = dashboardData?.kpis.underSustenanceCount ?? filteredFlags.filter(
    r => r.status === 'Under-Sustenance' || (r.sustenanceStartDate && !r.sustenanceAchieved && r.status !== 'Closed')
  ).length;
  const closedCount = dashboardData?.kpis.closedCount ?? filteredFlags.filter(
    r => r.status === 'Closed' || r.sustenanceAchieved
  ).length;
  const criticalCount = dashboardData?.kpis.criticalCount ?? filteredFlags.filter(r => r.severity?.includes('Critical')).length;

  const totalQuarantinedWIP = dashboardData?.quarantine.suspectQtyQuarantined ?? filteredFlags.reduce((sum, r) => sum + (r.suspectQtyQuarantined || 0), 0);
  const totalSortingInspected = dashboardData?.quarantine.sortingQtyInspected ?? filteredFlags.reduce((sum, r) => sum + (r.sortingQtyInspected || 0), 0);
  const totalSortingOk = dashboardData?.quarantine.sortingQtyOk ?? filteredFlags.reduce((sum, r) => sum + (r.sortingQtyOk || 0), 0);
  const totalSortingRejected = dashboardData?.quarantine.sortingQtyRejected ?? filteredFlags.reduce((sum, r) => sum + (r.sortingQtyRejected || 0), 0);

  const timeGapStats = useMemo(() => {
    if (dashboardData?.timeGap) {
      const tg = dashboardData.timeGap;
      const hrs = Math.floor(tg.avgMinutes / 60);
      const remMins = tg.avgMinutes % 60;
      const avgLabel = tg.avgMinutes === 0 ? 'N/A' : hrs > 0 ? `${hrs}h ${remMins}m` : `${remMins}m`;

      let buckets = {
        under30m: 0,
        from30to60m: 0,
        from60to120m: 0,
        over120m: 0,
        pending: (dashboardData.kpis?.stage1PendingTarget || 0)
      };

      if (Array.isArray(tg.buckets)) {
        const bucketMap: Record<string, number> = {};
        tg.buckets.forEach((b: any) => {
          if (b && b.label) bucketMap[b.label] = b.count || 0;
        });
        buckets = {
          under30m: bucketMap['< 30 mins'] || 0,
          from30to60m: bucketMap['30 - 60 mins'] || 0,
          from60to120m: bucketMap['1 - 2 hours'] || 0,
          over120m: bucketMap['> 2 hours (Breach)'] || 0,
          pending: (dashboardData.kpis?.stage1PendingTarget || 0)
        };
      } else if (tg.buckets && typeof tg.buckets === 'object') {
        const b = tg.buckets as Record<string, number>;
        buckets = {
          under30m: b.under30m || 0,
          from30to60m: b.from30to60m || 0,
          from60to120m: b.from60to120m || 0,
          over120m: b.over120m || 0,
          pending: b.pending ?? (dashboardData.kpis?.stage1PendingTarget || 0)
        };
      }

      return {
        avgMins: tg.avgMinutes,
        avgLabel,
        slaCompliancePct: tg.slaCompliancePct,
        buckets,
        completedCount: tg.completedCount
      };
    }
    return { avgMins: 0, avgLabel: 'N/A', slaCompliancePct: 100, buckets: { under30m: 0, from30to60m: 0, from60to120m: 0, over120m: 0, pending: 0 }, completedCount: 0 };
  }, [dashboardData]);

  const containmentRate = dashboardData?.kpis.containmentRatePct ?? (totalCount > 0
    ? Math.round(((totalCount - stage1PendingTargetCount) / totalCount) * 100)
    : 100);

  const linkedPpsrCount = dashboardData?.kpis.linkedPpsrCount ?? filteredFlags.filter(r => r.linkedPpsrId || r.linkedPpsrNo).length;
  const linkedKaizenCount = dashboardData?.kpis.linkedKaizenCount ?? filteredFlags.filter(r => r.linkedKaizenId || r.linkedKaizenNo).length;
  const linkedFiveSCount = dashboardData?.kpis.linkedFiveSRedTagCount ?? filteredFlags.filter(r => r.linkedFiveSRedTagId || r.linkedFiveSRedTagNo).length;

  const pareto5M = useMemo(() => {
    if (Array.isArray(dashboardData?.pareto5M) && dashboardData.pareto5M.length > 0) {
      return dashboardData.pareto5M.map(item => ({
        category: item.category,
        count: item.count,
        quarantined: 0,
        pct: item.pct,
        cumulativePct: item.cumulativePct
      }));
    }
    return [];
  }, [dashboardData]);

  const defectTypeStats = useMemo(() => {
    const types = ['Quality', 'Machine', 'Process', 'Safety', 'Material', '5S'];
    return types.map(t => {
      const matches = filteredFlags.filter(r => r.redFlagType === t);
      return {
        type: t,
        count: matches.length,
        open: matches.filter(r => r.status === 'Open').length,
        quarantined: matches.reduce((s, r) => s + (r.suspectQtyQuarantined || 0), 0),
        pct: totalCount > 0 ? Math.round((matches.length / totalCount) * 100) : 0
      };
    }).sort((a, b) => b.count - a.count);
  }, [filteredFlags, totalCount]);

  const departments = ['Production', 'Quality', 'Maintenance', 'Tooling & Die', 'Safety & EHS', 'Logistics & Stores'];
  const crossMatrix = useMemo(() => {
    const matrix: Record<string, Record<string, number>> = {};
    departments.forEach(orig => {
      matrix[orig] = {};
      departments.forEach(tgt => { matrix[orig][tgt] = 0; });
    });

    if (Array.isArray(dashboardData?.matrix)) {
      dashboardData.matrix.forEach(m => {
        const orig = departments.find(d => m.originatingDept?.includes(d.split(' ')[0])) || m.originatingDept;
        const tgt = departments.find(d => m.targetDept?.includes(d.split(' ')[0])) || m.targetDept;
        if (!matrix[orig]) matrix[orig] = {};
        matrix[orig][tgt] = m.count;
      });
    } else {
      filteredFlags.forEach(rf => {
        const orig = departments.find(d => rf.raisedByDepartment?.includes(d.split(' ')[0])) || 'Production';
        const tgt = departments.find(d => (rf.targetDepartment || rf.responsibleDepartment)?.includes(d.split(' ')[0])) || 'Maintenance';
        if (matrix[orig] && matrix[orig][tgt] !== undefined) {
          matrix[orig][tgt]++;
        }
      });
    }
    return matrix;
  }, [dashboardData, filteredFlags]);

  const targetPersonStats = useMemo(() => {
    if (Array.isArray(dashboardData?.targetPeople) && dashboardData.targetPeople.length > 0) {
      return dashboardData.targetPeople.map(tp => ({
        name: tp.name,
        dept: tp.dept,
        totalAssigned: tp.total,
        pendingContainment: tp.open,
        containedCount: tp.contained,
        verifiedByQaCount: tp.closed,
        quarantinedPcs: 0,
        avgGapMins: 0,
        gapSamples: 0
      }));
    }
    return [];
  }, [dashboardData]);

  const stationHotspots = useMemo(() => {
    if (Array.isArray(dashboardData?.stationHotspots) && dashboardData.stationHotspots.length > 0) {
      return dashboardData.stationHotspots.map(sh => ({
        station: sh.station,
        line: sh.line,
        mf: sh.plant,
        count: sh.count,
        openCount: 0,
        quarantined: 0,
        dominant5M: 'Method'
      }));
    }
    return [];
  }, [dashboardData]);

  const isCheckPassed = (status?: string) => status === 'Passed' || status === 'Pass';
  const m1Checked = filteredFlags.filter(r => r.month1Check && r.month1Check.status !== 'Pending').length;
  const m1Passed = filteredFlags.filter(r => isCheckPassed(r.month1Check?.status)).length;
  const m2Checked = filteredFlags.filter(r => r.month2Check && r.month2Check.status !== 'Pending').length;
  const m2Passed = filteredFlags.filter(r => isCheckPassed(r.month2Check?.status)).length;
  const m3Checked = filteredFlags.filter(r => r.month3Check && r.month3Check.status !== 'Pending').length;
  const m3Passed = filteredFlags.filter(r => isCheckPassed(r.month3Check?.status)).length;

  const itemsWithSustenance = filteredFlags.filter(r => r.sustenanceStartDate);
  const sustainedSuccessCount = itemsWithSustenance.filter(r => isCheckPassed(r.month3Check?.status) || r.sustenanceAchieved).length;
  const sustenancePassRate = itemsWithSustenance.length > 0
    ? Math.round((sustainedSuccessCount / itemsWithSustenance.length) * 100)
    : 100;

  const resetFilters = () => {
    setPlantFilter('ALL');
    setOriginatorDeptFilter('ALL');
    setTargetDeptFilter('ALL');
    setDefectTypeFilter('ALL');
    setCategory5MFilter('ALL');
    setSeverityFilter('ALL');
    setStatusFilter('ALL');
  };

  return {
    plantFilter, setPlantFilter,
    originatorDeptFilter, setOriginatorDeptFilter,
    targetDeptFilter, setTargetDeptFilter,
    defectTypeFilter, setDefectTypeFilter,
    category5MFilter, setCategory5MFilter,
    severityFilter, setSeverityFilter,
    statusFilter, setStatusFilter,
    viewMode, setViewMode,
    filteredFlags,
    totalCount,
    stage1PendingTargetCount,
    stage2PendingQualityCount,
    stage2VerifiedContainmentCount,
    inSustenanceCount,
    closedCount,
    criticalCount,
    totalQuarantinedWIP,
    totalSortingInspected,
    totalSortingOk,
    totalSortingRejected,
    timeGapStats,
    containmentRate,
    linkedPpsrCount,
    linkedKaizenCount,
    linkedFiveSCount,
    pareto5M,
    defectTypeStats,
    departments,
    crossMatrix,
    targetPersonStats,
    stationHotspots,
    m1Checked, m1Passed,
    m2Checked, m2Passed,
    m3Checked, m3Passed,
    sustenancePassRate,
    resetFilters
  };
}
