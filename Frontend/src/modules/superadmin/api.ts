/**
 * api.ts — SuperAdmin API Client Layer
 * =====================================
 * Wraps authFetch with robust JSON error parsing, structured SuperAdminApiError,
 * support for AbortSignal cancellation, and clear status messages for 401, 403, and 429.
 */

import { authFetch } from '../../lib/auth';
import type { PaginatedResponse, SummaryData, UserRow, ModuleRoleItem, AuditLogRow, RbacMetadata } from './types';

export class SuperAdminApiError extends Error {
  status?: number;
  fields?: Record<string, string[]>;
  data?: any;

  constructor(message: string, status?: number, fields?: Record<string, string[]>, data?: any) {
    super(message);
    this.name = 'SuperAdminApiError';
    this.status = status;
    this.fields = fields;
    this.data = data;
    Object.setPrototypeOf(this, SuperAdminApiError.prototype);
  }
}

const DEFAULT_REQUEST_TIMEOUT_MS = 30000;

/**
 * SuperAdmin API fetch wrapper over authFetch.
 * Safely parses response JSON, supports AbortSignal + timeout, and normalizes errors.
 */
export async function superAdminFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const timeoutController = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, DEFAULT_REQUEST_TIMEOUT_MS);

  const externalSignal = options.signal;
  const onExternalAbort = () => timeoutController.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      const abortErr = new DOMException('The operation was aborted.', 'AbortError');
      throw abortErr;
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let res: Response;
  try {
    res = await authFetch(url, { ...options, signal: timeoutController.signal });
  } catch (err: any) {
    if (timedOut) {
      throw new SuperAdminApiError(
        'Request timed out after 30 seconds waiting for the backend server. Please verify the Django service is running and not blocked.',
        504
      );
    }
    if (err?.name === 'AbortError' || externalSignal?.aborted) {
      throw err;
    }
    throw new SuperAdminApiError(
      err?.message || 'Unable to connect to server. Please check your network or server status.',
      0
    );
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }

  // Safe JSON extraction
  let json: any = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  // 401 Unauthorized
  if (res.status === 401) {
    const msg = json?.error?.message || 'Session expired or unauthorized. Please sign in again.';
    throw new SuperAdminApiError(msg, 401, json?.error?.fields, json);
  }

  // 403 Forbidden
  if (res.status === 403) {
    const msg = json?.error?.message || 'Permission denied. Super Administrator access required.';
    throw new SuperAdminApiError(msg, 403, json?.error?.fields, json);
  }

  // 429 Rate Limit Exceeded
  if (res.status === 429) {
    const retryAfter = res.headers.get('Retry-After');
    const defaultMsg = retryAfter
      ? `Request rate limit reached. Please wait ${retryAfter} seconds before retrying.`
      : 'Too many requests. Please wait a moment and try again.';
    const msg = json?.error?.message || defaultMsg;
    throw new SuperAdminApiError(msg, 429, json?.error?.fields, json);
  }

  // 502/503/504 Upstream Gateway / Proxy Errors
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    const msg =
      json?.error?.message ||
      json?.message ||
      `Backend gateway error (HTTP ${res.status}). The API service on port 8000 timed out or is unreachable from the reverse proxy.`;
    throw new SuperAdminApiError(msg, res.status, json?.error?.fields, json);
  }

  // General HTTP error status
  if (!res.ok) {
    const msg =
      json?.error?.message ||
      json?.message ||
      json?.detail ||
      `Request failed with HTTP status ${res.status}.`;
    throw new SuperAdminApiError(msg, res.status, json?.error?.fields, json);
  }

  // Explicit failure payload from backend ({ success: false, error: { message } })
  if (json && typeof json === 'object' && json.success === false) {
    const msg = json?.error?.message || json?.message || 'Operation failed.';
    throw new SuperAdminApiError(msg, res.status, json?.error?.fields, json);
  }

  return json as T;
}

function camelToSnakeKey(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
}

function normalizeCountDict(raw: any): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const val = typeof v === 'number' ? v : Number(v || 0);
    out[k] = val;
    out[camelToSnakeKey(k)] = val;
  }
  return out;
}

