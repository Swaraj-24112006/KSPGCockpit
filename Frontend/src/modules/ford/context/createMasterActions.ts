import React from 'react';
import {
  AuditLogEntry,
  CustomerMaster,
  ProductMaster
} from '../types';

interface MasterActionsDeps {
  products: ProductMaster[];
  customers: CustomerMaster[];
  setProducts: React.Dispatch<React.SetStateAction<ProductMaster[]>>;
  setCustomers: React.Dispatch<React.SetStateAction<CustomerMaster[]>>;
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
}

export function createMasterActions({
  products,
  customers,
  setProducts,
  setCustomers,
  addAuditLog
}: MasterActionsDeps) {
  // Master product CRUD
  const addProduct = (product: Omit<ProductMaster, 'id'>) => {
    const newProd: ProductMaster = {
      ...product,
      id: `PROD-${String(products.length + 1).padStart(3, '0')}`
    };
    setProducts((prev) => [...prev, newProd]);
    addAuditLog({
      actionType: 'PRODUCT_CREATED',
      actionTitle: 'Master Product Specification Added',
      actor: 'Master Data Administrator',
      stage: 'MASTER_DATA',
      stageName: 'Master Data',
      entityId: newProd.id,
      entityType: 'PRODUCT',
      description: `Added new finished good: ${newProd.name} (${newProd.partNumber}) with box capacity ${newProd.boxCapacity}.`,
      statusAfter: 'Active in Master',
      location: 'Central ERP Master Data'
    });
  };

  const updateProduct = (id: string, updates: Partial<ProductMaster>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    addAuditLog({
      actionType: 'PRODUCT_UPDATED',
      actionTitle: 'Master Product Specification Updated',
      actor: 'Master Data Administrator',
      stage: 'MASTER_DATA',
      stageName: 'Master Data',
      entityId: id,
      entityType: 'PRODUCT',
      description: `Updated master product specification for ID ${id}.`,
      statusAfter: 'Updated in Master',
      location: 'Central ERP Master Data'
    });
  };

  const deleteProduct = (id: string) => {
    const prod = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    addAuditLog({
      actionType: 'PRODUCT_DELETED',
      actionTitle: 'Master Product Specification Removed',
      actor: 'Master Data Administrator',
      stage: 'MASTER_DATA',
      stageName: 'Master Data',
      entityId: id,
      entityType: 'PRODUCT',
      description: `Removed finished good specification: ${prod?.name || id}.`,
      statusAfter: 'Archived / Inactive',
      location: 'Central ERP Master Data'
    });
  };

  // Customer CRUD
  const addCustomer = (customer: Omit<CustomerMaster, 'id'>) => {
    const newCust: CustomerMaster = {
      ...customer,
      id: `CUST-${String(customers.length + 1).padStart(3, '0')}`
    };
    setCustomers((prev) => [...prev, newCust]);
    addAuditLog({
      actionType: 'CUSTOMER_CREATED',
      actionTitle: 'Customer / Sister Unit Added',
      actor: 'Master Data Administrator',
      stage: 'MASTER_DATA',
      stageName: 'Master Data',
      entityId: newCust.id,
      entityType: 'CUSTOMER',
      description: `Registered partner: ${newCust.name} (${newCust.isSisterConcern ? 'Sister Concern Logistics Hub' : 'Direct OEM Customer'}).`,
      statusAfter: 'Active Partner',
      location: 'Central ERP Master Data'
    });
  };

  const updateCustomer = (id: string, updates: Partial<CustomerMaster>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    addAuditLog({
      actionType: 'CUSTOMER_UPDATED',
      actionTitle: 'Customer / Sister Unit Record Updated',
      actor: 'Master Data Administrator',
      stage: 'MASTER_DATA',
      stageName: 'Master Data',
      entityId: id,
      entityType: 'CUSTOMER',
      description: `Updated customer profile details for ${id}.`,
      statusAfter: 'Active Partner',
      location: 'Central ERP Master Data'
    });
  };

  return {
    addProduct,
    updateProduct,
    deleteProduct,
    addCustomer,
    updateCustomer
  };
}
