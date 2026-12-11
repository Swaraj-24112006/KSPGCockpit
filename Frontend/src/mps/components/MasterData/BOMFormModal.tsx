import React from 'react';
import { Layers, Loader2, Package, Sparkles, X } from 'lucide-react';
import { BOMLineDTO } from '../../services/bomService';
import { FGHeaderDTO } from '../../services/fgHeaderService';
import { ComponentDTO } from '../../services/componentService';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {editingBOM ? 'Edit BOM Item' : 'Add New BOM Item'}
              </h2>
              <p className="text-xs text-slate-500">
                {editingBOM ? 'Modify usage quantity and line attributes' : 'Link Finished Goods with RM/PM components'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!editingBOM && (
          <div className="mt-3 bg-blue-50/70 border border-blue-200 rounded-xl p-3 text-xs text-blue-900 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">On-The-Fly Master Data:</span> You can either select existing parts from dropdowns or toggle to <strong>+ Create New</strong> to define a brand new Finished Good or Component right here without leaving this page!
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          {/* Finished Good Section */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-blue-600" />
                Finished Good (Parent) *
              </label>
              {!editingBOM && (
                <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setFgMode('existing')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${fgMode === 'existing'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    Select Existing
                  </button>
                  <button
                    type="button"
                    onClick={() => setFgMode('new')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${fgMode === 'new'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    + Create New FG
                  </button>
                </div>
              )}
            </div>

            {fgMode === 'existing' || editingBOM ? (
              <div>
                <select
                  required
                  disabled={!!editingBOM}
                  value={formData.fg_code}
                  onChange={(e) => setFormData({ ...formData, fg_code: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono bg-white disabled:bg-slate-100"
                >
                  <option value="">-- Select Existing FG ({fgOptions.length}) --</option>
                  {fgOptions.map((fg) => (
                    <option key={fg.fg_code} value={fg.fg_code}>
                      {fg.fg_code} — {fg.fg_description}
                    </option>
                  ))}
                </select>
                {formData.fg_code && (
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {fgOptions.find((f) => f.fg_code === formData.fg_code)?.fg_description}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2 pt-1 animate-in fade-in">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      New FG Code * (Starts with 7)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 7.06496.04.0"
                      value={newFgData.fg_code}
                      onChange={(e) => setNewFgData({ ...newFgData, fg_code: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Mini Factory / Line
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MF-1 / Line-A"
                      value={newFgData.mini_factory}
                      onChange={(e) => setNewFgData({ ...newFgData, mini_factory: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    FG Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 20W-50 SYNTHETIC MOTOR OIL 5L"
                    value={newFgData.fg_description}
                    onChange={(e) => setNewFgData({ ...newFgData, fg_description: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Component Section */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-purple-600" />
                Component (Child Part) *
              </label>
              {!editingBOM && (
                <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setComponentMode('existing')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${componentMode === 'existing'
                      ? 'bg-white text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    Select Existing
                  </button>
                  <button
                    type="button"
                    onClick={() => setComponentMode('new')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${componentMode === 'new'
                      ? 'bg-white text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    + Create New Component
                  </button>
                </div>
              )}
            </div>

            {componentMode === 'existing' || editingBOM ? (
              <div>
                <select
                  required
                  disabled={!!editingBOM}
                  value={formData.component_code}
                  onChange={(e) => setFormData({ ...formData, component_code: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono bg-white disabled:bg-slate-100"
                >
                  <option value="">-- Select Existing Component ({componentOptions.length}) --</option>
                  {componentOptions.map((comp) => (
                    <option key={comp.component_code} value={comp.component_code}>
                      {comp.component_code} — {comp.component_description} ({comp.category})
                    </option>
                  ))}
                </select>
                {formData.component_code && (
                  <p className="text-xs text-slate-500 mt-1">
                    {componentOptions.find((c) => c.component_code === formData.component_code)?.component_description}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2 pt-1 animate-in fade-in">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      New Component Code * (Cannot start with 7)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1.09999.01.0 or RM-101"
                      value={newComponentData.component_code}
                      onChange={(e) => setNewComponentData({ ...newComponentData, component_code: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Category *
                    </label>
                    <div className="flex items-center gap-3 mt-1.5">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="new_comp_cat"
                          value="RM"
                          checked={newComponentData.category === 'RM'}
                          onChange={() => setNewComponentData({ ...newComponentData, category: 'RM' })}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        Raw Material (RM)
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="new_comp_cat"
                          value="PM"
                          checked={newComponentData.category === 'PM'}
                          onChange={() => setNewComponentData({ ...newComponentData, category: 'PM' })}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        Packaging (PM)
                      </label>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Component Description *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5L HDPE BLOW MOLDED CANISTER"
                    value={newComponentData.component_description}
                    onChange={(e) => setNewComponentData({ ...newComponentData, component_description: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Usage & Attributes */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity per FG *
              </label>
              <input
                type="number"
                step="0.0001"
                min="0.0001"
                required
                value={formData.qty}
                onChange={(e) => setFormData({ ...formData, qty: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UOM *
              </label>
              <select
                value={formData.uom}
                onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="PC">PC (Pieces)</option>
                <option value="SET">SET</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="MTR">MTR (Meters)</option>
                <option value="LTR">LTR (Liters)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                BOM Version
              </label>
              <input
                type="text"
                value={formData.bom_version}
                onChange={(e) => setFormData({ ...formData, bom_version: e.target.value })}
                placeholder="e.g. v1"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Component Role
              </label>
              <input
                type="text"
                value={formData.component_role}
                onChange={(e) => setFormData({ ...formData, component_role: e.target.value })}
                placeholder="e.g. PRIMARY, ALTERNATE"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Time Override (days)
              </label>
              <input
                type="number"
                min="0"
                value={formData.lead_time_days_override ?? ''}
                onChange={(e) => setFormData({ ...formData, lead_time_days_override: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="Vendor default"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="bom-is-active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <label htmlFor="bom-is-active" className="text-xs text-slate-700 font-medium">Active BOM line</label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingBOM ? 'Save Changes' : 'Create BOM Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
