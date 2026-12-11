import React from 'react';
import { PackageCheck, Search, X } from 'lucide-react';
import { Badge, Button, Checkbox, Dialog, Field, Input, Select } from '../../../../ui';
import { VendorBuyerDTO } from '../../services/vendorBuyerService';
import { ComponentDTO } from '../../services/componentService';
import { VendorBuyerFormState } from './useVendorBuyerManager';

interface VendorBuyerFormModalProps {
  isOpen: boolean;
  editingItem: VendorBuyerDTO | null;
  formData: VendorBuyerFormState;
  setFormData: React.Dispatch<React.SetStateAction<VendorBuyerFormState>>;
  componentSearchTerm: string;
  setComponentSearchTerm: (val: string) => void;
  filteredComponentOptions: ComponentDTO[];
  rawComponentsInput: string;
  setRawComponentsInput: (val: string) => void;
  saving: boolean;
  onAddComponent: (code: string) => void;
  onRemoveComponent: (code: string) => void;
  onApplyRawComponents: () => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const VendorBuyerFormModal: React.FC<VendorBuyerFormModalProps> = ({
  isOpen,
  editingItem,
  formData,
  setFormData,
  componentSearchTerm,
  setComponentSearchTerm,
  filteredComponentOptions,
  rawComponentsInput,
  setRawComponentsInput,
  saving,
  onAddComponent,
  onRemoveComponent,
  onApplyRawComponents,
  onClose,
  onSubmit
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingItem ? `Edit vendor: ${editingItem.vendor_code}` : 'Add vendor & buyer relationship'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="vendor-buyer-form" variant="primary" loading={saving}>
            {editingItem ? 'Save changes' : 'Save relationship'}
          </Button>
        </>
      }
    >
      <form id="vendor-buyer-form" onSubmit={onSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Vendor code" hint="Unique vendor identifier code" required>
            <Input
              type="text"
              required
              disabled={!!editingItem}
              value={formData.vendor_code}
              onChange={(e) => setFormData({ ...formData, vendor_code: e.target.value })}
              placeholder="e.g. V-1001"
              className="font-code"
            />
          </Field>
          <Field label="Vendor name" required>
            <Input
              type="text"
              required
              value={formData.vendor_name}
              onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
              placeholder="e.g. Endurance Technologies Ltd"
            />
          </Field>
        </div>

        <Field label="Assigned buyer name" required>
          <Input
            type="text"
            required
            value={formData.buyer_name}
            onChange={(e) => setFormData({ ...formData, buyer_name: e.target.value })}
            placeholder="e.g. Rajesh Kumar (Buyer - Castings)"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Buyer email">
            <Input
              type="email"
              value={formData.buyer_email}
              onChange={(e) => setFormData({ ...formData, buyer_email: e.target.value })}
              placeholder="e.g. rajesh.kumar@plant.com"
            />
          </Field>
          <Field label="Buyer phone">
            <Input
              type="tel"
              value={formData.buyer_phone}
              onChange={(e) => setFormData({ ...formData, buyer_phone: e.target.value })}
              placeholder="e.g. +91 98765 43210"
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3 items-end">
          <Field label="Category" required>
            <Select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as 'RM' | 'PM' })}
            >
              <option value="RM">Raw Material (RM)</option>
              <option value="PM">Packaging Material (PM)</option>
            </Select>
          </Field>
          <Field label="Lead time (days)" required>
            <Input
              type="number"
              min="1"
              required
              value={formData.lead_time_days}
              onChange={(e) => setFormData({ ...formData, lead_time_days: parseInt(e.target.value) || 1 })}
              className="tabular-nums"
            />
          </Field>
          <Checkbox
            label="Active supplier"
            checked={formData.is_active}
            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="City / plant location">
            <Input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              placeholder="e.g. Pune, Maharashtra"
            />
          </Field>
          <Field label="GST no.">
            <Input
              type="text"
              value={formData.gst_no}
              onChange={(e) => setFormData({ ...formData, gst_no: e.target.value.toUpperCase() })}
              placeholder="e.g. 27AAAAA0000A1Z5"
              className="font-code"
            />
          </Field>
        </div>

        <div className="border border-line rounded-lg p-3 bg-sunken/50 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-brand" />
              Supplied part numbers * ({formData.supplied_components.length} assigned)
            </span>
            <span className="text-xs text-ink-muted">Pick from component master</span>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 bg-surface rounded-md border border-line">
            {formData.supplied_components.length === 0 ? (
              <span className="text-xs text-ink-muted">No parts added yet. Select or enter part codes below.</span>
            ) : (
              formData.supplied_components.map((part) => (
                <Badge key={part} tone="info" className="font-code">
                  {part}
                  <button
                    type="button"
                    onClick={() => onRemoveComponent(part)}
                    className="ml-1 hover:text-danger-ink cursor-pointer"
                    aria-label={`Remove ${part}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))
            )}
          </div>

          <div className="space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search component master to add..."
                value={componentSearchTerm}
                onChange={(e) => setComponentSearchTerm(e.target.value)}
                className="pl-8 text-xs"
              />
            </div>
            {componentSearchTerm.trim() && (
              <div className="max-h-32 overflow-y-auto bg-surface border border-line rounded-md divide-y divide-line text-xs">
                {filteredComponentOptions.length === 0 ? (
                  <div className="p-2 text-ink-muted text-center">No matching components in database</div>
                ) : (
                  filteredComponentOptions.map((c) => (
                    <button
                      key={c.component_code}
                      type="button"
                      onClick={() => {
                        onAddComponent(c.component_code);
                        setComponentSearchTerm('');
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-sunken flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-code font-semibold text-ink">{c.component_code}</span>
                      <span className="text-ink-muted truncate max-w-[260px]">{c.component_description}</span>
                      <Badge tone="info">Add</Badge>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Input
              type="text"
              value={rawComponentsInput}
              onChange={(e) => setRawComponentsInput(e.target.value)}
              placeholder="Or type comma-separated codes: 100201, 200405..."
              className="flex-1 font-code text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onApplyRawComponents();
                }
              }}
            />
            <Button type="button" variant="secondary" size="sm" onClick={onApplyRawComponents}>
              Add codes
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};
