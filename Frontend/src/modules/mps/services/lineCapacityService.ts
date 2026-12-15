/**
 * Line Capacity Master & Configuration API service.
 * Maps to backend:
 *   GET/POST        /api/capacity/master/
 *   GET/PATCH/DEL   /api/capacity/master/{fg_code}/
 *   POST            /api/capacity/master/upload-csv/
 *   GET             /api/capacity/master/export-csv/
 *   GET             /api/capacity/master/template/
 *   GET/PUT/PATCH   /api/capacity/config/
 *   POST/PUT/PATCH  /api/capacity/config/sunday-toggle/
 */
import api, { PaginatedResponse } from './api';
import { LineCapacityConfigState, LineCapacityMasterItem } from '../types';

export interface LineCapacityMasterDTO {
  id: number;
  fg_code: string;
  fg_description: string;
  mini_factory: string;
  line: string;
  uom: string;
  is_active: boolean;
  max_output_per_hr: number;
  efficiency: number | null;
  effective_efficiency: number;
  effective_output_per_hr: number;
  created_at: string;
  updated_at: string;
}

export interface LineCapacityCreatePayload {
  fg_code: string;
  max_output_per_hr: number;
  efficiency?: number | null;
}

export interface LineCapacityUpdatePayload {
  max_output_per_hr?: number;
  efficiency?: number | null;
  reason?: string;
}

export interface LineCapacityFilters {
  line?: string;
  mini_factory?: string;
  is_active?: string;
  search?: string;
  paginate?: string;
  page?: string;
}

export interface LineCapacityUploadError {
  row_index: number;
  fg_code: string;
  reason: string;
}

export interface LineCapacityUploadResponse {
  batch_id: number;
  total_rows: number;
  imported_rows: number;
  error_rows: number;
  auto_created_fg_headers?: string[];
  errors: LineCapacityUploadError[];
  results: LineCapacityMasterDTO[];
  message: string;
}

export interface LineSundayOverrideDTO {
  id: number;
  line: string;
  week_code: string;
  sunday_enabled: boolean;
  updated_by: string;
  updated_at: string;
}

export interface LineCapacityConfigDTO {
  config_key: string;
  default_efficiency: number;
  default_efficiency_pct: number;
  hours_per_shift: number;
  shifts_per_day: number;
  hours_per_day: number;
  week_code: string | null;
  month: string | null;
  known_lines: string[];
  sunday_toggles: Record<string, boolean>;
  sunday_toggles_by_week: Record<string, Record<string, boolean>>;
  sunday_overrides: LineSundayOverrideDTO[];
  updated_by: string;
  updated_at: string;
}

export interface LineCapacityConfigUpdatePayload {
  default_efficiency?: number;
  hours_per_shift?: number;
  shifts_per_day?: number;
  week_code?: string;
  month?: string;
  sunday_toggles?: Record<string, boolean>;
  sunday_overrides?: Array<{
    line: string;
    week_code: string;
    sunday_enabled: boolean;
  }>;
  reason?: string;
}

export interface LineSundayTogglePayload {
  line: string;
  week_code: string;
  sunday_enabled: boolean;
  reason?: string;
}

export function dtoToLineCapacityMaster(dto: LineCapacityMasterDTO): LineCapacityMasterItem {
  return {
    id: String(dto.id),
    fgCode: dto.fg_code,
    fgDescription: dto.fg_description,
    miniFactory: dto.mini_factory || '',
    line: dto.line || '',
    uom: dto.uom || 'PC',
    isActive: dto.is_active,
    maxOutputPerHr: Number(dto.max_output_per_hr) || 0,
    efficiency: dto.efficiency !== null && dto.efficiency !== undefined ? Number(dto.efficiency) : null,
    effectiveEfficiency: Number(dto.effective_efficiency) || 80,
    effectiveOutputPerHr: Number(dto.effective_output_per_hr) || 0,
  };
}

export function dtoToLineCapacityConfig(dto: LineCapacityConfigDTO): LineCapacityConfigState {
  return {
    defaultEfficiency: Number(dto.default_efficiency) || 0.8,
    defaultEfficiencyPct: Number(dto.default_efficiency_pct) || 80,
    hoursPerShift: Number(dto.hours_per_shift) || 7.5,
    shiftsPerDay: Number(dto.shifts_per_day) || 3,
    hoursPerDay: Number(dto.hours_per_day) || 22.5,
    sundayToggles: dto.sunday_toggles || {},
    sundayTogglesByWeek: dto.sunday_toggles_by_week || {},
    knownLines: dto.known_lines || [],
    updatedBy: dto.updated_by || '',
    updatedAt: dto.updated_at || '',
  };
}

export const lineCapacityService = {
  list(filters?: LineCapacityFilters): Promise<PaginatedResponse<LineCapacityMasterDTO>> {
    return api.get<PaginatedResponse<LineCapacityMasterDTO>>(
      'capacity/master/',
      filters as Record<string, string>
    );
  },

  listAll(filters?: LineCapacityFilters): Promise<LineCapacityMasterDTO[]> {
    return api.get<LineCapacityMasterDTO[]>('capacity/master/', {
      ...filters,
      paginate: 'false',
    } as Record<string, string>);
  },

  get(fgCode: string): Promise<LineCapacityMasterDTO> {
    return api.get<LineCapacityMasterDTO>(`capacity/master/${encodeURIComponent(fgCode)}/`);
  },

  create(payload: LineCapacityCreatePayload): Promise<LineCapacityMasterDTO> {
    return api.post<LineCapacityMasterDTO>('capacity/master/', payload);
  },

  update(fgCode: string, payload: LineCapacityUpdatePayload): Promise<LineCapacityMasterDTO> {
    return api.patch<LineCapacityMasterDTO>(`capacity/master/${encodeURIComponent(fgCode)}/`, payload);
  },

  delete(fgCode: string): Promise<void> {
    return api.del<void>(`capacity/master/${encodeURIComponent(fgCode)}/`);
  },

  uploadCSV(file: File): Promise<LineCapacityUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return api.upload<LineCapacityUploadResponse>('capacity/master/upload-csv/', formData);
  },

  exportCSV(filters?: LineCapacityFilters): Promise<Blob> {
    return api.downloadBlob('capacity/master/export-csv/', filters as Record<string, string>);
  },

  downloadTemplate(): Promise<Blob> {
    return api.downloadBlob('capacity/master/template/');
  },

  getConfig(params?: { week_code?: string; month?: string }): Promise<LineCapacityConfigDTO> {
    return api.get<LineCapacityConfigDTO>('capacity/config/', params as Record<string, string>);
  },

  updateConfig(payload: LineCapacityConfigUpdatePayload): Promise<LineCapacityConfigDTO> {
    return api.put<LineCapacityConfigDTO>('capacity/config/', payload);
  },

  toggleSunday(payload: LineSundayTogglePayload): Promise<LineSundayOverrideDTO> {
    return api.post<LineSundayOverrideDTO>('capacity/config/sunday-toggle/', payload);
  },
};

export default lineCapacityService;

