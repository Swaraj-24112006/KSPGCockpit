import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Plus,
  Sparkles,
  CalendarRange,
  CheckCircle2,
  Download,
  Layers,
  RefreshCw,
  XCircle,
  Info
} from 'lucide-react';
import { WeekDefinition } from '../../types';
import weekService, { dtoToFrontend } from '../../services/weekService';
import { ApiError } from '../../services/api';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { WeekDefinitionTable } from './WeekDefinitionTable';
import { WeekDefinitionFormModal } from './WeekDefinitionFormModal';

interface WeekDefinitionManagerProps {
  weeks: WeekDefinition[];
  onUpdateWeeks: (weeks: WeekDefinition[]) => void;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onToday?: () => void;
  canManage?: boolean;
}

export const WeekDefinitionManager: React.FC<WeekDefinitionManagerProps> = ({
  weeks,
  onUpdateWeeks,
  selectedMonth,
  onSelectMonth,
  onToday,
  canManage = true
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWeek, setEditingWeek] = useState<WeekDefinition | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [formMonth, setFormMonth] = useState(selectedMonth);
  const [formWeekNo, setFormWeekNo] = useState<number>(1);
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formHolidayDays, setFormHolidayDays] = useState<number>(0);
  const [formLabel, setFormLabel] = useState('');

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(t);
    }
  }, [error]);

  const fetchWeeks = useCallback(async (monthToFetch = selectedMonth) => {
    setLoading(true);
    setError(null);
    try {
      const dtoList = await weekService.list(monthToFetch);
      if (dtoList.length > 0) {
        const mapped = dtoList.map(dtoToFrontend);
        const otherWeeks = weeks.filter((w) => w.month !== monthToFetch);
        onUpdateWeeks([...otherWeeks, ...mapped]);
      }
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.status === 0 || apiErr.status === undefined) {
        // Backend not reached, keep cached prop data
      } else {
        setError(apiErr.message || 'Failed to fetch week definitions from server');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, weeks, onUpdateWeeks]);

  useEffect(() => {
    fetchWeeks(selectedMonth);
  }, [selectedMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentMonthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const totalDaysInMonthWeeks = currentMonthWeeks.reduce((sum, w) => sum + w.daysCount, 0);

  const calculateDays = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = e.getTime() - s.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays > 0 ? diffDays : 0;
  };

  const handleOpenAddModal = (existing?: WeekDefinition) => {
    if (existing) {
      setEditingWeek(existing);
      setFormMonth(existing.month);
      setFormWeekNo(existing.weekNo);
      setFormStartDate(existing.startDate);
      setFormEndDate(existing.endDate);
      setFormHolidayDays(existing.holidayDays || 0);
      setFormLabel(existing.weekLabel);
    } else {
      setEditingWeek(null);
      setFormMonth(selectedMonth);
      const nextNo = currentMonthWeeks.length + 1;
      setFormWeekNo(nextNo);
      setFormStartDate(`${selectedMonth}-01`);
      setFormEndDate(`${selectedMonth}-07`);
      setFormHolidayDays(0);
      setFormLabel(`Week ${nextNo}`);
    }
    setIsAddModalOpen(true);
  };

  const handleSaveWeek = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStartDate || !formEndDate) {
      setError('Please enter start and end dates');
      return;
    }

    const daysCount = calculateDays(formStartDate, formEndDate);
    if (daysCount <= 0) {
      setError('End date must be on or after start date');
      return;
    }

    const label =
      formLabel.trim() ||
      `Week ${formWeekNo} (${formStartDate.slice(8)}-${formEndDate.slice(8)} ${new Date(
        formStartDate
      ).toLocaleString('default', { month: 'short' })})`;

    setSaving(true);
    setError(null);
    try {
      if (editingWeek) {
        await weekService.update(editingWeek.id, {
          month: formMonth,
          week_no: formWeekNo,
          week_label: label,
          start_date: formStartDate,
          end_date: formEndDate,
          holiday_days: formHolidayDays
        });
        setSuccessMsg(`Week ${formWeekNo} updated successfully.`);
      } else {
        await weekService.create({
          month: formMonth,
          week_no: formWeekNo,
          week_label: label,
          start_date: formStartDate,
          end_date: formEndDate,
          holiday_days: formHolidayDays
        });
        setSuccessMsg(`Week ${formWeekNo} created successfully.`);
      }
      setIsAddModalOpen(false);
      await fetchWeeks(formMonth);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to save week definition');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWeek = async (id: string) => {
    if (!window.confirm('Delete this week definition?')) return;
    setSaving(true);
    setError(null);
    try {
      await weekService.delete(id);
      setSuccessMsg('Week definition deleted successfully.');
      await fetchWeeks(selectedMonth);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to delete week definition');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePromptStandard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await weekService.autoGenerate({ month: selectedMonth, overwrite: true });
      const mapped = res.results.map(dtoToFrontend);
      const otherWeeks = weeks.filter((w) => w.month !== selectedMonth);
      onUpdateWeeks([...otherWeeks, ...mapped]);
      setSuccessMsg(`Standard 4-week split auto-generated for ${selectedMonth}.`);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to auto-generate standard weeks');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFullYear = async () => {
    const year = selectedMonth.split('-')[0] || String(new Date().getFullYear());
    if (!window.confirm(`Auto-generate standard 4-week splits for all 12 months of year ${year}?`)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await weekService.autoGenerate({ year, overwrite: true });
      const mapped = res.results.map(dtoToFrontend);
      onUpdateWeeks(mapped);
      setSuccessMsg(`Successfully generated 48 week buckets for full year ${year}!`);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to auto-generate full year weeks');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      await weekService.downloadWeeksCSV(selectedMonth);
      return;
    } catch (err) {
      console.warn('Backend weeks CSV export failed, falling back to client CSV generation:', err);
    }

    const headers = ['Month', 'Week Number', 'Week Label', 'Start Date', 'End Date', 'Days Count', 'Working Days', 'Month Weight %'];
    const rows = weeks.map((w) => {
      const monthWeeks = weeks.filter((mw) => mw.month === w.month);
      const totalMonthWorkingDays = monthWeeks.reduce((sum, mw) => sum + (mw.workingDays ?? mw.daysCount), 0);
      const mWeight =
        w.monthWeight !== undefined && w.monthWeight !== null
          ? w.monthWeight
          : totalMonthWorkingDays > 0
            ? Math.round(((w.workingDays ?? w.daysCount) / totalMonthWorkingDays) * 1000) / 10
            : 0;

      return [`"${w.month}"`, w.weekNo, `"${w.weekLabel}"`, `"${w.startDate}"`, `"${w.endDate}"`, w.daysCount, w.workingDays || w.daysCount, mWeight];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Week_Definitions_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  void saving;

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 animate-in fade-in">
          <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600"><XCircle className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {!canManage && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Configuring week calendars and auto-generating week buckets are restricted to Demand Planners and Administrators. Defined weeks remain fully visible for planning.</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Define Week Calendar (Week No.)</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => fetchWeeks(selectedMonth)}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
            title="Refresh from server"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            Refresh
          </button>
          {canManage && (
            <button
              onClick={handleGenerateFullYear}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors disabled:opacity-50"
              title="Generate standard week buckets for all 12 months"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Define Full Year
            </button>
          )}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          {canManage && (
            <button
              onClick={() => handleOpenAddModal()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Custom Week
            </button>
          )}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
            <Calendar className="w-4 h-4 text-indigo-600" />
            Active Planning Month:
          </label>
          <MonthSelect
            value={selectedMonth}
            onChange={onSelectMonth}
            className="px-3.5 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-slate-50 text-slate-900 focus:ring-2 focus:ring-indigo-500 font-mono"
          />
          {onToday && <TodayButton onClick={onToday} />}
        </div>

        {canManage && (
          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <button
              onClick={handleGeneratePromptStandard}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Auto-Apply Month Pattern (01-09 W1, 10-16 W2, 17-23 W3, 24-31 W4)
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Defined Weeks</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {currentMonthWeeks.length} Weeks
          </div>
          <div className="text-xs text-indigo-600 font-semibold mt-1">
            For {new Date(`${selectedMonth}-01`).toLocaleString('default', { month: 'long', year: 'numeric' })}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Days Covered</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {totalDaysInMonthWeeks} Days
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Working Days</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {currentMonthWeeks.reduce((sum, w) => sum + (w.workingDays || w.daysCount), 0)} Days
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Calendar Status</div>
            <div className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Calendar Configured
            </div>
          </div>
        </div>
      </div>

      <WeekDefinitionTable
        selectedMonth={selectedMonth}
        currentMonthWeeks={currentMonthWeeks}
        canManage={canManage}
        onEdit={handleOpenAddModal}
        onDelete={handleDeleteWeek}
      />

      <WeekDefinitionFormModal
        isOpen={isAddModalOpen}
        editingWeek={editingWeek}
        formMonth={formMonth}
        setFormMonth={setFormMonth}
        formWeekNo={formWeekNo}
        setFormWeekNo={setFormWeekNo}
        formStartDate={formStartDate}
        setFormStartDate={setFormStartDate}
        formEndDate={formEndDate}
        setFormEndDate={setFormEndDate}
        formHolidayDays={formHolidayDays}
        setFormHolidayDays={setFormHolidayDays}
        formLabel={formLabel}
        setFormLabel={setFormLabel}
        calculateDays={calculateDays}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleSaveWeek}
      />
    </div>
  );
};
