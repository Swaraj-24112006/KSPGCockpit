import {
  ProductMaster,
  CustomerMaster,
  MotherBox,
  FGProduct,
  DispatchBatch,
  SisterConcernDispatchBatch,
  ContainmentNotice,
  AuditLogEntry
} from '../types';

let runtimeApiBaseUrl: string | null = null;

/**
 * Dynamically configures the Ford Traceability backend URL at runtime.
 * Useful when embedding this frontend inside a larger monolith where the
 * traceability Django service runs separately on port 8005.
 */
export function configureTraceabilityApi(options: { baseUrl?: string | null }) {
  runtimeApiBaseUrl = options.baseUrl ? options.baseUrl.replace(/\/+$/, '') : null;
}

function readEnvVar(key: string): string | undefined {
  try {
    const viteEnv = (import.meta as any)?.env;
    if (viteEnv && viteEnv[key]) return String(viteEnv[key]);
  } catch {}
  try {
    const procEnv = (globalThis as any)?.process?.env;
    if (procEnv && procEnv[key]) return String(procEnv[key]);
  } catch {}
  return undefined;
}

/**
 * Resolves the API base URL for the separate Traceability backend (port 8005).
 * Prioritizes explicit runtime/module env vars (VITE_TRACEABILITY_API_URL) so it
 * never collides with a host monolith's own VITE_API_BASE_URL.
 */
export function getApiBaseUrl(): string {
  if (runtimeApiBaseUrl) return runtimeApiBaseUrl;

  if (typeof window !== 'undefined' && (window as any).__TRACEABILITY_API_BASE_URL__) {
    return String((window as any).__TRACEABILITY_API_BASE_URL__).replace(/\/+$/, '');
  }

  const envUrl =
    readEnvVar('VITE_TRACEABILITY_API_URL') ||
    readEnvVar('VITE_FORD_TRACE_API_URL') ||
    readEnvVar('NEXT_PUBLIC_TRACEABILITY_API_URL') ||
    readEnvVar('REACT_APP_TRACEABILITY_API_URL');

  if (envUrl) return envUrl.replace(/\/+$/, '');

  if (typeof window !== 'undefined' && window.location?.hostname) {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    return `${protocol}//${window.location.hostname}:8005/api/v1`;
  }

  return 'http://localhost:8005/api/v1';
}

export const API_BASE_URL = getApiBaseUrl();

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options?.headers || {})
    }
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`API error ${response.status} from ${endpoint}: ${errorBody}`);
  }

  return response.json();
}

export const TraceabilityAPI = {
  // Health & Initial State
  checkHealth: () => request<{ status: string; database: any }>('/health/'),

  fetchInitialState: () =>
    request<{
      products: ProductMaster[];
      customers: CustomerMaster[];
      boxes: MotherBox[];
      fgProducts: FGProduct[];
      dispatches: DispatchBatch[];
      scDispatches: SisterConcernDispatchBatch[];
      containmentNotices: ContainmentNotice[];
      auditLogs: AuditLogEntry[];
    }>('/initial-state/'),

  resetDemoData: () =>
    request<{ message: string }>('/system/reset-demo-data/', {
      method: 'POST'
    }),

  // Master Data
  createProduct: (data: Omit<ProductMaster, 'id'>) =>
    request<ProductMaster>('/products/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateProduct: (id: string, data: Partial<ProductMaster>) =>
    request<ProductMaster>(`/products/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  deleteProduct: (id: string) =>
    request<void>(`/products/${id}/`, {
      method: 'DELETE'
    }),

  createCustomer: (data: Omit<CustomerMaster, 'id'>) =>
    request<CustomerMaster>('/customers/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateCustomer: (id: string, data: Partial<CustomerMaster>) =>
    request<CustomerMaster>(`/customers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  // Station 1: Packaging
  packBox: (data: {
    productId: string;
    productionDate: string;
    productionShift: 'Shift A' | 'Shift B' | 'Shift C';
    itemSerials: string[];
    packedBy: string;
  }) =>
    request<MotherBox>('/packaging/pack-box/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  recordItemScan: (
    serialNumber: string,
    productName?: string,
    scanMeta?: { scannerModel?: string; symbology?: string; interfaceMode?: string }
  ) =>
    request<AuditLogEntry>('/packaging/scan-item/', {
      method: 'POST',
      body: JSON.stringify({
        serialNumber,
        productName,
        scannerModel: scanMeta?.scannerModel || 'Datalogic Gryphon GD4500',
        symbology: scanMeta?.symbology || 'Data Matrix',
        interfaceMode: scanMeta?.interfaceMode || 'USB Keyboard Wedge'
      })
    }),

  // Station 2: Factory Dispatch
  dispatchBoxesFromFactory: (data: {
    invoiceNumber: string;
    dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
    dispatchDate: string;
    customerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }) =>
    request<DispatchBatch>('/dispatch/factory/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  addBoxesToDispatchBatch: (data: {
    dispatchId: string;
    boxIds: string[];
    addedBy?: string;
  }) =>
    request<DispatchBatch>('/dispatch/factory/add-boxes/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Station 3: Sister Concern
  receiveBoxesAtSisterConcern: (boxIds: string[], scannedBy?: string) =>
    request<MotherBox[]>('/sister-concern/receive/', {
      method: 'POST',
      body: JSON.stringify({ boxIds, scannedBy })
    }),

  dispatchBoxesFromSisterConcern: (data: {
    scInvoiceNumber: string;
    dispatchDate: string;
    finalCustomerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }) =>
    request<SisterConcernDispatchBatch>('/sister-concern/dispatch/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Station 4: QA Traceability & Containment
  searchTraceability: (params: { q?: string; startDate?: string; endDate?: string; productId?: string }) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.productId) query.set('productId', params.productId);
    return request<FGProduct[]>(`/traceability/search/?${query.toString()}`);
  },

  sendContainmentNotice: (data: {
    defectDescription: string;
    severity: 'CRITICAL' | 'MAJOR' | 'MODERATE';
    investigatedBy: string;
    targetCustomerName: string;
    targetCustomerEmail: string;
    suspectedSerialNumbers: string[];
    affectedBoxIds: string[];
    productName: string;
    partNumber: string;
    factoryInvoiceNumber?: string;
    quarantineInstructions: string;
  }) =>
    request<ContainmentNotice>('/qa/containment/', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Audit Logs
  fetchAuditLogs: (stage?: string) =>
    request<AuditLogEntry[]>(`/audit-logs/${stage ? `?stage=${stage}` : ''}`),

  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) =>
    request<AuditLogEntry>('/audit-logs/', {
      method: 'POST',
      body: JSON.stringify(entry)
    })
};
