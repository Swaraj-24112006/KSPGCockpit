export interface ProductMaster {
  id: string;
  partNumber: string;
  name: string;
  category: string;
  boxCapacity: number;
  unit: string;
  weightKg: number;
  description: string;
}

export interface CustomerMaster {
  id: string;
  name: string;
  code: string;
  email: string;
  address: string;
  city: string;
  contactPerson: string;
  phone: string;
  isSisterConcern?: boolean;
}

export type FGProductStatus = 'PACKED' | 'DISPATCHED_DIRECT' | 'DISPATCHED_TO_SISTER_CONCERN' | 'DELIVERED_TO_CUSTOMER' | 'QUARANTINED';

export interface FGProduct {
  serialNumber: string; // Unique QR code on product
  productId: string;
  productName: string;
  partNumber: string;
  productionDate: string; // YYYY-MM-DD
  productionShift: 'Shift A' | 'Shift B' | 'Shift C';
  boxId?: string; // Mother QR Box ID
  scannedAt: string;
  status: FGProductStatus;
  isSuspected?: boolean;
}

export type BoxStatus = 'PACKED_IN_STOCK' | 'DISPATCHED_DIRECT' | 'IN_TRANSIT_SISTER_CONCERN' | 'AT_SISTER_CONCERN' | 'DISPATCHED_FINAL_CUSTOMER';

export interface MotherBox {
  id: string; // Mother QR code: e.g. "BOX-20260908-BRK-001"
  productId: string;
  productName: string;
  partNumber: string;
  boxCapacity: number;
  productionDate: string;
  packedAt: string;
  packedBy: string;
  itemSerials: string[]; // List of FG QR codes in this box
  status: BoxStatus;
  
  // Factory Dispatch Details (Actor 2)
  dispatchType?: 'DIRECT_SALE' | 'SISTER_CONCERN';
  factoryInvoiceNumber?: string;
  factoryDispatchDate?: string;
  initialRecipientId?: string;
  initialRecipientName?: string;
  
  // Sister Concern Dispatch Details (Actor 3)
  sisterConcernInvoiceNumber?: string;
  sisterConcernDispatchDate?: string;
  finalCustomerId?: string;
  finalCustomerName?: string;
  finalCustomerEmail?: string;
}