function normalizeModuleRoleItem(raw: any): ModuleRoleItem {
  const r = raw || {};
  const module_code = r.module_code || r.moduleCode || '';
  const module_display = r.module_display || r.moduleDisplay;
  const role_name = r.role_name || r.roleName || 'none';
  const role_display = r.role_display || r.roleDisplay;
  const mini_factory = r.mini_factory ?? r.miniFactory ?? '';
  const rawMfs = r.mini_factories ?? r.miniFactories;
  const mini_factories = Array.isArray(rawMfs)
    ? rawMfs
    : mini_factory
      ? String(mini_factory).split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;
  const mini_factory_display = r.mini_factory_display ?? r.miniFactoryDisplay;
  const shift = r.shift ?? undefined;
  const rawShifts = r.shifts;
  const shifts = Array.isArray(rawShifts)
    ? rawShifts
    : shift
      ? String(shift).split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;
  const assigned_at = r.assigned_at ?? r.assignedAt;

  return {
    ...r,
    module_code,
    moduleCode: module_code,
    module_display,
    moduleDisplay: module_display,
    role_name,
    roleName: role_name,
    role_display,
    roleDisplay: role_display,
    mini_factory,
    miniFactory: mini_factory,
    mini_factories,
    miniFactories: mini_factories,
    mini_factory_display,
    miniFactoryDisplay: mini_factory_display,
    shift,
    shifts,
    assigned_at,
    assignedAt: assigned_at,
  };
}

function normalizeUserRow(raw: any): UserRow {
  const u = raw || {};
  const rawRoles = u.module_roles || u.moduleRoles || [];
  const module_roles = Array.isArray(rawRoles) ? rawRoles.map(normalizeModuleRoleItem) : [];
  const employee_id = u.employee_id ?? u.employeeId ?? '';
  const full_name = u.full_name ?? u.fullName ?? '';
  const first_name = u.first_name ?? u.firstName ?? '';
  const last_name = u.last_name ?? u.lastName ?? '';
  const mini_factory = u.mini_factory ?? u.miniFactory ?? '';
  const role_detail = u.role_detail ?? u.roleDetail;
  const role_name = u.role_name ?? u.roleName ?? '';
  const role_category = u.role_category ?? u.roleCategory ?? '';
  const is_superadmin = Boolean(u.is_superadmin ?? u.isSuperadmin ?? false);
  const is_active_employee = Boolean(u.is_active_employee ?? u.isActiveEmployee ?? true);
  const must_change_password = Boolean(u.must_change_password ?? u.mustChangePassword ?? false);
  const last_login = u.last_login ?? u.lastLogin ?? null;
  const date_joined = u.date_joined ?? u.dateJoined;
  const last_activity = u.last_activity ?? u.lastActivity ?? null;

  return {
    ...u,
    employee_id,
    employeeId: employee_id,
    full_name,
    fullName: full_name,
    first_name,
    firstName: first_name,
    last_name,
    lastName: last_name,
    mini_factory,
    miniFactory: mini_factory,
    role_detail,
    roleDetail: role_detail,
    role_name,
    roleName: role_name,
    role_category,
    roleCategory: role_category,
    is_superadmin,
    isSuperadmin: is_superadmin,
    is_active_employee,
    isActiveEmployee: is_active_employee,
    must_change_password,
    mustChangePassword: must_change_password,
    module_roles,
    moduleRoles: module_roles,
    last_login,
    lastLogin: last_login,
    date_joined,
    dateJoined: date_joined,
    last_activity,
    lastActivity: last_activity,
  };
}

