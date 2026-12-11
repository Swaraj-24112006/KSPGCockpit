import {
  ProductMaster,
  CustomerMaster,
  MotherBox,
  FGProduct,
  DispatchBatch,
  SisterConcernDispatchBatch,
  ContainmentNotice,
  ActiveActor,
  AuditLogEntry
} from '../types';

export interface TraceabilityContextType {
  products: ProductMaster[];
  customers: CustomerMaster[];
  boxes: MotherBox[];
  fgProducts: FGProduct[];
  dispatches: DispatchBatch[];
  scDispatches: SisterConcernDispatchBatch[];
  containmentNotices: ContainmentNotice[];
  auditLogs: AuditLogEntry[];
  activeActor: ActiveActor;
  setActiveActor: (actor: ActiveActor) => void;

  // Audit Trail action logger
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  recordItemScan: (
    serialNumber: string,
    productName?: string,
    scanMeta?: { scannerModel?: string; symbology?: string; interfaceMode?: string }
  ) => void;

  // Actor 1 actions
  packBox: (data: {
    productId: string;
    productionDate: string;
    productionShift: 'Shift A' | 'Shift B' | 'Shift C';
    itemSerials: string[];
    packedBy: string;
  }) => MotherBox;

  // Actor 2 actions
  dispatchBoxesFromFactory: (data: {
    invoiceNumber: string;
    dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
    dispatchDate: string;
    customerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }) => DispatchBatch;
  addBoxesToDispatchBatch: (data: {
    dispatchId: string;
    boxIds: string[];
    addedBy?: string;
  }) => DispatchBatch;

  // Actor 3 actions
  receiveBoxesAtSisterConcern: (boxIds: string[], scannedBy?: string) => void;
  dispatchBoxesFromSisterConcern: (data: {
    scInvoiceNumber: string;
    dispatchDate: string;
    finalCustomerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }) => SisterConcernDispatchBatch;
  addBoxesToSisterConcernDispatch: (data: {
    scDispatchId: string;
    boxIds: string[];
    addedBy?: string;
  }) => SisterConcernDispatchBatch;

  // Actor 4 actions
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
  }) => ContainmentNotice;

  // Master actions
  addProduct: (product: Omit<ProductMaster, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<ProductMaster>) => void;
  deleteProduct: (id: string) => void;
  addCustomer: (customer: Omit<CustomerMaster, 'id'>) => void;
  updateCustomer: (id: string, updates: Partial<CustomerMaster>) => void;
  resetToDefaultData: () => void;
}
