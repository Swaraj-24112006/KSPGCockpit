import React from 'react';
import { Loader2, Package, X } from 'lucide-react';
import { ComponentDTO } from '../../services/componentService';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-teal-600" />
            {editingComponent ? `Edit Component: ${editingComponent.component_code}` : 'Add RM/PM Component'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Component Code *
              </label>
              <input
                type="text"
                required
                disabled={!!editingComponent}
                value={formData.component_code}
                onChange={(e) => setFormData({ ...formData, component_code: e.target.value })}
                placeholder="e.g. 100201"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <div className="text-xs text-slate-400 mt-0.5">Cannot start with '7'</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as 'RM' | 'PM' })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="RM">Raw Material (RM)</option>
                <option value="PM">Packaging Material (PM)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Component Description *
            </label>
            <input
              type="text"
              required
              value={formData.component_description}
              onChange={(e) => setFormData({ ...formData, component_description: e.target.value })}
              placeholder="e.g. Aluminum Housing Casting 6061-T6"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unit of Measure (UOM)
            </label>
            <input
              type="text"
              value={formData.uom}
              onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
              placeholder="PC / KG"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
              <span className="text-xs font-medium text-slate-700">
                Active Component in Master Schedule
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingComponent ? 'Save Changes' : 'Create Component'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
