import { getAccessToken, refreshAccessToken } from '../../../lib/auth';

const DEFAULT_API_BASE = '/api/v1/ncm';

export const NCM_API_BASE_URL = (
  import.meta.env.VITE_NCM_API_URL || DEFAULT_API_BASE
).replace(/\/+$/, '');

export class NcmApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data: unknown = null) {
    super(message);
    this.name = 'NcmApiError';
    this.status = status;
    this.data = data;
  }
}

export function getCockpitAccessToken(): string | null {
  try {
    return (
      getAccessToken() ||
      sessionStorage.getItem('kspg_access_token') ||
      localStorage.getItem('kspg_access_token')
    );
  } catch {
    return null;
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === 'string') return obj.detail;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.reason === 'string') return obj.reason;
    const firstKey = Object.keys(obj)[0];
    if (firstKey) {
      const val = obj[firstKey];
      if (Array.isArray(val) && val.length > 0) {
        return `${firstKey}: ${String(val[0])}`;
      }
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  }
  return fallback;
}

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>
): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const q = sp.toString();
  return q ? `?${q}` : '';
}

export async function ncmRequest<T>(
  path: string,
  options: RequestInit & { allowErrorStatuses?: number[] } = {}
): Promise<{ status: number; data: T }> {
  const { allowErrorStatuses = [], headers: extraHeaders, ...init } = options;

  const sendWithToken = async (tokenOverride?: string | null) => {
    const token = tokenOverride ?? getCockpitAccessToken();
    const headers = new Headers(extraHeaders);
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (
      init.body &&
      !(init.body instanceof FormData) &&
      !headers.has('Content-Type')
    ) {
      headers.set('Content-Type', 'application/json');
    }
    const url = `${NCM_API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
    return fetch(url, { ...init, headers, credentials: 'include' });
  };

  let resp = await sendWithToken();

  if (resp.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      resp = await sendWithToken(refreshed);
    }
  }

  if (resp.status === 401) {
    window.dispatchEvent(new CustomEvent('kspg:unauthorized'));
  }

  if (resp.status === 204) {
    return { status: 204, data: undefined as unknown as T };
  }

  const contentType = (resp.headers.get('Content-Type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');
  let data: unknown = null;

  if (isJson) {
    try {
      data = await resp.json();
    } catch {
      throw new NcmApiError(
        resp.status || 502,
        'NCM backend returned malformed JSON. Check NCM server logs on port 8007.'
      );
    }
  } else {
    data = await resp.text();
  }

  if (!resp.ok && !allowErrorStatuses.includes(resp.status)) {
    throw new NcmApiError(
      resp.status,
      extractErrorMessage(data, `Request failed (${resp.status})`),
      data
    );
  }

  if (!isJson) {
    throw new NcmApiError(
      502,
      `NCM endpoint "${path}" returned non-JSON (${contentType || 'unknown'}). Ensure the NCM backend is running on port 8007 and reverse proxy routes /api/v1/ncm to port 8007.`,
      data
    );
  }

  return { status: resp.status, data: data as T };
}
