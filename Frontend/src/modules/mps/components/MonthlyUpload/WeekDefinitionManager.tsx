import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Plus,
  CalendarRange,
  Download,
  Layers,
  RefreshCw
} from 'lucide-react';
import { Badge, Banner, Button, Card, Stat } from '../../../../ui';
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
    <div className="space-y-4">
      {successMsg && (
        <Banner tone="ok">{successMsg}</Banner>
      )}
      {error && (
        <Banner
          tone="danger"
          action={
            <Button variant="ghost" size="sm" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {!canManage && (
        <Banner tone="info" title="Read-only view">
          Configuring week calendars and auto-generating week buckets are restricted to demand planners and administrators.
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CalendarRange className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Define Week Calendar (Week No.)</h2>
              <p className="text-xs text-ink-muted">Calendar buckets and working days used for monthly target proration</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={() => fetchWeeks(selectedMonth)}
              title="Refresh from server"
            >
              Refresh
            </Button>
            {canManage && (
              <Button
                variant="secondary"
                size="sm"
                icon={CalendarRange}
                disabled={loading}
                onClick={handleGenerateFullYear}
                title="Generate standard week buckets for all 12 months"
              >
                Define full year
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleExportCSV}
            >
              Export CSV
            </Button>
            {canManage && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenAddModal()}
              >
                Add custom week
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <span className="text-sm font-medium text-ink flex items-center gap-1.5 whitespace-nowrap">
              <Calendar className="w-4 h-4 text-brand" />
              Active planning month:
            </span>
            <MonthSelect
              value={selectedMonth}
              onChange={onSelectMonth}
              className="w-auto font-medium"
            />
            {onToday && <TodayButton onClick={onToday} />}
          </div>

          {canManage && (
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <Button
                variant="secondary"
                size="sm"
                icon={Layers}
                onClick={handleGeneratePromptStandard}
              >
                Auto-apply month pattern (01-09 W1, 10-16 W2, 17-23 W3, 24-31 W4)
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat
          label="Defined weeks"
          value={`${currentMonthWeeks.length} weeks`}
          hint={`For ${new Date(`${selectedMonth}-01`).toLocaleString('default', { month: 'long', year: 'numeric' })}`}
        />

        <Stat
          label="Total days covered"
          value={`${totalDaysInMonthWeeks} days`}
        />

        <Stat
          label="Total working days"
          value={`${currentMonthWeeks.reduce((sum, w) => sum + (w.workingDays || w.daysCount), 0)} days`}
        />

        <Card>
          <div className="text-xs text-ink-muted font-medium">Calendar status</div>
          <div className="mt-2">
            <Badge tone="ok" dot>Calendar configured</Badge>
          </div>
        </Card>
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
