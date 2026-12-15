import { authFetch } from '../lib/auth';
import type { Kaizen } from '../types';

export const fetchJsonSafe = async (url: string) => {
  try {
    const res = await authFetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type');
    return contentType && contentType.includes('application/json') ? await res.json() : null;
  } catch {
    return null;
  }
};

export const fetchPaginatedList = async (url: string): Promise<any[] | null> => {
  const payload = await fetchJsonSafe(url);
  if (!payload) return null;
  if (Array.isArray(payload)) return payload;
  if (payload.data && Array.isArray(payload.data)) return payload.data;
  if (payload.results && Array.isArray(payload.results)) {
    const list = [...payload.results];
    let nextUrl = payload.next;
    while (nextUrl) {
      const nextPage = await fetchJsonSafe(nextUrl);
      if (nextPage?.results && Array.isArray(nextPage.results)) {
        list.push(...nextPage.results);
        nextUrl = nextPage.next;
      } else if (Array.isArray(nextPage)) {
        list.push(...nextPage);
        break;
      } else {
        break;
      }
    }
    return list;
  }
  return [];
};

export const uploadKaizenPhoto = async (kaizenId: string, photoType: 'before' | 'after', file: File) => {
  const formData = new FormData();
  formData.append('photo_type', photoType);
  formData.append('image', file);
  return authFetch(`/api/v1/kaizens/${kaizenId}/upload-photo/`, { method: 'POST', body: formData });
};

export const buildKaizenPayload = (k: Partial<Kaizen>, titleFallback?: string) => {
  const payload: Record<string, any> = {
    title: k.title ?? titleFallback,
    month: k.month || new Date().toLocaleString('en-US', { month: 'long' }),
    suggestion_date: k.suggestionDate || new Date().toISOString().split('T')[0],
    problem_before: k.problemBefore || '',
    counter_measure_after: k.counterMeasureAfter || '',
    area: k.area || '',
    mini_factory: k.minifactory || '',
    location: k.location || '',
    machine: k.machine || '',
    closing_target_date: k.closingTargetDate || null,
    implementation_date: k.implementedDate || null,
    cost_save: k.costSave ?? 0,
    idea_by: k.ideaBy || '',
    implemented_by: k.implementedBy || '',
    prepared_by: k.preparedBy || '',
    remark: k.remark || '',
    result: k.result || '',
    status: k.rawStatus === 'rework' ? 'rework' : 'draft',
    classification: 'pending',
  };
  if (k.benefits) {
    payload.benefits = {
      productivity: Boolean(k.benefits.p),
      quality: Boolean(k.benefits.q),
      cost: Boolean(k.benefits.c),
      delivery: Boolean(k.benefits.d),
      safety: Boolean(k.benefits.s),
      morale: Boolean(k.benefits.m),
    };
  }
  return payload;
};
