import {
  ProductMaster,
  CustomerMaster,
  MotherBox,
  FGProduct,
  DispatchBatch,
  SisterConcernDispatchBatch,
  AuditLogEntry
} from './types';

// Clean initial datasets with zero dummy entries
export const INITIAL_PRODUCTS: ProductMaster[] = [];
export const INITIAL_CUSTOMERS: CustomerMaster[] = [];
export const INITIAL_PRODUCTS_FG: FGProduct[] = [];
export const INITIAL_BOXES: MotherBox[] = [];
export const INITIAL_DISPATCHES: DispatchBatch[] = [];
export const INITIAL_SC_DISPATCHES: SisterConcernDispatchBatch[] = [];
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];
