import React from 'react';
import { Loader2, PackageCheck, Search, Users, X } from 'lucide-react';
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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4 gap-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-amber-600 shrink-0" />
            <span className="truncate">{editingItem ? `Edit Vendor: ${editingItem.vendor_code}` : 'Add Vendor & Buyer Relationship'}</span>
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vendor Code *
              </label>
              <input
                type="text"
                required
                disabled={!!editingItem}
                value={formData.vendor_code}
                onChange={(e) => setFormData({ ...formData, vendor_code: e.target.value })}
                placeholder="e.g. V-1001"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <div className="text-xs text-slate-400 mt-0.5">Unique vendor identifier code</div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vendor Name *
              </label>
              <input
                type="text"
                required
                value={formData.vendor_name}
                onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                placeholder="e.g. Endurance Technologies Ltd"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Buyer Name *
            </label>
            <input
              type="text"
              required
              value={formData.buyer_name}
              onChange={(e) => setFormData({ ...formData, buyer_name: e.target.value })}
              placeholder="e.g. Rajesh Kumar (Buyer - Castings)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Buyer Email
              </label>
              <input
                type="email"
                value={formData.buyer_email}
                onChange={(e) => setFormData({ ...formData, buyer_email: e.target.value })}
                placeholder="e.g. rajesh.kumar@plant.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Buyer Phone
              </label>
              <input
                type="tel"
                value={formData.buyer_phone}
                onChange={(e) => setFormData({ ...formData, buyer_phone: e.target.value })}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as 'RM' | 'PM' })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              >
                <option value="RM">Raw Material (RM)</option>
                <option value="PM">Packaging Material (PM)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Time (Days) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.lead_time_days}
                onChange={(e) => setFormData({ ...formData, lead_time_days: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Active Status
              </label>
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
                />
                <span className="text-xs text-slate-700 font-medium">Active Supplier</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City / Plant Location
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="e.g. Pune, Maharashtra"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                GST No.
              </label>
              <input
                type="text"
                value={formData.gst_no}
                onChange={(e) => setFormData({ ...formData, gst_no: e.target.value.toUpperCase() })}
                placeholder="e.g. 27AAAAA0000A1Z5"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 font-mono"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <PackageCheck className="w-4 h-4 text-amber-600" />
                Supplied Part Numbers * ({formData.supplied_components.length} assigned)
              </label>
              <span className="text-xs text-slate-500">Pick from component master</span>
            </div>

            <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2 bg-white rounded-lg border border-slate-200">
              {formData.supplied_components.length === 0 ? (
                <span className="text-xs text-slate-400 italic">No parts added yet. Select or enter part codes below.</span>
              ) : (
                formData.supplied_components.map((part) => (
                  <span
                    key={part}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded text-xs font-mono font-semibold"
                  >
                    {part}
                    <button
                      type="button"
                      onClick={() => onRemoveComponent(part)}
                      className="text-amber-500 hover:text-amber-800 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search component master to add..."
                  value={componentSearchTerm}
                  onChange={(e) => setComponentSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>
              {componentSearchTerm.trim() && (
                <div className="max-h-32 overflow-y-auto bg-white border border-slate-200 rounded-md divide-y divide-slate-100 shadow-sm text-xs">
                  {filteredComponentOptions.length === 0 ? (
                    <div className="p-2 text-slate-400 text-center">No matching components in database</div>
                  ) : (
                    filteredComponentOptions.map((c) => (
                      <button
                        key={c.component_code}
                        type="button"
                        onClick={() => {
                          onAddComponent(c.component_code);
                          setComponentSearchTerm('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 hover:bg-amber-50 flex items-center justify-between"
                      >
                        <span className="font-mono font-bold text-slate-800">{c.component_code}</span>
                        <span className="text-slate-500 truncate max-w-[280px]">{c.component_description}</span>
                        <span className="text-xs text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                          + Add
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={rawComponentsInput}
                onChange={(e) => setRawComponentsInput(e.target.value)}
                placeholder="Or type comma-separated codes: 100201, 200405..."
                className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded-md font-mono"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onApplyRawComponents();
                  }
                }}
              />
              <button
                type="button"
                onClick={onApplyRawComponents}
                className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-md transition-colors"
              >
                Add Codes
              </button>
            </div>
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
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingItem ? 'Save Changes' : 'Save Relationship'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