function normalizeSummaryData(raw: any): SummaryData {
  const s = raw || {};
  const rawKpi = s.kpi || {};
  const kpi = {
    ...rawKpi,
    total_users: rawKpi.total_users ?? rawKpi.totalUsers ?? 0,
    active_users: rawKpi.active_users ?? rawKpi.activeUsers ?? 0,
    disabled_users: rawKpi.disabled_users ?? rawKpi.disabledUsers ?? 0,
    must_change_password_count:
      rawKpi.must_change_password_count ?? rawKpi.mustChangePasswordCount ?? 0,
    superadmin_count: rawKpi.superadmin_count ?? rawKpi.superadminCount ?? 0,
  };

  const rawMfDist = s.mini_factory_distribution || s.miniFactoryDistribution || {};
  const mini_factory_distribution: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawMfDist)) {
    mini_factory_distribution[k] = typeof v === 'number' ? v : Number(v || 0);
  }

  const rawModSummary = s.module_roles_summary || s.moduleRolesSummary || {};
  const module_roles_summary: Record<string, Record<string, number>> = {};
  for (const [modKey, counts] of Object.entries(rawModSummary)) {
    const normCounts = normalizeCountDict(counts);
    module_roles_summary[modKey] = normCounts;
    module_roles_summary[camelToSnakeKey(modKey)] = normCounts;
  }

  const rawSec = s.security || {};
  const security = {
    ...rawSec,
    active_redis_sessions: rawSec.active_redis_sessions ?? rawSec.activeRedisSessions ?? 0,
    recent_audit_events_24h:
      rawSec.recent_audit_events_24h ?? rawSec.recentAuditEvents24h ?? 0,
    system_mfa_enforced: Boolean(rawSec.system_mfa_enforced ?? rawSec.systemMfaEnforced),
    platform_status: rawSec.platform_status ?? rawSec.platformStatus ?? 'HEALTHY',
    auth_mode: rawSec.auth_mode ?? rawSec.authMode ?? '',
  };

  return {
    ...s,
    kpi,
    mini_factory_distribution,
    miniFactoryDistribution: mini_factory_distribution,
    module_roles_summary,
    moduleRolesSummary: module_roles_summary,
    security,
  };
}

function normalizeAuditLogRow(raw: any): AuditLogRow {
  const row = raw || {};
  return {
    ...row,
    user_name: row.user_name ?? row.userName ?? '',
    target_user: row.target_user ?? row.targetUser ?? null,
    target_user_name: row.target_user_name ?? row.targetUserName ?? null,
    action_display: row.action_display ?? row.actionDisplay ?? row.action ?? '',
    previous_value: row.previous_value ?? row.previousValue ?? '',
    new_value: row.new_value ?? row.newValue ?? '',
    ip_address: row.ip_address ?? row.ipAddress ?? null,
  };
}

function normalizeRbacMetadata(raw: any): RbacMetadata {
  const m = raw || {};
  const rawMap = m.module_roles_map || m.moduleRolesMap || {};
  const module_roles_map: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(rawMap)) {
    const arr = Array.isArray(v) ? v : [];
    module_roles_map[k] = arr;
    module_roles_map[camelToSnakeKey(k)] = arr;
  }
  const mini_factories = m.mini_factories || m.miniFactories || [];
  const system_roles = m.system_roles || m.systemRoles || [];
  return {
    ...m,
    modules: Array.isArray(m.modules) ? m.modules : [],
    module_roles_map,
    moduleRolesMap: module_roles_map,
    mini_factories,
    miniFactories: mini_factories,
    system_roles,
    systemRoles: system_roles,
  };
}

// ─── SuperAdmin API Endpoints ──────────────────────────────────────────────

