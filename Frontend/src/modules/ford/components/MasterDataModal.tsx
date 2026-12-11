import React, { useState } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { AuditTrail } from './AuditTrail';
import { COMPANY_INFO } from '../constants/company';
import { Plus, Edit2, RotateCcw, MapPin } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Field,
  Input,
  Table,
  Tabs,
  Td,
  Th,
  Tr
} from '../../../ui';

interface MasterDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'products' | 'customers' | 'logs';
}

export const MasterDataModal: React.FC<MasterDataModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'products'
}) => {
  const {
    products,
    customers,
    auditLogs,
    addProduct,
    updateProduct,
    addCustomer,
    resetToDefaultData
  } = useTraceability();

  const [activeTab, setActiveTab] = useState<'products' | 'customers' | 'logs'>(defaultTab);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newPartNumber, setNewPartNumber] = useState('');
  const [newName, setNewName] = useState('');
  const [newBoxCapacity, setNewBoxCapacity] = useState<number>(4);

  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustCode, setNewCustCode] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [isSisterConcern, setIsSisterConcern] = useState(false);

  const handleSaveNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartNumber || !newName || newBoxCapacity <= 0) return;
    addProduct({
      partNumber: newPartNumber.trim().toUpperCase(),
      name: newName.trim(),
      category: 'Braking Systems',
      boxCapacity: Number(newBoxCapacity),
      unit: 'Pieces',
      weightKg: 2.5,
      description: 'Precision automotive finished good'
    });
    setNewPartNumber('');
    setNewName('');
    setShowAddProduct(false);
  };

  const handleSaveNewCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustEmail) return;
    addCustomer({
      name: newCustName.trim(),
      code: newCustCode.trim().toUpperCase() || `CUST-${Date.now().toString().slice(-4)}`,
      email: newCustEmail.trim(),
      address: newCustAddress.trim() || 'Industrial Estate, Automotive Corridor',
      city: 'Industrial Hub',
      contactPerson: 'Quality & Inward Logistics',
      phone: '+91 90000 00000',
      isSisterConcern
    });
    setNewCustName('');
    setNewCustCode('');
    setNewCustEmail('');
    setNewCustAddress('');
    setIsSisterConcern(false);
    setShowAddCustomer(false);
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Master data administration"
      size="lg"
      footer={
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-ink-muted text-xs min-w-0">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              <strong className="font-semibold text-ink">{COMPANY_INFO.name}</strong> · {COMPANY_INFO.addressLine1},{' '}
              {COMPANY_INFO.city} · Tel: {COMPANY_INFO.phone}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                if (confirm('Reset all demo data (products, boxes, dispatches) to factory initial state?')) {
                  resetToDefaultData();
                }
              }}
              title="Reset to factory sample data"
            >
              Reset demo data
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="max-h-[72vh] overflow-y-auto space-y-4">
        <Tabs
          value={activeTab}
          onChange={(id) => setActiveTab(id as typeof activeTab)}
          tabs={[
            { id: 'products', label: 'Product master & box capacity', count: products.length },
            { id: 'customers', label: 'Customers & sister concerns', count: customers.length },
            { id: 'logs', label: 'System logs', count: auditLogs.length }
          ]}
        />

        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowAddProduct(!showAddProduct)}>
                {showAddProduct ? 'Close form' : 'Add new product'}
              </Button>
            </div>

            {showAddProduct && (
              <Card className="bg-sunken space-y-3">
                <form onSubmit={handleSaveNewProduct} className="space-y-3">
                  <h4 className="text-sm font-semibold text-ink">New product specification</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Field label="Part number" required>
                      <Input
                        type="text"
                        required
                        placeholder="e.g. AUTO-CLU-900"
                        value={newPartNumber}
                        onChange={(e) => setNewPartNumber(e.target.value)}
                        className="font-code"
                      />
                    </Field>
                    <Field label="Product name" required className="md:col-span-2">
                      <Input
                        type="text"
                        required
                        placeholder="e.g. Dual Mass Flywheel Assembly"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                      />
                    </Field>
                    <Field label="Box capacity (pcs)" required>
                      <Input
                        type="number"
                        required
                        min="1"
                        max="100"
                        value={newBoxCapacity}
                        onChange={(e) => setNewBoxCapacity(Number(e.target.value))}
                      />
                    </Field>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setShowAddProduct(false)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" type="submit">
                      Save product
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            <Table>
              <thead>
                <tr>
                  <Th>Part number</Th>
                  <Th>Product name</Th>
                  <Th>Category</Th>
                  <Th className="text-center">Box capacity</Th>
                  <Th className="text-center">Weight</Th>
                  <Th numeric>Actions</Th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => (
                  <Tr key={prod.id}>
                    <Td className="font-code font-semibold text-ink">{prod.partNumber}</Td>
                    <Td className="font-medium text-ink">{prod.name}</Td>
                    <Td className="text-ink-muted">{prod.category}</Td>
                    <Td className="text-center">
                      {editingProductId === prod.id ? (
                        <Input
                          type="number"
                          min="1"
                          max="100"
                          defaultValue={prod.boxCapacity}
                          onBlur={(e) => {
                            updateProduct(prod.id, { boxCapacity: Number(e.target.value) || 1 });
                            setEditingProductId(null);
                          }}
                          autoFocus
                          className="w-20 mx-auto text-center"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingProductId(prod.id)}
                          className="inline-flex items-center px-2.5 py-0.5 bg-brand-tint text-brand-ink rounded-sm text-xs font-medium cursor-pointer"
                          title="Click to edit box capacity"
                        >
                          {prod.boxCapacity} pcs / box
                        </button>
                      )}
                    </Td>
                    <Td className="text-center text-ink-muted tabular-nums">{prod.weightKg} kg</Td>
                    <Td numeric>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit2}
                        onClick={() => setEditingProductId(editingProductId === prod.id ? null : prod.id)}
                        title="Edit capacity"
                        aria-label="Edit capacity"
                      />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowAddCustomer(!showAddCustomer)}>
                {showAddCustomer ? 'Close form' : 'Add new customer'}
              </Button>
            </div>

            {showAddCustomer && (
              <Card className="bg-sunken space-y-3">
                <form onSubmit={handleSaveNewCustomer} className="space-y-3">
                  <h4 className="text-sm font-semibold text-ink">New customer entity</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Field label="Company / customer name" required>
                      <Input
                        type="text"
                        required
                        placeholder="e.g. Tata Motors Passenger Vehicles"
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                      />
                    </Field>
                    <Field label="Customer code">
                      <Input
                        type="text"
                        placeholder="e.g. OEM-TM-05"
                        value={newCustCode}
                        onChange={(e) => setNewCustCode(e.target.value)}
                        className="font-code"
                      />
                    </Field>
                    <Field label="QA / logistics email" required>
                      <Input
                        type="email"
                        required
                        placeholder="e.g. quality@tatamotors.com"
                        value={newCustEmail}
                        onChange={(e) => setNewCustEmail(e.target.value)}
                        className="font-code"
                      />
                    </Field>
                    <Field label="Plant address" className="md:col-span-2">
                      <Input
                        type="text"
                        placeholder="e.g. Pimpri Works, Pune 411018"
                        value={newCustAddress}
                        onChange={(e) => setNewCustAddress(e.target.value)}
                      />
                    </Field>
                    <div className="flex items-end pb-1">
                      <Checkbox
                        label="Is sister concern / internal hub"
                        checked={isSisterConcern}
                        onChange={(e) => setIsSisterConcern(e.target.checked)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setShowAddCustomer(false)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" type="submit">
                      Save customer
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            <Table>
              <thead>
                <tr>
                  <Th>Customer / plant</Th>
                  <Th>Type</Th>
                  <Th>QA notification email</Th>
                  <Th>Address</Th>
                  <Th>Contact</Th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <Tr key={c.id}>
                    <Td>
                      <div className="font-semibold text-ink">{c.name}</div>
                      <div className="text-xs font-code text-ink-muted">{c.code}</div>
                    </Td>
                    <Td>
                      {c.isSisterConcern ? (
                        <Badge tone="warn">Sister concern (intercompany)</Badge>
                      ) : (
                        <Badge tone="info">Direct OEM customer</Badge>
                      )}
                    </Td>
                    <Td className="font-code text-ink text-xs">{c.email}</Td>
                    <Td className="text-ink-muted max-w-xs truncate text-xs">{c.address}</Td>
                    <Td className="text-ink-muted text-xs">{c.contactPerson}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}

        {activeTab === 'logs' && <AuditTrail />}
      </div>
    </Dialog>
  );
};
