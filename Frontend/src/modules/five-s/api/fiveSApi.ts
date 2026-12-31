import { authFetch } from '../../../lib/auth';
import { apiBlob, apiJson, ApiError } from './client';
import { fetchAllPages, type PagedResponse } from './pagination';
import type {
  AssignmentCoverageSummary,
  AuditRecordItem,
  AuditType,
  CapaTicketItem,
  ChecklistQuestion,
  CockpitFiveSUser,
  DashboardAnalyticsData,
  DashboardSummary,
  GembaOverrideItem,
  LeaderboardData,
  OccurrenceItem,
  PhotoKind,
  ResolvedPeople,
  ScheduleItem,
  ShiftAssignmentItem,
  ShiftCode,
  UploadedPhoto,
  ZoneCode,
  ZoneItem,
} from '../types';

function normalizeCockpitUser(raw: Record<string, unknown>): CockpitFiveSUser {
  return {
    user_id: Number(raw.user_id ?? raw.userId ?? 0),
    username: String(raw.username ?? ''),
    display_name: String(raw.display_name ?? raw.displayName ?? raw.username ?? ''),
    employee_id: String(raw.employee_id ?? raw.employeeId ?? ''),
    department: String(raw.department ?? ''),
    five_s_role: String(raw.five_s_role ?? raw.fiveSRole ?? ''),
    five_s_mfs: Array.isArray(raw.five_s_mfs ?? raw.fiveSMfs)
      ? ((raw.five_s_mfs ?? raw.fiveSMfs) as string[])
      : [],
    five_s_shifts: Array.isArray(raw.five_s_shifts ?? raw.fiveSShifts)
      ? ((raw.five_s_shifts ?? raw.fiveSShifts) as string[])
      : [],
  };
}

