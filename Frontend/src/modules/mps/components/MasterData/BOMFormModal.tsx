import React from 'react';
import { Layers, Package } from 'lucide-react';
import { BOMLineDTO } from '../../services/bomService';
import { FGHeaderDTO } from '../../services/fgHeaderService';
import { ComponentDTO } from '../../services/componentService';
import { Banner, Button, Checkbox, Dialog, Field, Input, Select } from '../../../../ui';

export interface BOMFormState {
  fg_code: string;
  component_code: string;
  qty: number;
  uom: string;
  component_role: string;
  bom_version: string;
  is_active: boolean;
  lead_time_days_override: number | null;
}

export interface NewFgFormState {
  fg_code: string;
  fg_description: string;
  mini_factory: string;
  line: string;
  unit_price_inr: number;
}

export interface NewComponentFormState {
  component_code: string;
  component_description: string;
  category: 'RM' | 'PM';
  safety_stock: number;
}

interface BOMFormModalProps {
  isOpen: boolean;
  editingBOM: BOMLineDTO | null;
  fgMode: 'existing' | 'new';
  setFgMode: (mode: 'existing' | 'new') => void;
  componentMode: 'existing' | 'new';
  setComponentMode: (mode: 'existing' | 'new') => void;
  fgOptions: FGHeaderDTO[];
  componentOptions: ComponentDTO[];
  formData: BOMFormState;
  setFormData: React.Dispatch<React.SetStateAction<BOMFormState>>;
  newFgData: NewFgFormState;
  setNewFgData: React.Dispatch<React.SetStateAction<NewFgFormState>>;
  newComponentData: NewComponentFormState;
  setNewComponentData: React.Dispatch<React.SetStateAction<NewComponentFormState>>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const BOMFormModal: React.FC<BOMFormModalProps> = ({
  isOpen,
  editingBOM,
  fgMode,
  setFgMode,
  componentMode,
  setComponentMode,
  fgOptions,
  componentOptions,
  formData,
  setFormData,
  newFgData,
  setNewFgData,
  newComponentData,
  setNewComponentData,
  saving,
  onClose,
  onSubmit
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingBOM ? 'Edit BOM item' : 'Add BOM item'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="bom-record-form" variant="primary" loading={saving}>
            {editingBOM ? 'Save changes' : 'Create BOM record'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        {!editingBOM && (
          <Banner tone="info" title="Inline master creation">
            Select existing parts or switch to Create new to define a finished good or component without leaving this dialog.
          </Banner>
        )}

        <form id="bom-record-form" onSubmit={onSubmit} className="space-y-4">
          {/* Finished Good Section */}
          <div className="p-3.5 bg-sunken/50 rounded-lg border border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Package className="w-4 h-4 text-brand" />
                <span>Finished good (parent) *</span>
              </div>
              {!editingBOM && (
                <div className="flex items-center bg-sunken p-0.5 rounded-md border border-line">
                  <Button
                    type="button"
                    size="sm"
                    variant={fgMode === 'existing' ? 'primary' : 'ghost'}
                    onClick={() => setFgMode('existing')}
                  >
                    Select existing
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={fgMode === 'new' ? 'primary' : 'ghost'}
                    onClick={() => setFgMode('new')}
                  >
                    Create new FG
                  </Button>
                </div>
              )}
            </div>

            {fgMode === 'existing' || editingBOM ? (
              <Field
                label="Finished good code"
                hint={fgOptions.find((f) => f.fg_code === formData.fg_code)?.fg_description}
                required
              >
                <Select
                  required
                  disabled={!!editingBOM}
                  value={formData.fg_code}
                  onChange={(e) => setFormData({ ...formData, fg_code: e.target.value })}
                  className="font-code"
                >
                  <option value="">-- Select existing FG ({fgOptions.length}) --</option>
                  {fgOptions.map((fg) => (
                    <option key={fg.fg_code} value={fg.fg_code}>
                      {fg.fg_code} — {fg.fg_description}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="New FG code (starts with 7)" required>
                    <Input
                      type="text"
                      required
                      placeholder="e.g. 7.06496.04.0"
                      value={newFgData.fg_code}
                      onChange={(e) => setNewFgData({ ...newFgData, fg_code: e.target.value })}
                      className="font-code"
                    />
                  </Field>
                  <Field label="Mini factory / line">
                    <Input
                      type="text"
                      placeholder="e.g. MF-1 / Line-A"
                      value={newFgData.mini_factory}
                      onChange={(e) => setNewFgData({ ...newFgData, mini_factory: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="FG description" required>
                  <Input
                    type="text"
                    required
                    placeholder="e.g. 20W-50 Synthetic Motor Oil 5L"
                    value={newFgData.fg_description}
                    onChange={(e) => setNewFgData({ ...newFgData, fg_description: e.target.value })}
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Component Section */}
          <div className="p-3.5 bg-sunken/50 rounded-lg border border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-brand" />
                <span>Component (child part) *</span>
              </div>
              {!editingBOM && (
                <div className="flex items-center bg-sunken p-0.5 rounded-md border border-line">
                  <Button
                    type="button"
                    size="sm"
                    variant={componentMode === 'existing' ? 'primary' : 'ghost'}
                    onClick={() => setComponentMode('existing')}
                  >
                    Select existing
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={componentMode === 'new' ? 'primary' : 'ghost'}
                    onClick={() => setComponentMode('new')}
                  >
                    Create new component
                  </Button>
                </div>
              )}
            </div>

            {componentMode === 'existing' || editingBOM ? (
              <Field
                label="Component code"
                hint={componentOptions.find((c) => c.component_code === formData.component_code)?.component_description}
                required
              >
                <Select
                  required
                  disabled={!!editingBOM}
                  value={formData.component_code}
                  onChange={(e) => setFormData({ ...formData, component_code: e.target.value })}
                  className="font-code"
                >
                  <option value="">-- Select existing component ({componentOptions.length}) --</option>
                  {componentOptions.map((comp) => (
                    <option key={comp.component_code} value={comp.component_code}>
                      {comp.component_code} — {comp.component_description} ({comp.category})
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="New component code (not starting with 7)" required>
                    <Input
                      type="text"
                      required
                      placeholder="e.g. 1.09999.01.0 or RM-101"
                      value={newComponentData.component_code}
                      onChange={(e) => setNewComponentData({ ...newComponentData, component_code: e.target.value })}
                      className="font-code"
                    />
                  </Field>
                  <Field label="Category" required>
                    <div className="flex items-center gap-3 h-[var(--control-h)]">
                      <label className="flex items-center gap-1.5 text-xs text-ink cursor-pointer">
                        <input
                          type="radio"
                          name="new_comp_cat"
                          value="RM"
                          checked={newComponentData.category === 'RM'}
                          onChange={() => setNewComponentData({ ...newComponentData, category: 'RM' })}
                          className="accent-brand"
                        />
                        Raw material (RM)
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-ink cursor-pointer">
                        <input
                          type="radio"
                          name="new_comp_cat"
                          value="PM"
                          checked={newComponentData.category === 'PM'}
                          onChange={() => setNewComponentData({ ...newComponentData, category: 'PM' })}
                          className="accent-brand"
                        />
                        Packaging (PM)
                      </label>
                    </div>
                  </Field>
                </div>
                <Field label="Component description" required>
                  <Input
                    type="text"
                    required
                    placeholder="e.g. 5L HDPE blow molded canister"
                    value={newComponentData.component_description}
                    onChange={(e) => setNewComponentData({ ...newComponentData, component_description: e.target.value })}
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Usage & Attributes */}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity per FG" required>
              <Input
                type="number"
                step="0.0001"
                min="0.0001"
                required
                value={formData.qty}
                onChange={(e) => setFormData({ ...formData, qty: parseFloat(e.target.value) || 0 })}
                className="tabular-nums"
              />
            </Field>
            <Field label="UOM" required>
              <Select
                value={formData.uom}
                onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
              >
                <option value="PC">PC (Pieces)</option>
                <option value="SET">SET</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="MTR">MTR (Meters)</option>
                <option value="LTR">LTR (Liters)</option>
              </Select>
            </Field>
            <Field label="BOM version">
              <Input
                type="text"
                value={formData.bom_version}
                onChange={(e) => setFormData({ ...formData, bom_version: e.target.value })}
                placeholder="e.g. v1"
                className="font-code"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Component role">
              <Input
                type="text"
                value={formData.component_role}
                onChange={(e) => setFormData({ ...formData, component_role: e.target.value })}
                placeholder="e.g. Primary, Alternate"
              />
            </Field>
            <Field label="Lead time override (days)">
              <Input
                type="number"
                min="0"
                value={formData.lead_time_days_override ?? ''}
                onChange={(e) => setFormData({ ...formData, lead_time_days_override: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="Vendor default"
                className="tabular-nums"
              />
            </Field>
          </div>

          <Checkbox
            id="bom-is-active"
            label="Active BOM line"
            checked={formData.is_active}
            onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
          />
        </form>
      </div>
    </Dialog>
  );
};
