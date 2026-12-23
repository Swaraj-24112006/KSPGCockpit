import {
  AnalyticsSummaryDto,
  BatchResponseDto,
  CategoryAgeingThresholdDto,
  CftActionStatus,
  CftDirectoryMemberDto,
  ChangeEventDto,
  DashboardStatsDto,
  DefectCategory,
  DispositionType,
  ExitScanResponseDto,
  GateEventDto,
  MaterialBulkImportReportDto,
  MaterialMasterItemDto,
  MinifactoryLineDto,
  NcmItemDto,
  NcmMeContext,
  NcmNotificationDto,
  PaginatedResponse,
  PdfArtifactResponseDto,
  PlantSiteDto,
  ProductCategory,
  QaDecision,
  QuarantineLocationDto,
  SeverityLevel,
  SignoffVerifyDto,
} from '../types';
import { buildQuery, getCockpitAccessToken, NCM_API_BASE_URL, NcmApiError, ncmRequest } from './ncmRequest';

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const results = (data as { results?: unknown }).results;
    if (Array.isArray(results)) return results as T[];
  }
  return [];
}

export const ncmClient = {
  // Identity & PIN
  getMe: async (): Promise<NcmMeContext> => {
    const { data } = await ncmRequest<NcmMeContext>('/me/');
    if (!data || typeof data !== 'object' || typeof data.ncm_role !== 'string') {
      throw new NcmApiError(
        502,
        'Unexpected /me/ response from NCM service. Verify proxy routing for /api/v1/ncm -> port 8007.',
        data
      );
    }
    return data;
  },

  setOrChangePin: async (newPin: string, currentPin?: string) => {
    const method = currentPin ? 'PUT' : 'POST';
    const { data } = await ncmRequest<{ configured: boolean; created: boolean; updated_at: string }>(
      '/pin/',
      {
        method,
        body: JSON.stringify(
          currentPin ? { current_pin: currentPin, new_pin: newPin } : { new_pin: newPin }
        ),
      }
    );
    return data;
  },

  verifyPin: async (pin: string) => {
    const { data } = await ncmRequest<{ verified: boolean }>('/pin/verify/', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
    return data;
  },

  // Masterdata
  listPlants: async () => {
    const { data } = await ncmRequest<PaginatedResponse<PlantSiteDto>>('/masterdata/plants/?active=true');
    return unwrapList<PlantSiteDto>(data);
  },

  listLines: async () => {
    const { data } = await ncmRequest<PaginatedResponse<MinifactoryLineDto>>('/masterdata/lines/?active=true');
    return unwrapList<MinifactoryLineDto>(data);
  },

  listMaterials: async (search?: string) => {
    const q = buildQuery({ active: true, search });
    const { data } = await ncmRequest<PaginatedResponse<MaterialMasterItemDto>>(`/masterdata/materials/${q}`);
    return unwrapList<MaterialMasterItemDto>(data);
  },

  createMaterial: async (payload: Partial<MaterialMasterItemDto>) => {
    const { data } = await ncmRequest<MaterialMasterItemDto>('/masterdata/materials/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  updateMaterial: async (id: number, payload: Partial<MaterialMasterItemDto>) => {
    const { data } = await ncmRequest<MaterialMasterItemDto>(`/masterdata/materials/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data;
  },

  deleteMaterial: async (id: number) => {
    await ncmRequest<void>(`/masterdata/materials/${id}/`, { method: 'DELETE' });
  },

  bulkImportMaterials: async (
    fileOrCsv: File | string,
    updateExisting = false
  ): Promise<MaterialBulkImportReportDto> => {
    if (typeof fileOrCsv === 'string') {
      const { data } = await ncmRequest<MaterialBulkImportReportDto>(
        '/masterdata/materials/bulk-import/',
        {
          method: 'POST',
          body: JSON.stringify({ csv_content: fileOrCsv, update_existing: updateExisting }),
        }
      );
      return data;
    }
    const form = new FormData();
    form.append('file', fileOrCsv);
    form.append('update_existing', String(updateExisting));
    const { data } = await ncmRequest<MaterialBulkImportReportDto>(
      '/masterdata/materials/bulk-import/',
      { method: 'POST', body: form }
    );
    return data;
  },

  listLocations: async () => {
    const { data } = await ncmRequest<PaginatedResponse<QuarantineLocationDto>>(
      '/masterdata/locations/?active=true'
    );
    return unwrapList<QuarantineLocationDto>(data);
  },

  createLocation: async (name: string, code?: string) => {
    const { data } = await ncmRequest<QuarantineLocationDto>('/masterdata/locations/', {
      method: 'POST',
      body: JSON.stringify({ name, code: code || '' }),
    });
    return data;
  },

  listThresholds: async () => {
    const { data } = await ncmRequest<PaginatedResponse<CategoryAgeingThresholdDto>>(
      '/masterdata/thresholds/?active=true'
    );
    return unwrapList<CategoryAgeingThresholdDto>(data);
  },

  updateThreshold: async (id: number, payload: Partial<CategoryAgeingThresholdDto>) => {
    const { data } = await ncmRequest<CategoryAgeingThresholdDto>(
      `/masterdata/thresholds/${id}/`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
    return data;
  },

  resetThresholds: async (): Promise<CategoryAgeingThresholdDto[]> => {
    const { data } = await ncmRequest<CategoryAgeingThresholdDto[]>(
      '/masterdata/thresholds/reset/',
      { method: 'POST', body: JSON.stringify({}) }
    );
    return unwrapList<CategoryAgeingThresholdDto>(data);
  },

  // NCR Items & Workflow
  listItems: async (
    params: {
      status?: string;
      severity?: string;
      line_id?: string;
      product_category?: string;
      search?: string;
      ordering?: string;
      page_size?: number;
    } = {}
  ) => {
    const q = buildQuery(params);
    const { data } = await ncmRequest<PaginatedResponse<NcmItemDto>>(`/items/${q}`);
    const results = unwrapList<NcmItemDto>(data);
    return {
      count: typeof data?.count === 'number' ? data.count : results.length,
      next: data?.next ?? null,
      previous: data?.previous ?? null,
      results,
    };
  },

  getItem: async (idOrNcr: number | string) => {
    const { data } = await ncmRequest<NcmItemDto>(`/items/${encodeURIComponent(String(idOrNcr))}/`);
    return data;
  },

  inwardScan: async (payload: {
    qr_code?: string;
    serial_number?: string;
    part_number?: string;
    part_name?: string;
    product_category?: ProductCategory;
    lot_batch?: string;
    line_id?: string;
    quarantine_location?: string;
    defect_category?: DefectCategory;
    defect_description?: string;
    severity?: SeverityLevel;
    unit_value_usd?: number | string;
  }) => {
    const { data } = await ncmRequest<NcmItemDto>('/items/inward-scan/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  recordInspection: async (
    idOrNcr: number | string,
    payload: {
      version: number;
      visual_defect_confirmed: boolean;
      measured_variance: string;
      containment_action: string;
      notes: string;
      defect_category: DefectCategory;
      severity: SeverityLevel;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/inspection/`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return data;
  },

  addCftMessage: async (
    idOrNcr: number | string,
    payload: {
      version: number;
      message: string;
      proposed_disposition?: DispositionType | '';
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-messages/`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return data;
  },

  listCftDirectory: async (): Promise<CftDirectoryMemberDto[]> => {
    const merged = new Map<number, CftDirectoryMemberDto>();
    try {
      const token = getCockpitAccessToken();
      const headers = new Headers();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const resp = await fetch('/api/v1/auth/ncm/cft-members/', {
        headers,
        credentials: 'include',
      });
      if (resp.ok) {
        const json = await resp.json();
        const rows = Array.isArray(json?.data) ? json.data : [];
        rows.forEach((raw: Record<string, unknown>) => {
          const userId =
            typeof raw?.user_id === 'number'
              ? raw.user_id
              : typeof raw?.userId === 'number'
                ? raw.userId
                : null;
          if (userId !== null) {
            merged.set(userId, {
              user_id: userId,
              username: String(raw.username ?? ''),
              full_name: String(raw.full_name ?? raw.fullName ?? raw.username ?? ''),
              employee_id: typeof (raw.employee_id ?? raw.employeeId) === 'string'
                ? String(raw.employee_id ?? raw.employeeId)
                : undefined,
              department: String(raw.department ?? ''),
              mini_factory: typeof (raw.mini_factory ?? raw.miniFactory) === 'string'
                ? String(raw.mini_factory ?? raw.miniFactory)
                : undefined,
              email: typeof raw.email === 'string' ? raw.email : undefined,
            });
          }
        });
      }
    } catch {
      // Fall back to NCM service directory
    }
    try {
      const { data } = await ncmRequest<{ results: CftDirectoryMemberDto[] }>('/cft-directory/');
      unwrapList<CftDirectoryMemberDto>(data).forEach((r) => {
        if (r && typeof r.user_id === 'number' && !merged.has(r.user_id)) {
          merged.set(r.user_id, r);
        }
      });
    } catch {
      // Ignore if unavailable
    }
    return Array.from(merged.values());
  },

  assignCftMembers: async (
    idOrNcr: number | string,
    payload: {
      version?: number;
      members: { user_id: number; username: string; full_name?: string; department?: string }[];
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-assignments/`,
      { method: 'PUT', body: JSON.stringify(payload) }
    );
    return data;
  },

  saveCftMeeting: async (
    idOrNcr: number | string,
    payload: {
      version?: number;
      meeting_date?: string;
      attendees?: string;
      observations: string;
      root_cause?: string;
      recommendation?: DispositionType | '';
      meeting_notes?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-meeting/`,
      { method: 'PUT', body: JSON.stringify(payload) }
    );
    return data;
  },

  createCftAction: async (
    idOrNcr: number | string,
    payload: {
      title: string;
      description?: string;
      owner_name?: string;
      due_date?: string | null;
      status?: CftActionStatus;
      completion_notes?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-actions/`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return data;
  },

  updateCftAction: async (
    idOrNcr: number | string,
    actionId: number,
    payload: {
      title?: string;
      description?: string;
      owner_name?: string;
      due_date?: string | null;
      status?: CftActionStatus;
      completion_notes?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-actions/${actionId}/`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
    return data;
  },

  deleteCftAction: async (idOrNcr: number | string, actionId: number) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-actions/${actionId}/`,
      { method: 'DELETE' }
    );
    return data;
  },

  uploadCftEvidence: async (
    idOrNcr: number | string,
    form: FormData
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-evidence/`,
      { method: 'POST', body: form }
    );
    return data;
  },

  deleteCftEvidence: async (idOrNcr: number | string, evidenceId: number) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/cft-evidence/${evidenceId}/`,
      { method: 'DELETE' }
    );
    return data;
  },

  submitToQa: async (
    idOrNcr: number | string,
    payload: {
      version?: number;
      type?: DispositionType;
      target_destination?: string;
      routing_instructions?: string;
      estimated_hours?: number | string;
      estimated_cost?: number | string;
      requires_capa_8d?: boolean;
      deviation_permit_number?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/submit-to-qa/`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return data;
  },

  saveDisposition: async (
    idOrNcr: number | string,
    payload: {
      version: number;
      type: DispositionType;
      target_destination: string;
      routing_instructions: string;
      estimated_hours: number | string;
      estimated_cost: number | string;
      requires_capa_8d: boolean;
      deviation_permit_number?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/disposition/`,
      { method: 'PUT', body: JSON.stringify(payload) }
    );
    return data;
  },

  signOff: async (
    idOrNcr: number | string,
    payload: {
      version: number;
      decision?: QaDecision;
      comments: string;
      pin: string;
      capa_case?: string;
      signature?: string;
    }
  ) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/signoff/`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return data;
  },

  verifySignOff: async (idOrNcr: number | string) => {
    const { data } = await ncmRequest<SignoffVerifyDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/signoff/verify/`
    );
    return data;
  },

  escalateItem: async (idOrNcr: number | string) => {
    const { data } = await ncmRequest<NcmItemDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/escalate/`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    return data;
  },

  // Bulk operations
  bulkInspection: async (payload: {
    ids: (string | number)[];
    measured_variance?: string;
    notes?: string;
    severity?: SeverityLevel;
    defect_category?: DefectCategory;
  }) => {
    const { data } = await ncmRequest<BatchResponseDto>('/items/bulk/inspection/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  bulkDisposition: async (payload: {
    ids: (string | number)[];
    type: DispositionType;
    target_destination: string;
    routing_instructions?: string;
    requires_capa_8d?: boolean;
  }) => {
    const { data } = await ncmRequest<BatchResponseDto>('/items/bulk/disposition/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  bulkSignOff: async (payload: {
    ids: (string | number)[];
    decision?: QaDecision;
    comments: string;
    pin: string;
    capa_case?: string;
    signature?: string;
  }) => {
    const { data } = await ncmRequest<BatchResponseDto>('/items/bulk/signoff/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  bulkExit: async (payload: { ids: (string | number)[]; notes?: string }) => {
    const { data } = await ncmRequest<BatchResponseDto>('/items/bulk/exit/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data;
  },

  // Exit Gate
  exitScan: async (identifier: string, notes?: string) => {
    const { status, data } = await ncmRequest<ExitScanResponseDto>('/gate/exit-scan/', {
      method: 'POST',
      body: JSON.stringify({ identifier, notes: notes || '' }),
      allowErrorStatuses: [403, 404],
    });
    return { status, data };
  },

  listGateEvents: async () => {
    const { data } = await ncmRequest<PaginatedResponse<GateEventDto>>('/gate/events/');
    return unwrapList<GateEventDto>(data);
  },

  // Alerts, Dashboard & Polling
  listNotifications: async (since?: string | null, unreadOnly?: boolean) => {
    const q = buildQuery({
      since: since || undefined,
      unread: unreadOnly ? 'true' : undefined,
    });
    const { data } = await ncmRequest<{
      results: NcmNotificationDto[];
      next_cursor: string | null;
      has_more: boolean;
    }>(`/notifications/${q}`);
    return {
      results: unwrapList<NcmNotificationDto>(data),
      next_cursor: data?.next_cursor ?? null,
      has_more: Boolean(data?.has_more),
    };
  },

  markNotificationRead: async (id: number) => {
    const { data } = await ncmRequest<{ id: number; is_read: boolean; read_at: string }>(
      `/notifications/${id}/read/`,
      { method: 'POST' }
    );
    return data;
  },

  markAllNotificationsRead: async () => {
    const { data } = await ncmRequest<{ marked_count: number }>(
      '/notifications/read-all/',
      { method: 'POST' }
    );
    return data;
  },

  getDashboardStats: async () => {
    const { data } = await ncmRequest<DashboardStatsDto>('/dashboard/stats/');
    return data;
  },

  listEvents: async (since?: string | null) => {
    const q = buildQuery({ since: since || undefined });
    const { data } = await ncmRequest<{
      events: ChangeEventDto[];
      next_cursor: string | null;
      has_more: boolean;
    }>(`/events/${q}`);
    return {
      events: Array.isArray(data?.events) ? data.events : [],
      next_cursor: data?.next_cursor ?? null,
      has_more: Boolean(data?.has_more),
    };
  },

  // Reports & Analytics
  getReportPdf: async (idOrNcr: number | string) => {
    const { data } = await ncmRequest<PdfArtifactResponseDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/report.pdf`
    );
    return data;
  },

  getHoldTagPdf: async (idOrNcr: number | string) => {
    const { data } = await ncmRequest<PdfArtifactResponseDto>(
      `/items/${encodeURIComponent(String(idOrNcr))}/hold-tag.pdf`
    );
    return data;
  },

  downloadAuditCsv: async (
    params: Record<string, string | boolean | undefined> = {}
  ): Promise<void> => {
    const q = buildQuery(params);
    const token = getCockpitAccessToken();
    const headers = new Headers();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const resp = await fetch(`${NCM_API_BASE_URL}/export/audit.csv${q}`, {
      headers,
      credentials: 'include',
    });
    if (resp.status === 401) {
      window.dispatchEvent(new CustomEvent('kspg:unauthorized'));
    }
    if (!resp.ok) {
      throw new NcmApiError(resp.status, `CSV export failed (${resp.status})`);
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `KSPG_NCM_Audit_Register_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  getAnalyticsSummary: async () => {
    const { data } = await ncmRequest<AnalyticsSummaryDto>('/analytics/summary/');
    return data;
  },
};