export const fiveSApi = {
  getZones: () => apiJson<ZoneItem[]>('/zones/'),
  getChecklist: (zone?: ZoneCode | 'GLOBAL') =>
    apiJson<ChecklistQuestion[]>(
      zone && zone !== 'GLOBAL' ? `/checklist/?zone=${encodeURIComponent(zone)}` : '/checklist/'
    ),
  createQuestion: (
    body: Omit<ChecklistQuestion, 'id' | 'options'> & {
      options: Array<{ score: number; label: string }>;
    }
  ) =>
    apiJson<ChecklistQuestion>('/checklist/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateQuestion: (
    id: number,
    body: Partial<Omit<ChecklistQuestion, 'options'>> & {
      options?: Array<{ score: number; label: string }>;
    }
  ) =>
    apiJson<ChecklistQuestion>(`/checklist/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getAssignments: (zone?: ZoneCode) =>
    apiJson<ShiftAssignmentItem[]>(
      zone ? `/assignments/?zone=${encodeURIComponent(zone)}` : '/assignments/'
    ),
  getAssignmentCoverage: () => apiJson<AssignmentCoverageSummary>('/assignments/coverage/'),
  getCockpitUsers: async (role?: string): Promise<CockpitFiveSUser[]> => {
    const query = role ? `?role=${encodeURIComponent(role)}` : '';
    const res = await authFetch(`/api/v1/auth/five-s/users/${query}`);
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiError(
        res.status,
        payload?.error?.message || payload?.detail || `Failed to load 5S users (${res.status})`,
        payload
      );
    }
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return rows.map((row: Record<string, unknown>) => normalizeCockpitUser(row));
  },
  createAssignment: (body: Omit<ShiftAssignmentItem, 'id'>) =>
    apiJson<ShiftAssignmentItem>('/assignments/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAssignment: (id: number, body: Partial<ShiftAssignmentItem>) =>
    apiJson<ShiftAssignmentItem>(`/assignments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  resolvePeople: (zone: ZoneCode, shift: ShiftCode, subLine?: string) => {
    const q = new URLSearchParams({ zone, shift });
    if (subLine) q.set('sub_line', subLine);
    return apiJson<ResolvedPeople>(`/people/resolve/?${q.toString()}`);
  },
  uploadPhoto: (blob: Blob, kind: PhotoKind, zone: ZoneCode, shift: ShiftCode) => {
    const form = new FormData();
    form.append('file', blob, `${kind}.jpg`);
    form.append('kind', kind);
    form.append('zone', zone);
    form.append('shift', shift);
    return apiJson<UploadedPhoto>('/photos/', { method: 'POST', body: form });
  },
  fetchPhotoBlob: (photoId: string) => apiBlob(`/photos/${photoId}/`),
  getDashboardSummary: (date: string, shift: ShiftCode | 'ALL') =>
    apiJson<DashboardSummary>(
      `/dashboard/summary/?date=${encodeURIComponent(date)}&shift=${encodeURIComponent(shift)}`
    ),
  getDashboardAnalytics: (params: {
    month: string;
    shift?: ShiftCode | 'ALL';
    zone?: ZoneCode | 'ALL';
    auditType?: AuditType | 'ALL';
  }) => {
    const q = new URLSearchParams({ month: params.month });
    if (params.shift) q.set('shift', params.shift);
    if (params.zone) q.set('zone', params.zone);
    if (params.auditType) q.set('audit_type', params.auditType);
    return apiJson<DashboardAnalyticsData>(`/dashboard/analytics/?${q.toString()}`);
  },
  getLeaderboard: (month: string, zone: ZoneCode | 'ALL' = 'ALL', shift: ShiftCode | 'ALL' = 'ALL') =>
    apiJson<LeaderboardData>(
      `/leaderboard/?month=${encodeURIComponent(month)}&zone=${encodeURIComponent(zone)}&shift=${encodeURIComponent(shift)}`
    ),
  getAudits: async (date?: string, shift?: ShiftCode | 'ALL') => {
    const params: Record<string, string> = {};
    if (date) params.date = date;
    if (shift && shift !== 'ALL') params.shift = shift;
    return fetchAllPages<AuditRecordItem>(
      (path) => apiJson<PagedResponse<AuditRecordItem>>(path),
      '/audits/',
      params
    );
  },
  getAuditDetail: (id: number) => apiJson<AuditRecordItem>(`/audits/${id}/`),
  submitAudit: (payload: Record<string, unknown>) =>
    apiJson<AuditRecordItem>('/audits/', { method: 'POST', body: JSON.stringify(payload) }),
  getTickets: async (params?: Record<string, string>) =>
    fetchAllPages<CapaTicketItem>(
      (path) => apiJson<PagedResponse<CapaTicketItem>>(path),
      '/tickets/',
      params
    ),
  getMyActionTickets: () => apiJson<CapaTicketItem[]>('/tickets/my-actions/'),
  getTicketDetail: (id: number) => apiJson<CapaTicketItem>(`/tickets/${id}/`),
  createQuickTicket: (payload: Record<string, unknown>) =>
    apiJson<CapaTicketItem>('/tickets/quick/', { method: 'POST', body: JSON.stringify(payload) }),
  submitTicketClosure: (id: number, afterPhotoId: string, closureNotes: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/submit-closure/`, {
      method: 'POST',
      body: JSON.stringify({ after_photo_id: afterPhotoId, closure_notes: closureNotes }),
    }),
  approveTicket: (id: number, note = '') =>
    apiJson<CapaTicketItem>(`/tickets/${id}/approve/`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  rejectTicket: (id: number, reason: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/reject/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  escalateTicket: (id: number, reason: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/escalate/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  getSchedules: () => apiJson<ScheduleItem[]>('/schedules/'),
  createSchedule: (payload: Record<string, unknown>) =>
    apiJson<ScheduleItem>('/schedules/', { method: 'POST', body: JSON.stringify(payload) }),
  updateSchedule: (id: number, payload: Record<string, unknown>) =>
    apiJson<ScheduleItem>(`/schedules/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getOccurrences: (params?: Record<string, string>) => {
    const q = new URLSearchParams(params || {});
    return apiJson<OccurrenceItem[]>(`/occurrences/?${q.toString()}`);
  },
  getMyDueOccurrences: () => apiJson<OccurrenceItem[]>('/occurrences/my-due/'),
  getGembaOverrides: (date?: string) =>
    apiJson<GembaOverrideItem[]>(`/gemba-overrides/${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  submitGembaOverride: (payload: Record<string, unknown>) =>
    apiJson<GembaOverrideItem>('/gemba-overrides/', { method: 'POST', body: JSON.stringify(payload) }),
  downloadDailyCsv: async (date: string, shift: ShiftCode | 'ALL') => {
    const blob = await apiBlob(
      `/reports/daily.csv?date=${encodeURIComponent(date)}&shift=${encodeURIComponent(shift)}`
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `five_s_daily_report_${date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
