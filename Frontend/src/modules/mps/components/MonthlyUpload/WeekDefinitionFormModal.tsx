import React from 'react';
import { CalendarRange } from 'lucide-react';
import { WeekDefinition } from '../../types';

interface WeekDefinitionFormModalProps {
  isOpen: boolean;
  editingWeek: WeekDefinition | null;
  formMonth: string;
  setFormMonth: (m: string) => void;
  formWeekNo: number;
  setFormWeekNo: (n: number) => void;
  formStartDate: string;
  setFormStartDate: (d: string) => void;
  formEndDate: string;
  setFormEndDate: (d: string) => void;
  formHolidayDays: number;
  setFormHolidayDays: (d: number) => void;
  formLabel: string;
  setFormLabel: (l: string) => void;
  calculateDays: (s: string, e: string) => number;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const WeekDefinitionFormModal: React.FC<WeekDefinitionFormModalProps> = ({
  isOpen,
  editingWeek,
  formMonth,
  setFormMonth,
  formWeekNo,
  setFormWeekNo,
  formStartDate,
  setFormStartDate,
  formEndDate,
  setFormEndDate,
  formHolidayDays,
  setFormHolidayDays,
  formLabel,
  setFormLabel,
  calculateDays,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <CalendarRange className="w-5 h-5 text-indigo-600" />
          {editingWeek ? 'Edit Week Definition' : 'Add Custom Week Definition'}
        </h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Planning Month *
              </label>
              <input
                type="month"
                required
                value={formMonth}
                onChange={(e) => setFormMonth(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Week Number *
              </label>
              <input
                type="number"
                min="1"
                max="53"
                required
                value={formWeekNo}
                onChange={(e) => setFormWeekNo(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date *
              </label>
              <input
                type="date"
                required
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Holiday/Off Days *
            </label>
            <input
              type="number"
              min="0"
              required
              value={formHolidayDays}
              onChange={(e) => setFormHolidayDays(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Week Label (Optional)
            </label>
            <input
              type="text"
              value={formLabel}
              onChange={(e) => setFormLabel(e.target.value)}
              placeholder="e.g. Week 1 (01-09 Aug)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {formStartDate && formEndDate && (
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
              <span>Calculated Duration:</span>
              <span className="font-bold text-slate-900 font-mono">
                {calculateDays(formStartDate, formEndDate)} Total Days
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
            >
              {editingWeek ? 'Save Changes' : 'Add Week Bucket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