export interface DispatchBatch {
  id: string;
  invoiceNumber: string;
  dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
  dispatchDate: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerAddress: string;
  boxIds: string[];
  vehicleNumber?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface SisterConcernDispatchBatch {
  id: string;
  scInvoiceNumber: string;
  factoryInvoiceReference?: string;
  dispatchDate: string;
  finalCustomerId: string;
  finalCustomerName: string;
  finalCustomerEmail: string;
  finalCustomerAddress: string;
  boxIds: string[];
  vehicleNumber?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface ContainmentNotice {
  id: string;
  noticeNumber: string;
  issueDate: string;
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
  status: 'SENT' | 'ACKNOWLEDGED';
}

export type AuditActionType =
  | 'BOX_PACKED'
  | 'ITEM_SCANNED'
  | 'FACTORY_DISPATCH_DIRECT'
  | 'FACTORY_DISPATCH_INTERCOMPANY'
  | 'DISPATCH_BOXES_ADDED'
  | 'SISTER_CONCERN_RECEIVED'
  | 'SISTER_CONCERN_DISPATCH'
  | 'SC_DISPATCH_BOXES_ADDED'
  | 'QA_CONTAINMENT_ISSUED'
  | 'PRODUCT_CREATED'
  | 'PRODUCT_UPDATED'
  | 'PRODUCT_DELETED'
  | 'CUSTOMER_CREATED'
  | 'CUSTOMER_UPDATED'
  | 'SYSTEM_RESET';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // Formatted 'YYYY-MM-DD HH:mm:ss'
  actionType: AuditActionType;
  actionTitle: string;
  actor: string;
  stage: 'STATION_1_PACKAGING' | 'STATION_2_FACTORY_DISPATCH' | 'STATION_3_SISTER_CONCERN' | 'STATION_4_QA_RECALL' | 'MASTER_DATA';
  stageName: string;
  entityId: string;
  entityType: 'BOX' | 'DISPATCH' | 'SC_DISPATCH' | 'NOTICE' | 'PRODUCT' | 'CUSTOMER' | 'SYSTEM' | 'ITEM';
  description: string;
  statusAfter: string;
  details?: Record<string, any>;
  location?: string;
}

export const BOX_STATUS_CONFIG: Record<
  BoxStatus,
  {
    label: string;
    labelEn: string;
    labelDe: string;
    shortLabel: string;
    tone: 'ok' | 'info' | 'warn';
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    badgeClass: string;
    stageIndex: number;
    stageDescription: string;
  }
> = {
  PACKED_IN_STOCK: {
    label: 'In Warehouse',
    labelEn: 'In Warehouse',
    labelDe: 'Im Werk-Lager',
    shortLabel: 'In Warehouse',
    tone: 'ok',
    badgeBg: 'bg-ok-tint',
    badgeText: 'text-ok-ink',
    badgeBorder: 'border-ok/30',
    badgeClass: 'bg-ok-tint text-ok-ink border-ok/30',
    stageIndex: 1,
    stageDescription: '1st Status: Scanned & stored in Factory Warehouse'
  },
  DISPATCHED_DIRECT: {
    label: 'In Transit / Delivered to Customer',
    labelEn: 'In Transit / Delivered to Customer',
    labelDe: 'Im Transit / An OEM-Kunden geliefert',
    shortLabel: 'In Transit / Delivered',
    tone: 'info',
    badgeBg: 'bg-brand-tint',
    badgeText: 'text-brand-ink',
    badgeBorder: 'border-brand/30',
    badgeClass: 'bg-brand-tint text-brand-ink border-brand/30',
    stageIndex: 2,
    stageDescription: '2nd Status (Direct Sale): Dispatched directly to OEM customer'
  },
  IN_TRANSIT_SISTER_CONCERN: {
    label: 'Intransit / Sister Concern Warehouse',
    labelEn: 'Intransit / Sister Concern Warehouse',
    labelDe: 'Im Transit / Lager Schwestergesellschaft',
    shortLabel: 'Intransit / Sister Concern',
    tone: 'warn',
    badgeBg: 'bg-warn-tint',
    badgeText: 'text-warn-ink',
    badgeBorder: 'border-warn/30',
    badgeClass: 'bg-warn-tint text-warn-ink border-warn/30',
    stageIndex: 2,
    stageDescription: 'Intercompany: Dispatched from Pune ➔ Intransit / Sister Concern Warehouse (Ready for Customer Dispatch)'
  },
  AT_SISTER_CONCERN: {
    label: 'Intransit / Sister Concern Warehouse',
    labelEn: 'Intransit / Sister Concern Warehouse',
    labelDe: 'Im Transit / Lager Schwestergesellschaft',
    shortLabel: 'Intransit / Sister Concern',
    tone: 'warn',
    badgeBg: 'bg-warn-tint',
    badgeText: 'text-warn-ink',
    badgeBorder: 'border-warn/30',
    badgeClass: 'bg-warn-tint text-warn-ink border-warn/30',
    stageIndex: 2,
    stageDescription: 'Intercompany: Intransit / Sister Concern Warehouse (Ready for Customer Dispatch)'
  },
  DISPATCHED_FINAL_CUSTOMER: {
    label: 'In Transit / Delivered to Customer',
    labelEn: 'In Transit / Delivered to Customer',
    labelDe: 'Im Transit / Geliefert an Endkunden',
    shortLabel: 'In Transit / Delivered',
    tone: 'info',
    badgeBg: 'bg-brand-tint',
    badgeText: 'text-brand-ink',
    badgeBorder: 'border-brand/30',
    badgeClass: 'bg-brand-tint text-brand-ink border-brand/30',
    stageIndex: 3,
    stageDescription: 'Intercompany Stage 2: Dispatched from Sister Concern to Final Customer'
  }
};

export type ActiveActor = 'actor1' | 'actor2' | 'actor3' | 'actor4' | 'master' | 'dashboard';

// ------------------------------------------------------------------------------
// DATALOGIC GRYPHON 4500 SERIES SCANNER TYPINGS
// ------------------------------------------------------------------------------

export type DatalogicSymbology =
  | 'DATA_MATRIX'
  | 'QR_CODE'
  | 'CODE128'
  | 'CODE39'
  | 'GS1_128'
  | 'GS1_DATAMATRIX'
  | 'PDF417'
  | 'AZTEC'
  | 'UNKNOWN';

export type DatalogicCodeType =
  | 'FG_SERIAL'       // e.g. FG-BRK-20260901-001
  | 'MOTHER_BOX'      // e.g. BOX-20260901-BRK-001
  | 'CONTAINMENT_NOTC'// e.g. NOTC-20260901-001
  | 'JSON_PAYLOAD'    // QR formatted payload
  | 'GENERIC_BARCODE';// Raw unclassified code

export type DatalogicConnectionMode = 'wedge' | 'webserial' | 'webhid' | 'simulator';

export interface DatalogicScanEvent {
  rawCode: string;
  cleanCode: string;
  symbology: DatalogicSymbology;
  codeType: DatalogicCodeType;
  timestamp: number;
  interKeyLatencyAvg?: number;
  source: DatalogicConnectionMode;
  metadata?: {
    aimId?: string;
    parsedPayload?: any;
    partNumber?: string;
    serialNumber?: string;
    boxId?: string;
    quantity?: number;
    destinationStation?: 'STATION_1' | 'STATION_2' | 'STATION_3' | 'STATION_4' | 'MODAL';
  };
}

export interface DatalogicScannerSettings {
  enabled: boolean;
  stripAimId: boolean;
  parseStructuredData: boolean;
  audioFeedback: boolean;
  greenSpotVisual: boolean;
  interCharThresholdMs: number; // Max ms between characters to qualify as hardware burst
  minBarcodeLength: number;
  autoRouteByStation: boolean;
}


