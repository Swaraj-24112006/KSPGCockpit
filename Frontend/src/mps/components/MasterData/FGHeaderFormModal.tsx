import React from 'react';
import { Boxes, Loader2, X } from 'lucide-react';
import { FGHeaderDTO } from '../../services/fgHeaderService';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-blue-600" />
            {editingHeader ? `Edit FG Header: ${editingHeader.fg_code}` : 'Add Finished Good (FG Header)'}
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
                FG Code * (Prefix 7)
              </label>
              <input
                type="text"
                required
                disabled={!!editingHeader}
                value={formData.fg_code}
                onChange={(e) => setFormData({ ...formData, fg_code: e.target.value })}
                placeholder="700101"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <div className="text-xs text-slate-400 mt-0.5">Must start with '7'</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Active BOM Version *
              </label>
              <input
                type="text"
                required
                value={formData.active_bom_version}
                onChange={(e) => setFormData({ ...formData, active_bom_version: e.target.value })}
                placeholder="v1"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
              />
              {editingHeader && formData.active_bom_version !== editingHeader.active_bom_version && (
                <div className="text-xs text-amber-600 font-medium mt-0.5">
                  ⚠️ Changing BOM version alters MRP calculations
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              FG Description *
            </label>
            <input
              type="text"
              required
              value={formData.fg_description}
              onChange={(e) => setFormData({ ...formData, fg_description: e.target.value })}
              placeholder="e.g. Brake Caliper Assembly Front LH"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
              placeholder="PC / SET"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span className="text-xs font-medium text-slate-700">
                Finished Good is Active in Master Schedule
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
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingHeader ? 'Save Changes' : 'Create FG Header'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
