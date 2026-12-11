import React from 'react';
import {
  AuditLogEntry,
  CustomerMaster,
  DispatchBatch,
  FGProduct,
  MotherBox,
  SisterConcernDispatchBatch
} from '../types';

interface DispatchActionsDeps {
  customers: CustomerMaster[];
  boxes: MotherBox[];
  dispatches: DispatchBatch[];
  scDispatches: SisterConcernDispatchBatch[];
  setBoxes: React.Dispatch<React.SetStateAction<MotherBox[]>>;
  setFgProducts: React.Dispatch<React.SetStateAction<FGProduct[]>>;
  setDispatches: React.Dispatch<React.SetStateAction<DispatchBatch[]>>;
  setScDispatches: React.Dispatch<React.SetStateAction<SisterConcernDispatchBatch[]>>;
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
}

export function createDispatchActions({
  customers,
  boxes,
  dispatches,
  scDispatches,
  setBoxes,
  setFgProducts,
  setDispatches,
  setScDispatches,
  addAuditLog
}: DispatchActionsDeps) {
  // Actor 2: Factory Dispatch (Direct Sale vs Sister Concern)
  const dispatchBoxesFromFactory = ({
    invoiceNumber,
    dispatchType,
    dispatchDate,
    customerId,
    boxIds,
    vehicleNumber,
    notes,
    createdBy
  }: {
    invoiceNumber: string;
    dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
    dispatchDate: string;
    customerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }): DispatchBatch => {
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) throw new Error('Customer / Sister unit not found');

    const dispatchId = `DISP-${String(dispatches.length + 1).padStart(3, '0')}`;
    const newDispatch: DispatchBatch = {
      id: dispatchId,
      invoiceNumber,
      dispatchType,
      dispatchDate,
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerAddress: customer.address,
      boxIds,
      vehicleNumber,
      notes,
      createdBy: createdBy || 'Dispatch Officer',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
    };

    const targetStatus = dispatchType === 'DIRECT_SALE' ? 'DISPATCHED_DIRECT' : 'IN_TRANSIT_SISTER_CONCERN';
    const fgStatus = dispatchType === 'DIRECT_SALE' ? 'DISPATCHED_DIRECT' : 'DISPATCHED_TO_SISTER_CONCERN';

    setBoxes((prev) =>
      prev.map((b) => {
        if (boxIds.includes(b.id)) {
          return {
            ...b,
            status: targetStatus,
            dispatchType,
            factoryInvoiceNumber: invoiceNumber,
            factoryDispatchDate: dispatchDate,
            initialRecipientId: customer.id,
            initialRecipientName: customer.name
          };
        }
        return b;
      })
    );

    setFgProducts((prev) =>
      prev.map((item) => {
        if (item.boxId && boxIds.includes(item.boxId)) {
          return {
            ...item,
            status: fgStatus
          };
        }
        return item;
      })
    );

    setDispatches((prev) => [newDispatch, ...prev]);

    if (dispatchType === 'DIRECT_SALE') {
      addAuditLog({
        actionType: 'FACTORY_DISPATCH_DIRECT',
        actionTitle: 'Factory Direct OEM Dispatch',
        actor: createdBy || 'Dispatch Officer',
        stage: 'STATION_2_FACTORY_DISPATCH',
        stageName: 'Station 2: Factory Dispatch',
        entityId: invoiceNumber,
        entityType: 'DISPATCH',
        description: `Direct OEM dispatch confirmed under SAP Invoice ${invoiceNumber} to ${customer.name}. ${boxIds.length} mother boxes (${boxIds.join(', ')}). Vehicle: ${vehicleNumber || 'N/A'}.`,
        statusAfter: 'In Transit / Delivered to Customer',
        location: 'Takwe Factory Outbound Bay'
      });
    } else {
      addAuditLog({
        actionType: 'FACTORY_DISPATCH_INTERCOMPANY',
        actionTitle: 'Intercompany Dispatch to Sister Concern',
        actor: createdBy || 'Dispatch Officer',
        stage: 'STATION_2_FACTORY_DISPATCH',
        stageName: 'Station 2: Factory Dispatch',
        entityId: invoiceNumber,
        entityType: 'DISPATCH',
        description: `Intercompany dispatch under SAP Invoice ${invoiceNumber} shipped from Pune to ${customer.name}. ${boxIds.length} mother boxes now Intransit / Sister Concern Warehouse. Vehicle: ${vehicleNumber || 'N/A'}.`,
        statusAfter: 'Intransit / Sister Concern Warehouse',
        location: 'Takwe Factory Outbound Bay'
      });
    }

    return newDispatch;
  };

  // Actor 2: Add additional boxes to an existing factory dispatch
  const addBoxesToDispatchBatch = ({
    dispatchId,
    boxIds,
    addedBy
  }: {
    dispatchId: string;
    boxIds: string[];
    addedBy?: string;
  }): DispatchBatch => {
    const existing = dispatches.find((d) => d.id === dispatchId || d.invoiceNumber === dispatchId);
    if (!existing) throw new Error('Dispatch batch not found');

    const newBoxIds = boxIds.filter((id) => !existing.boxIds.includes(id));
    if (newBoxIds.length === 0) return existing;

    const targetStatus = existing.dispatchType === 'DIRECT_SALE' ? 'DISPATCHED_DIRECT' : 'IN_TRANSIT_SISTER_CONCERN';
    const fgStatus = existing.dispatchType === 'DIRECT_SALE' ? 'DISPATCHED_DIRECT' : 'DISPATCHED_TO_SISTER_CONCERN';

    setBoxes((prev) =>
      prev.map((b) => {
        if (newBoxIds.includes(b.id)) {
          return {
            ...b,
            status: targetStatus,
            dispatchType: existing.dispatchType,
            factoryInvoiceNumber: existing.invoiceNumber,
            factoryDispatchDate: existing.dispatchDate,
            initialRecipientId: existing.customerId,
            initialRecipientName: existing.customerName
          };
        }
        return b;
      })
    );

    setFgProducts((prev) =>
      prev.map((item) => {
        if (item.boxId && newBoxIds.includes(item.boxId)) {
          return {
            ...item,
            status: fgStatus
          };
        }
        return item;
      })
    );

    const updatedBatch: DispatchBatch = {
      ...existing,
      boxIds: [...existing.boxIds, ...newBoxIds]
    };

    setDispatches((prev) => prev.map((d) => (d.id === existing.id ? updatedBatch : d)));

    addAuditLog({
      actionType: 'DISPATCH_BOXES_ADDED',
      actionTitle: 'Additional Boxes Appended to Dispatch',
      actor: addedBy || 'Dispatch Officer',
      stage: 'STATION_2_FACTORY_DISPATCH',
      stageName: 'Station 2: Factory Dispatch',
      entityId: existing.invoiceNumber,
      entityType: 'DISPATCH',
      description: `${newBoxIds.length} additional mother boxes (${newBoxIds.join(', ')}) appended to SAP Invoice ${existing.invoiceNumber} for ${existing.customerName}. Total boxes now: ${updatedBatch.boxIds.length}.`,
      statusAfter: targetStatus === 'DISPATCHED_DIRECT' ? 'In Transit / Delivered to Customer' : 'Intransit / Sister Concern Warehouse',
      location: 'Takwe Factory Outbound Bay'
    });

    return updatedBatch;
  };

  // Actor 3: Receive arriving boxes at Sister Concern
  const receiveBoxesAtSisterConcern = (boxIds: string[], scannedBy: string = 'Sister Unit Inward Receiver') => {
    setBoxes((prev) =>
      prev.map((b) => {
        if (boxIds.includes(b.id)) {
          return {
            ...b,
            status: 'AT_SISTER_CONCERN'
          };
        }
        return b;
      })
    );

    boxIds.forEach((boxId) => {
      addAuditLog({
        actionType: 'SISTER_CONCERN_RECEIVED',
        actionTitle: 'Sister Concern Intake Scan Confirmed',
        actor: scannedBy,
        stage: 'STATION_3_SISTER_CONCERN',
        stageName: 'Station 3: Sister Concern Hub',
        entityId: boxId,
        entityType: 'BOX',
        description: `Mother Box ${boxId} verified & intake-scanned at Sister Concern warehouse dock. Moved to Sister Concern stock.`,
        statusAfter: 'In Warehouse of Sister Concern',
        location: 'Sister Concern Regional Distribution Center'
      });
    });
  };

  // Actor 3: Sister Concern Dispatch to Final Customer
  const dispatchBoxesFromSisterConcern = ({
    scInvoiceNumber,
    dispatchDate,
    finalCustomerId,
    boxIds,
    vehicleNumber,
    notes,
    createdBy
  }: {
    scInvoiceNumber: string;
    dispatchDate: string;
    finalCustomerId: string;
    boxIds: string[];
    vehicleNumber?: string;
    notes?: string;
    createdBy: string;
  }): SisterConcernDispatchBatch => {
    const finalCustomer = customers.find((c) => c.id === finalCustomerId);
    if (!finalCustomer) throw new Error('Final customer not found');

    const scDispatchId = `SCDISP-${String(scDispatches.length + 1).padStart(3, '0')}`;
    const firstBox = boxes.find((b) => boxIds.includes(b.id));

    const newScDispatch: SisterConcernDispatchBatch = {
      id: scDispatchId,
      scInvoiceNumber,
      factoryInvoiceReference: firstBox?.factoryInvoiceNumber || 'N/A',
      dispatchDate,
      finalCustomerId: finalCustomer.id,
      finalCustomerName: finalCustomer.name,
      finalCustomerEmail: finalCustomer.email,
      finalCustomerAddress: finalCustomer.address,
      boxIds,
      vehicleNumber,
      notes,
      createdBy: createdBy || 'Sister Unit Store Person',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
    };

    setBoxes((prev) =>
      prev.map((b) => {
        if (boxIds.includes(b.id)) {
          return {
            ...b,
            status: 'DISPATCHED_FINAL_CUSTOMER',
            sisterConcernInvoiceNumber: scInvoiceNumber,
            sisterConcernDispatchDate: dispatchDate,
            finalCustomerId: finalCustomer.id,
            finalCustomerName: finalCustomer.name,
            finalCustomerEmail: finalCustomer.email
          };
        }
        return b;
      })
    );

    setFgProducts((prev) =>
      prev.map((item) => {
        if (item.boxId && boxIds.includes(item.boxId)) {
          return {
            ...item,
            status: 'DELIVERED_TO_CUSTOMER'
          };
        }
        return item;
      })
    );

    setScDispatches((prev) => [newScDispatch, ...prev]);

    addAuditLog({
      actionType: 'SISTER_CONCERN_DISPATCH',
      actionTitle: 'Sister Concern Outbound OEM Dispatch',
      actor: createdBy || 'Sister Unit Store Person',
      stage: 'STATION_3_SISTER_CONCERN',
      stageName: 'Station 3: Sister Concern Hub',
      entityId: scInvoiceNumber,
      entityType: 'SC_DISPATCH',
      description: `Dispatched from Sister Concern to Final OEM Customer ${finalCustomer.name} under SC Delivery Note ${scInvoiceNumber}. ${boxIds.length} boxes (${boxIds.join(', ')}). Vehicle: ${vehicleNumber || 'N/A'}.`,
      statusAfter: 'In Transit / Delivered to Customer',
      location: 'Sister Concern Outbound Dock'
    });

    return newScDispatch;
  };

  // Actor 3: Add additional boxes to an existing Sister Concern delivery note
  const addBoxesToSisterConcernDispatch = ({
    scDispatchId,
    boxIds,
    addedBy
  }: {
    scDispatchId: string;
    boxIds: string[];
    addedBy?: string;
  }): SisterConcernDispatchBatch => {
    const existing = scDispatches.find((d) => d.id === scDispatchId || d.scInvoiceNumber === scDispatchId);
    if (!existing) throw new Error('Sister concern dispatch not found');

    const newBoxIds = boxIds.filter((id) => !existing.boxIds.includes(id));
    if (newBoxIds.length === 0) return existing;

    setBoxes((prev) =>
      prev.map((b) => {
        if (newBoxIds.includes(b.id)) {
          return {
            ...b,
            status: 'DISPATCHED_FINAL_CUSTOMER',
            sisterConcernInvoiceNumber: existing.scInvoiceNumber,
            sisterConcernDispatchDate: existing.dispatchDate,
            finalCustomerId: existing.finalCustomerId,
            finalCustomerName: existing.finalCustomerName,
            finalCustomerEmail: existing.finalCustomerEmail
          };
        }
        return b;
      })
    );

    setFgProducts((prev) =>
      prev.map((item) => {
        if (item.boxId && newBoxIds.includes(item.boxId)) {
          return {
            ...item,
            status: 'DELIVERED_TO_CUSTOMER'
          };
        }
        return item;
      })
    );

    const updatedBatch: SisterConcernDispatchBatch = {
      ...existing,
      boxIds: [...existing.boxIds, ...newBoxIds]
    };

    setScDispatches((prev) => prev.map((d) => (d.id === existing.id ? updatedBatch : d)));

    addAuditLog({
      actionType: 'SC_DISPATCH_BOXES_ADDED',
      actionTitle: 'Additional Boxes Appended to SC Delivery Note',
      actor: addedBy || 'Sister Unit Store Person',
      stage: 'STATION_3_SISTER_CONCERN',
      stageName: 'Station 3: Sister Concern Hub',
      entityId: existing.scInvoiceNumber,
      entityType: 'SC_DISPATCH',
      description: `${newBoxIds.length} additional mother boxes (${newBoxIds.join(', ')}) appended to Sister Concern Delivery Note ${existing.scInvoiceNumber} for ${existing.finalCustomerName}. Total boxes now: ${updatedBatch.boxIds.length}.`,
      statusAfter: 'In Transit / Delivered to Customer',
      location: 'Sister Concern Outbound Dock'
    });

    return updatedBatch;
  };

  return {
    dispatchBoxesFromFactory,
    addBoxesToDispatchBatch,
    receiveBoxesAtSisterConcern,
    dispatchBoxesFromSisterConcern,
    addBoxesToSisterConcernDispatch
  };
}
