import { getAccessToken, logout, refreshAccessToken } from '../../../lib/auth';

const API_BASE = import.meta.env.VITE_FIVE_S_API_URL || '/api/v1/five-s';

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.detail === 'string') return obj.detail;
  for (const val of Object.values(obj)) {
    if (typeof val === 'string') return val;
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  }
  return fallback;
}

async function performFetch(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = getAccessToken();
  if (!token) {
    void logout();
    throw new ApiError(401, 'Authentication required.');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (response.status === 401 && retry) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return performFetch(path, init, false);
    }
    void logout();
    throw new ApiError(401, 'Session expired. Please sign in again.');
  }
  if (response.status === 401) {
    void logout();
    throw new ApiError(401, 'Unauthorized.');
  }
  return response;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await performFetch(path, init);
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  if (!res.ok) {
    throw new ApiError(res.status, extractMessage(parsed, `Request failed (${res.status})`), parsed);
  }
  return parsed as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  const res = await performFetch(path, { method: 'GET' });
  if (!res.ok) {
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    throw new ApiError(res.status, extractMessage(parsed, `Download failed (${res.status})`), parsed);
  }
  return res.blob();
}
