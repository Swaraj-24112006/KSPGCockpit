import React from 'react';
import { FGHeaderDTO } from '../../services/fgHeaderService';
import { Button, Checkbox, Dialog, Field, Input } from '../../../../ui';

export interface FGHeaderFormState {
  fg_code: string;
  fg_description: string;
  mini_factory: string;
  line: string;
  customer_segment: string;
  unit_price_inr: number;
  active_bom_version: string;
  uom: string;
  is_active: boolean;
}

interface FGHeaderFormModalProps {
  isOpen: boolean;
  editingHeader: FGHeaderDTO | null;
  formData: FGHeaderFormState;
  setFormData: React.Dispatch<React.SetStateAction<FGHeaderFormState>>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const FGHeaderFormModal: React.FC<FGHeaderFormModalProps> = ({
  isOpen,
  editingHeader,
  formData,
  setFormData,
  saving,
  onClose,
  onSubmit
}) => {
  const versionChanged = editingHeader && formData.active_bom_version !== editingHeader.active_bom_version;

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingHeader ? `Edit FG header: ${editingHeader.fg_code}` : 'Add finished good (FG header)'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="fg-header-form" variant="primary" loading={saving}>
            {editingHeader ? 'Save changes' : 'Create FG header'}
          </Button>
        </>
      }
    >
      <form id="fg-header-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="FG code (prefix 7)" hint="Must start with 7" required>
            <Input
              type="text"
              required
              disabled={!!editingHeader}
              value={formData.fg_code}
              onChange={(e) => setFormData({ ...formData, fg_code: e.target.value })}
              placeholder="700101"
              className="font-code"
            />
          </Field>
          <Field
            label="Active BOM version"
            hint={versionChanged ? 'Changing BOM version alters MRP calculations.' : undefined}
            required
          >
            <Input
              type="text"
              required
              value={formData.active_bom_version}
              onChange={(e) => setFormData({ ...formData, active_bom_version: e.target.value })}
              placeholder="v1"
              className="font-code"
            />
          </Field>
        </div>

        <Field label="FG description" required>
          <Input
            type="text"
            required
            value={formData.fg_description}
            onChange={(e) => setFormData({ ...formData, fg_description: e.target.value })}
            placeholder="e.g. Brake Caliper Assembly Front LH"
          />
        </Field>

        <Field label="Unit of measure (UOM)">
          <Input
            type="text"
            value={formData.uom}
            onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
            placeholder="PC / SET"
          />
        </Field>

        <Checkbox
          label="Finished good is active in master schedule"
          checked={formData.is_active}
          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
        />
      </form>
    </Dialog>
  );
};
