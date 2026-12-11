import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  ProductMaster,
  CustomerMaster,
  MotherBox,
  FGProduct,
  DispatchBatch,
  SisterConcernDispatchBatch,
  ContainmentNotice,
  ActiveActor,
  AuditLogEntry,
  AuditActionType
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCTS_FG,
  INITIAL_BOXES,
  INITIAL_DISPATCHES,
  INITIAL_SC_DISPATCHES,
  INITIAL_AUDIT_LOGS
} from '../mockData';
import { TraceabilityAPI, configureTraceabilityApi } from '../services/api';
import { TraceabilityContextType } from './traceabilityContextTypes';
import { createDispatchActions } from './createDispatchActions';
import { createMasterActions } from './createMasterActions';

const TraceabilityContext = createContext<TraceabilityContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = 'trace_v1_';
const LEGACY_PREFIX = 'auto_traceability_v1_';

// Automatically purge old demo cache keys
if (typeof window !== 'undefined') {
  try {
    ['products', 'customers', 'boxes', 'fg', 'dispatches', 'sc_dispatches', 'notices', 'audit_logs'].forEach((k) => {
      localStorage.removeItem(`${LEGACY_PREFIX}${k}`);
    });
  } catch {}
}

export interface TraceabilityProviderProps {
  children: React.ReactNode;
  initialActor?: ActiveActor;
  apiBaseUrl?: string;
}

