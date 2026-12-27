import { useCallback, useEffect, useState } from 'react';
import type { FiveSRole } from '../../../lib/rbac';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AuditRecordItem,
  CapaTicketItem,
  DashboardSummary,
  GembaOverrideItem,
  OccurrenceItem,
  ScheduleItem,
  ShiftCode,
  ZoneItem,
} from '../types';

export function canViewDashboard(role?: FiveSRole | ''): boolean {
  return (
    role === 'coordinator' ||
    role === 'plant_head' ||
    role === 'mf_manager' ||
    role === 'shift_supervisor' ||
    role === 'team_leader'
  );
}

export function canViewReports(role?: FiveSRole | ''): boolean {
  return role === 'coordinator' || role === 'plant_head' || role === 'mf_manager';
}

export function isManagementRole(role?: FiveSRole | ''): boolean {
  return canViewReports(role);
}

export function useFiveSData(
  selectedDate: string,
  shiftFilter: ShiftCode | 'ALL',
  role?: FiveSRole | ''
) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status?: number; message: string } | null>(null);

  const [zones, setZones] = useState<ZoneItem[]>([]);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [audits, setAudits] = useState<AuditRecordItem[]>([]);
  const [tickets, setTickets] = useState<CapaTicketItem[]>([]);
  const [myActions, setMyActions] = useState<CapaTicketItem[]>([]);
  const [overrides, setOverrides] = useState<GembaOverrideItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [occurrences, setOccurrences] = useState<OccurrenceItem[]>([]);
  const [myDueOccurrences, setMyDueOccurrences] = useState<OccurrenceItem[]>([]);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const canFetchDashboard = canViewDashboard(role);
    try {
      const [
        zonesRes,
        dashRes,
        auditsRes,
        ticketsRes,
        myActionsRes,
        overridesRes,
        schedulesRes,
        occRes,
        myDueRes,
      ] = await Promise.all([
        fiveSApi.getZones(),
        canFetchDashboard
          ? fiveSApi.getDashboardSummary(selectedDate, shiftFilter)
          : Promise.resolve(null),
        fiveSApi.getAudits(selectedDate, shiftFilter),
        fiveSApi.getTickets(shiftFilter !== 'ALL' ? { shift: shiftFilter } : undefined),
        fiveSApi.getMyActionTickets(),
        fiveSApi.getGembaOverrides(selectedDate),
        fiveSApi.getSchedules(),
        fiveSApi.getOccurrences(shiftFilter !== 'ALL' ? { shift: shiftFilter } : undefined),
        fiveSApi.getMyDueOccurrences(),
      ]);
      setZones(zonesRes);
      setDashboard(dashRes);
      setAudits(auditsRes);
      setTickets(ticketsRes);
      setMyActions(myActionsRes);
      setOverrides(overridesRes);
      setSchedules(schedulesRes);
      setOccurrences(occRes);
      setMyDueOccurrences(myDueRes);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ status: err.status, message: err.message });
      } else {
        setError({ message: 'Failed to load 5S data from the server.' });
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDate, shiftFilter, role]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  return {
    loading,
    error,
    zones,
    dashboard,
    audits,
    tickets,
    myActions,
    overrides,
    schedules,
    occurrences,
    myDueOccurrences,
    reloadAll,
  };
}