export const superAdminApi = {
  /**
   * Fetch platform KPI summary metrics and security health.
   */
  async getSummary(signal?: AbortSignal): Promise<SummaryData> {
    const res = await superAdminFetch<{ success: boolean; data: SummaryData }>(
      '/api/v1/auth/superadmin/summary/',
      { method: 'GET', signal }
    );
    return normalizeSummaryData(res.data);
  },

  /**
   * Fetch server-side paginated and filtered users.
   */
  async getUsers(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedResponse<UserRow>> {
    const qs = params.toString();
    const url = `/api/v1/auth/superadmin/users/${qs ? `?${qs}` : ''}`;
    const res = await superAdminFetch<PaginatedResponse<UserRow> & { data?: UserRow[] }>(url, {
      method: 'GET',
      signal,
    });
    const rawResults = Array.isArray(res.results)
      ? res.results
      : Array.isArray(res.data)
        ? res.data
        : [];
    const results = rawResults.map(normalizeUserRow);
    return {
      ...res,
      results,
      count: typeof res.count === 'number' ? res.count : results.length,
    };
  },

  /**
   * Fetch user details by ID.
   */
  async getUser(id: number, signal?: AbortSignal): Promise<UserRow> {
    const res = await superAdminFetch<UserRow & { data?: UserRow }>(
      `/api/v1/auth/superadmin/users/${id}/`,
      { method: 'GET', signal }
    );
    return normalizeUserRow(res.data || res);
  },

  /**
   * Alias for getUser
   */
  async getUserDetail(id: number, signal?: AbortSignal): Promise<UserRow> {
    return this.getUser(id, signal);
  },

  /**
   * Create a new platform user.
   */
  async createUser(payload: Record<string, any>, signal?: AbortSignal): Promise<{ success: boolean; data: UserRow; warning?: string }> {
    const res = await superAdminFetch<{ success: boolean; data: UserRow; warning?: string }>(
      '/api/v1/auth/superadmin/users/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      }
    );
    return {
      ...res,
      data: normalizeUserRow(res.data),
    };
  },

  /**
   * Partially update user attributes and module roles.
   */
  async updateUser(id: number, payload: Record<string, any>, signal?: AbortSignal): Promise<{ success: boolean; data: UserRow }> {
    const res = await superAdminFetch<{ success: boolean; data: UserRow }>(
      `/api/v1/auth/superadmin/users/${id}/`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      }
    );
    return {
      ...res,
      data: normalizeUserRow(res.data),
    };
  },

  /**
   * Permanently delete a user account.
   */
  async deleteUser(id: number, options?: { force?: boolean; signal?: AbortSignal }): Promise<{ success: boolean; message: string }> {
    const qs = options?.force ? '?force=true' : '';
    return superAdminFetch(`/api/v1/auth/superadmin/users/${id}/${qs}`, {
      method: 'DELETE',
      signal: options?.signal,
    });
  },

  /**
   * Toggle user active/disabled status and revoke sessions.
   */
  async toggleUserStatus(id: number, signal?: AbortSignal): Promise<{ success: boolean; data: UserRow }> {
    const res = await superAdminFetch<{ success: boolean; data: UserRow }>(
      `/api/v1/auth/superadmin/users/${id}/toggle-status/`,
      { method: 'POST', signal }
    );
    return {
      ...res,
      data: normalizeUserRow(res.data),
    };
  },

  /**
   * Change a user's primary Mini-Factory assignment.
   */
  async changeMiniFactory(id: number, mini_factory: string, signal?: AbortSignal): Promise<{ success: boolean; data: UserRow }> {
    const res = await superAdminFetch<{ success: boolean; data: UserRow }>(
      `/api/v1/auth/superadmin/users/${id}/change-mini-factory/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mini_factory }),
        signal,
      }
    );
    return {
      ...res,
      data: normalizeUserRow(res.data),
    };
  },

  /**
   * Reset user password with a high-entropy temporary password.
   */
  async resetTempPassword(id: number, signal?: AbortSignal): Promise<{ success: boolean; temporary_password?: string; temporaryPassword?: string }> {
    return superAdminFetch(`/api/v1/auth/superadmin/users/${id}/reset-temp-password/`, {
      method: 'POST',
      signal,
    });
  },

  /**
   * Assign or revoke a module-specific role.
   */
  async assignModuleRole(
    id: number,
    payload: {
      module_code: string;
      role_name: string;
      mini_factory?: string;
      mini_factories?: string[];
      shift?: string;
      shifts?: string[];
    },
    signal?: AbortSignal
  ): Promise<{ success: boolean; data: UserRow }> {
    const res = await superAdminFetch<{ success: boolean; data: UserRow }>(
      `/api/v1/auth/superadmin/users/${id}/assign-module-role/`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      }
    );
    return {
      ...res,
      data: normalizeUserRow(res.data),
    };
  },

  /**
   * Fetch server-side paginated audit logs.
   */
  async getAuditLogs(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedResponse<AuditLogRow>> {
    const qs = params.toString();
    const url = `/api/v1/auth/superadmin/audit-logs/${qs ? `?${qs}` : ''}`;
    const res = await superAdminFetch<PaginatedResponse<AuditLogRow>>(url, {
      method: 'GET',
      signal,
    });
    const results = Array.isArray(res.results) ? res.results.map(normalizeAuditLogRow) : [];
    return {
      ...res,
      results,
    };
  },

  /**
   * Fetch RBAC metadata (roles and module map).
   */
  async getRbacMetadata(signal?: AbortSignal): Promise<RbacMetadata> {
    const res = await superAdminFetch<{ success: boolean; data: RbacMetadata }>(
      '/api/v1/auth/superadmin/rbac-metadata/',
      { method: 'GET', signal }
    );
    return normalizeRbacMetadata(res.data);
  },
};