export const TraceabilityProvider: React.FC<TraceabilityProviderProps> = ({
  children,
  initialActor = 'actor1',
  apiBaseUrl
}) => {
  // Configure backend base URL synchronously before initial fetch effect runs
  if (apiBaseUrl) {
    configureTraceabilityApi({ baseUrl: apiBaseUrl });
  }

  const [activeActor, setActiveActor] = useState<ActiveActor>(initialActor);

  useEffect(() => {
    if (apiBaseUrl !== undefined) {
      configureTraceabilityApi({ baseUrl: apiBaseUrl });
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    if (initialActor) {
      setActiveActor(initialActor);
    }
  }, [initialActor]);

  const [products, setProducts] = useState<ProductMaster[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}products`);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [customers, setCustomers] = useState<CustomerMaster[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}customers`);
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [boxes, setBoxes] = useState<MotherBox[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}boxes`);
    return saved ? JSON.parse(saved) : INITIAL_BOXES;
  });

  const [fgProducts, setFgProducts] = useState<FGProduct[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}fg`);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS_FG;
  });

  const [dispatches, setDispatches] = useState<DispatchBatch[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}dispatches`);
    return saved ? JSON.parse(saved) : INITIAL_DISPATCHES;
  });

  const [scDispatches, setScDispatches] = useState<SisterConcernDispatchBatch[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}sc_dispatches`);
    return saved ? JSON.parse(saved) : INITIAL_SC_DISPATCHES;
  });

  const [containmentNotices, setContainmentNotices] = useState<ContainmentNotice[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}notices`);
    return saved ? JSON.parse(saved) : [];
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}audit_logs`);
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}products`, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}customers`, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}boxes`, JSON.stringify(boxes));
  }, [boxes]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}fg`, JSON.stringify(fgProducts));
  }, [fgProducts]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}dispatches`, JSON.stringify(dispatches));
  }, [dispatches]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}sc_dispatches`, JSON.stringify(scDispatches));
  }, [scDispatches]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}notices`, JSON.stringify(containmentNotices));
  }, [containmentNotices]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}audit_logs`, JSON.stringify(auditLogs));
  }, [auditLogs]);

  // Synchronize state from Django backend on startup
  useEffect(() => {
    let isMounted = true;
    TraceabilityAPI.fetchInitialState()
      .then((data) => {
        if (!isMounted) return;
        if (data.products !== undefined) setProducts(data.products);
        if (data.customers !== undefined) setCustomers(data.customers);
        if (data.boxes !== undefined) setBoxes(data.boxes);
        if (data.fgProducts !== undefined) setFgProducts(data.fgProducts);
        if (data.dispatches !== undefined) setDispatches(data.dispatches);
        if (data.scDispatches !== undefined) setScDispatches(data.scDispatches);
        if (data.containmentNotices !== undefined) setContainmentNotices(data.containmentNotices);
        if (data.auditLogs !== undefined) setAuditLogs(data.auditLogs);
      })
      .catch((err) => {
        console.warn('Django backend not currently reachable; running in local offline mode:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Append new audit trail record
  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `AUD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
      timestamp: formattedDate
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  // Record individual item barcode scan event
  const recordItemScan = (
    serialNumber: string,
    productName?: string,
    scanMeta?: { scannerModel?: string; symbology?: string; interfaceMode?: string }
  ) => {
    const model = scanMeta?.scannerModel || 'Datalogic Gryphon GD4500';
    const symb = scanMeta?.symbology || 'Data Matrix';
    const iface = scanMeta?.interfaceMode || 'USB Keyboard Wedge';

    addAuditLog({
      actionType: 'ITEM_SCANNED',
      actionTitle: `Part 2D Code Scanned (${model})`,
      actor: 'Packaging Operator',
      stage: 'STATION_1_PACKAGING',
      stageName: 'Station 1: Packaging',
      entityId: serialNumber,
      entityType: 'ITEM',
      description: `Individual serial ${serialNumber} scanned & validated for packaging${productName ? ` (${productName})` : ''} via ${model} [${symb}].`,
      statusAfter: 'Scanned / Pre-Pack',
      location: 'Takwe Packaging Station 1',
      details: {
        scannerModel: model,
        symbology: symb,
        interface: iface
      }
    });

    // Also attempt backend API call if online
    TraceabilityAPI.recordItemScan(serialNumber, productName, scanMeta).catch(() => {
      // Offline / standalone mode - state already updated locally
    });
  };

  // Actor 1: Pack Box & Generate Mother QR code
  const packBox = ({
    productId,
    productionDate,
    productionShift,
    itemSerials,
    packedBy
  }: {
    productId: string;
    productionDate: string;
    productionShift: 'Shift A' | 'Shift B' | 'Shift C';
    itemSerials: string[];
    packedBy: string;
  }): MotherBox => {
    const product = products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found in master');

    const cleanDate = productionDate.replace(/-/g, '');
    const prefix = product.partNumber.split('-')[1] || 'PART';
    const seq = String(boxes.length + 1).padStart(3, '0');
    const motherBoxId = `BOX-${cleanDate}-${prefix}-${seq}`;

    const newBox: MotherBox = {
      id: motherBoxId,
      productId: product.id,
      productName: product.name,
      partNumber: product.partNumber,
      boxCapacity: product.boxCapacity,
      productionDate,
      packedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      packedBy: packedBy || 'Assembly Operator 1',
      itemSerials,
      status: 'PACKED_IN_STOCK'
    };

    // Update FG items with unique serial identities
    const newFgItems: FGProduct[] = [];
    itemSerials.forEach((serial, idx) => {
      const uniqueSerial = itemSerials.indexOf(serial) !== idx ? `${serial}-${idx + 1}` : serial;
      const existing = fgProducts.find((f) => f.serialNumber === serial);
      if (existing && idx === itemSerials.indexOf(serial)) {
        newFgItems.push({
          ...existing,
          boxId: motherBoxId,
          productionDate,
          productionShift,
          status: 'PACKED' as const
        });
      } else {
        newFgItems.push({
          serialNumber: uniqueSerial,
          productId: product.id,
          productName: product.name,
          partNumber: product.partNumber,
          productionDate,
          productionShift,
          boxId: motherBoxId,
          scannedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
          status: 'PACKED' as const
        });
      }
    });

    const otherFg = fgProducts.filter((f) => !itemSerials.includes(f.serialNumber));
    setFgProducts([...otherFg, ...newFgItems]);
    setBoxes((prev) => [newBox, ...prev]);

    // Log to Audit Trail
    addAuditLog({
      actionType: 'BOX_PACKED',
      actionTitle: 'Mother Box Sealed & Packaged',
      actor: packedBy || 'Assembly Operator 1',
      stage: 'STATION_1_PACKAGING',
      stageName: 'Station 1: Packaging',
      entityId: motherBoxId,
      entityType: 'BOX',
      description: `Mother Box ${motherBoxId} packaged with ${itemSerials.length} FG items (${product.name}, ${product.partNumber}). Ready in factory warehouse.`,
      statusAfter: 'In Warehouse',
      location: 'Takwe Assembly & Packaging Line'
    });

    return newBox;
  };

  const {
    dispatchBoxesFromFactory,
    addBoxesToDispatchBatch,
    receiveBoxesAtSisterConcern,
    dispatchBoxesFromSisterConcern,
    addBoxesToSisterConcernDispatch
  } = createDispatchActions({
    customers,
    boxes,
    dispatches,
    scDispatches,
    setBoxes,
    setFgProducts,
    setDispatches,
    setScDispatches,
    addAuditLog
  });

  // Actor 4: Send Containment Notice
  const sendContainmentNotice = (data: {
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
  }): ContainmentNotice => {
    const noticeNumber = `CN-QA-${new Date().getFullYear()}-${String(containmentNotices.length + 1).padStart(3, '0')}`;
    const newNotice: ContainmentNotice = {
      id: `NOT-${Date.now()}`,
      noticeNumber,
      issueDate: new Date().toISOString().replace('T', ' ').slice(0, 19),
      defectDescription: data.defectDescription,
      severity: data.severity,
      investigatedBy: data.investigatedBy || 'QA Head',
      targetCustomerName: data.targetCustomerName,
      targetCustomerEmail: data.targetCustomerEmail,
      suspectedSerialNumbers: data.suspectedSerialNumbers,
      affectedBoxIds: data.affectedBoxIds,
      productName: data.productName,
      partNumber: data.partNumber,
      factoryInvoiceNumber: data.factoryInvoiceNumber,
      quarantineInstructions: data.quarantineInstructions,
      status: 'SENT'
    };

    // Mark suspected items
    setFgProducts((prev) =>
      prev.map((item) => {
        if (data.suspectedSerialNumbers.includes(item.serialNumber)) {
          return {
            ...item,
            isSuspected: true
          };
        }
        return item;
      })
    );

    setContainmentNotices((prev) => [newNotice, ...prev]);

    // Log to Audit Trail
    addAuditLog({
      actionType: 'QA_CONTAINMENT_ISSUED',
      actionTitle: `Quality Containment Notice Dispatched (${data.severity})`,
      actor: data.investigatedBy || 'QA Head',
      stage: 'STATION_4_QA_RECALL',
      stageName: 'Station 4: QA Containment',
      entityId: noticeNumber,
      entityType: 'NOTICE',
      description: `Containment notice ${noticeNumber} transmitted to ${data.targetCustomerName} for ${data.suspectedSerialNumbers.length} suspected serial numbers. Defect: ${data.defectDescription}`,
      statusAfter: 'Quarantined / Notice Sent',
      location: 'Quality Assurance Department'
    });

    return newNotice;
  };

  const {
    addProduct,
    updateProduct,
    deleteProduct,
    addCustomer,
    updateCustomer
  } = createMasterActions({
    products,
    customers,
    setProducts,
    setCustomers,
    addAuditLog
  });

  const resetToDefaultData = () => {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}products`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}customers`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}boxes`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}fg`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}dispatches`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}sc_dispatches`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}notices`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}audit_logs`);

    setProducts(INITIAL_PRODUCTS);
    setCustomers(INITIAL_CUSTOMERS);
    setBoxes(INITIAL_BOXES);
    setFgProducts(INITIAL_PRODUCTS_FG);
    setDispatches(INITIAL_DISPATCHES);
    setScDispatches(INITIAL_SC_DISPATCHES);
    setContainmentNotices([]);
    setAuditLogs(INITIAL_AUDIT_LOGS);

    TraceabilityAPI.resetDemoData().catch(() => {
      // Backend optional / offline graceful fallback
    });
  };

  return (
    <TraceabilityContext.Provider
      value={{
        products,
        customers,
        boxes,
        fgProducts,
        dispatches,
        scDispatches,
        containmentNotices,
        auditLogs,
        activeActor,
        setActiveActor,
        addAuditLog,
        recordItemScan,
        packBox,
        dispatchBoxesFromFactory,
        addBoxesToDispatchBatch,
        receiveBoxesAtSisterConcern,
        dispatchBoxesFromSisterConcern,
        addBoxesToSisterConcernDispatch,
        sendContainmentNotice,
        addProduct,
        updateProduct,
        deleteProduct,
        addCustomer,
        updateCustomer,
        resetToDefaultData
      }}
    >
      {children}
    </TraceabilityContext.Provider>
  );
};

export const useTraceability = () => {
  const context = useContext(TraceabilityContext);
  if (!context) {
    throw new Error('useTraceability must be used within a TraceabilityProvider');
  }
  return context;
};

