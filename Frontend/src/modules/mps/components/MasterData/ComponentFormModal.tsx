import React from 'react';
import { ComponentDTO } from '../../services/componentService';
import { Button, Checkbox, Dialog, Field, Input, Select } from '../../../../ui';

export interface ComponentFormState {
  component_code: string;
  component_description: string;
  category: 'RM' | 'PM';
  uom: string;
  default_storage_location: string;
  safety_stock: number;
  is_critical: boolean;
  is_active: boolean;
}

interface ComponentFormModalProps {
  isOpen: boolean;
  editingComponent: ComponentDTO | null;
  formData: ComponentFormState;
  setFormData: React.Dispatch<React.SetStateAction<ComponentFormState>>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ComponentFormModal: React.FC<ComponentFormModalProps> = ({
  isOpen,
  editingComponent,
  formData,
  setFormData,
  saving,
  onClose,
  onSubmit
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingComponent ? `Edit component: ${editingComponent.component_code}` : 'Add RM/PM component'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="component-form" variant="primary" loading={saving}>
            {editingComponent ? 'Save changes' : 'Create component'}
          </Button>
        </>
      }
    >
      <form id="component-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Component code" hint="Cannot start with 7" required>
            <Input
              type="text"
              required
              disabled={!!editingComponent}
              value={formData.component_code}
              onChange={(e) => setFormData({ ...formData, component_code: e.target.value })}
              placeholder="e.g. 100201"
              className="font-code"
            />
          </Field>
          <Field label="Category" required>
            <Select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as 'RM' | 'PM' })}
            >
              <option value="RM">Raw Material (RM)</option>
              <option value="PM">Packaging Material (PM)</option>
            </Select>
          </Field>
        </div>

        <Field label="Component description" required>
          <Input
            type="text"
            required
            value={formData.component_description}
            onChange={(e) => setFormData({ ...formData, component_description: e.target.value })}
            placeholder="e.g. Aluminum Housing Casting 6061-T6"
          />
        </Field>

        <Field label="Unit of measure (UOM)">
          <Input
            type="text"
            value={formData.uom}
            onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
            placeholder="PC / KG"
          />
        </Field>

        <Checkbox
          label="Active component in master schedule"
          checked={formData.is_active}
          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
        />
      </form>
    </Dialog>
  );
};
