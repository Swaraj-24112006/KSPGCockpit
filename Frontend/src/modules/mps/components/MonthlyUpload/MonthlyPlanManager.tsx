import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Plus,
  Download,
  Calendar,
  RefreshCw
} from 'lucide-react';
import { Banner, Button, Card, Stat } from '../../../../ui';
import { MonthlyPlanItem, WeekDefinition, BOMItem } from '../../types';
import { calculateProratedWeeklyBreakdown } from '../../data/sapInitialData';
import { monthlyPlanService } from '../../services/monthlyPlanService';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { MonthlyPlanTable } from './MonthlyPlanTable';
import { MonthlyPlanAddModal, MonthlyPlanUploadModal } from './MonthlyPlanModals';

interface MonthlyPlanManagerProps {
  monthlyPlans: MonthlyPlanItem[];
  onUpdateMonthlyPlans: (plans: MonthlyPlanItem[]) => void;
  weeks: WeekDefinition[];
  boms: BOMItem[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onToday?: () => void;
  canUpload?: boolean;
}

export const MonthlyPlanManager: React.FC<MonthlyPlanManagerProps> = ({
  monthlyPlans,
  onUpdateMonthlyPlans,
  weeks,
  boms,
  selectedMonth,
  onSelectMonth,
  onToday,
  canUpload = true
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MonthlyPlanItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [formData, setFormData] = useState<Partial<MonthlyPlanItem>>({
    fgCode: '',
    fgDescription: '',
    customerName: '',
    monthlyTarget: 5000,
    uom: 'PC',
    customNotes: ''
  });

  const [csvInput, setCsvInput] = useState('');

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const totalMonthDays = monthWeeks.reduce((sum, w) => sum + w.daysCount, 0);

  const fgOptions: { code: string; desc: string }[] = Array.from(
    new Map<string, { code: string; desc: string }>(
      boms.map((b) => [b.fgCode, { code: b.fgCode, desc: b.fgDescription }])
    ).values()
  );

  React.useEffect(() => {
    let isMounted = true;
    monthlyPlanService.getMonthlyPlans(selectedMonth)
      .then((plans) => {
        if (isMounted && plans.length > 0) {
          const otherMonths = monthlyPlans.filter((p) => p.month !== selectedMonth);
          onUpdateMonthlyPlans([...otherMonths, ...plans]);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch monthly plans from backend:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedMonth]);

  const currentMonthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);

  const filteredPlans = currentMonthPlans.filter((p) => {
    return (
      p.fgCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.fgDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.customerName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalMonthlyDemand = filteredPlans.reduce((sum, p) => sum + p.monthlyTarget, 0);
  const weeklyConsolidatedTotals: Record<string, number> = {};
  monthWeeks.forEach((w) => {
    weeklyConsolidatedTotals[w.id] = filteredPlans.reduce(
      (sum, p) => sum + (p.weeklyBreakdown[w.id] || 0),
      0
    );
  });

  const handleOpenAddModal = (existing?: MonthlyPlanItem) => {
    if (existing) {
      setEditingPlan(existing);
      setFormData(existing);
    } else {
      setEditingPlan(null);
      const firstFG = fgOptions[0] || { code: '7.06496.03.0', desc: 'Vacuum Pump Panther 2.0L' };
      setFormData({
        fgCode: firstFG.code,
        fgDescription: firstFG.desc,
        customerName: '',
        monthlyTarget: 5000,
        uom: 'PC',
        customNotes: ''
      });
    }
    setIsAddModalOpen(true);
  };

  const handleFGSelectChange = (code: string) => {
    const found = fgOptions.find((f) => f.code === code);
    setFormData({
      ...formData,
      fgCode: code,
      fgDescription: found ? found.desc : formData.fgDescription
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fgCode || !formData.monthlyTarget) {
      alert('Please select FG code and enter monthly target.');
      return;
    }

    const targetQty = Number(formData.monthlyTarget) || 0;
    setIsSaving(true);

    try {
      if (editingPlan) {
        let savedPlan: MonthlyPlanItem;
        try {
          savedPlan = await monthlyPlanService.updateMonthlyPlan(editingPlan.id, {
            monthly_target: targetQty,
            customer_name: formData.customerName,
            custom_notes: formData.customNotes,
            uom: formData.uom
          });
        } catch {
          const weeklyBreakdown = calculateProratedWeeklyBreakdown(targetQty, monthWeeks);
          savedPlan = {
            ...editingPlan,
            ...formData,
            monthlyTarget: targetQty,
            weeklyBreakdown
          } as MonthlyPlanItem;
        }

        const updated = monthlyPlans.map((p) => (p.id === editingPlan.id ? savedPlan : p));
        onUpdateMonthlyPlans(updated);
      } else {
        let newPlan: MonthlyPlanItem;
        try {
          newPlan = await monthlyPlanService.createMonthlyPlan({
            fg_code: formData.fgCode,
            month: selectedMonth,
            monthly_target: targetQty,
            customer_name: formData.customerName,
            custom_notes: formData.customNotes,
            uom: formData.uom || 'PC'
          });
        } catch (apiErr: any) {
          alert(apiErr?.message || 'Failed to save monthly plan on server');
          setIsSaving(false);
          return;
        }

        onUpdateMonthlyPlans([...monthlyPlans, newPlan]);
      }
      setIsAddModalOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Error saving monthly plan');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRecalculateAllProrated = async () => {
    setIsSaving(true);
    try {
      const res = await monthlyPlanService.recalculateProrated(selectedMonth);
      const refreshed = await monthlyPlanService.getMonthlyPlans(selectedMonth);
      if (refreshed.length > 0) {
        const otherMonths = monthlyPlans.filter((p) => p.month !== selectedMonth);
        onUpdateMonthlyPlans([...otherMonths, ...refreshed]);
      }
      alert(`Successfully recalculated ${res.updated_count} plan(s) for ${selectedMonth} based on active week weights.`);
      return;
    } catch (err: any) {
      console.warn('Backend recalculate failed, falling back to client-side:', err);
    } finally {
      setIsSaving(false);
    }

    if (monthWeeks.length === 0) {
      alert('Please define weeks for this month first under "Define Week No."');
      return;
    }
    const updated = monthlyPlans.map((p) => {
      if (p.month === selectedMonth) {
        return { ...p, weeklyBreakdown: calculateProratedWeeklyBreakdown(p.monthlyTarget, monthWeeks) };
      }
      return p;
    });
    onUpdateMonthlyPlans(updated);
  };

  const handleDeletePlan = async (id: string) => {
    if (window.confirm('Delete this FG monthly plan?')) {
      try {
        await monthlyPlanService.deleteMonthlyPlan(id).catch(() => {});
      } finally {
        onUpdateMonthlyPlans(monthlyPlans.filter((p) => p.id !== id));
      }
    }
  };

  const handleDownloadTemplate = () => {
    const csvContent =
      'FG Code,FG Description,Customer Name,Monthly Target,UOM,Notes\n' +
      '7.06496.03.0,Vacuum Pump Panther 2.0L,Tata Motors PV & EV,10000,PC,Harrier & Safari schedule\n' +
      '7.09629.01.0,FAM B Tandem Vacuum Pump,Mahindra & Mahindra Auto,8000,PC,Scorpio-N / XUV700 ramp-up\n' +
      '7.02551.11.0,Variable Flow Oil Pump (Gen 3),Hyundai Motor India,6200,PC,1.5L Turbo TGDi program\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Monthly_Plan_Template_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !csvInput.trim()) {
      alert('Please select a file (.csv, .xlsx, .txt) or paste data into the text box.');
      return;
    }
    if (monthWeeks.length === 0) {
      alert(`No week definitions exist for ${selectedMonth}. Please generate weeks under "Define Week No." first.`);
      return;
    }

    setIsUploading(true);
    try {
      const payload = selectedFile || csvInput;
      const resp = await monthlyPlanService.uploadMonthlyPlan(selectedMonth, payload);

      const refreshedPlans = await monthlyPlanService.getMonthlyPlans(selectedMonth);
      if (refreshedPlans.length > 0) {
        const otherMonths = monthlyPlans.filter((p) => p.month !== selectedMonth);
        onUpdateMonthlyPlans([...otherMonths, ...refreshedPlans]);
      }

      alert(
        `Monthly Plan upload complete for ${selectedMonth}!\n` +
          `• Successfully Imported: ${resp.imported_rows} plan(s)\n` +
          `• Skipped / Errors: ${resp.error_rows}` +
          (resp.errors && resp.errors.length > 0
            ? `\n\nDetails:\n` + resp.errors.map((err) => `Row ${err.row_index}: ${err.reason}`).slice(0, 5).join('\n')
            : '')
      );
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setCsvInput('');
    } catch (err: any) {
      alert(err?.message || 'Failed to upload monthly plan.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      await monthlyPlanService.downloadMonthlyPlanCSV(selectedMonth);
      return;
    } catch (err) {
      console.warn('Backend CSV export failed, falling back to client CSV generation:', err);
    }

    const headers = ['FG Code', 'FG Description', 'Customer Name', 'Month', 'Monthly Target', ...monthWeeks.map((w) => `${w.weekLabel} (${w.daysCount}d)`), 'UOM'];
    const rows = filteredPlans.map((p) => [
      `"${p.fgCode}"`,
      `"${p.fgDescription}"`,
      `"${p.customerName || ''}"`,
      `"${p.month}"`,
      p.monthlyTarget,
      ...monthWeeks.map((w) => p.weeklyBreakdown[w.id] || 0),
      `"${p.uom}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Monthly_Plan_Weekly_Consolidation_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  void isSaving;

  return (
    <div className="space-y-4">
      {!canUpload && (
        <Banner tone="info" title="Read-only view">
          Uploading monthly plans, recalculating prorated weeks, and adding or editing plan records are restricted to demand planners and administrators.
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Upload Monthly Plan &amp; Weekly Distribution</h2>
              <p className="text-xs text-ink-muted">Customer demand distribution prorated across active month working days</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUpload && (
              <Button
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                onClick={handleRecalculateAllProrated}
                title="Recalculate weekly breakdown based on active week definitions"
              >
                Recalculate weeks
              </Button>
            )}
            {canUpload && (
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={() => setIsUploadModalOpen(true)}
              >
                Upload plan CSV / Excel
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
            {canUpload && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenAddModal()}
              >
                Add FG plan
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card className="bg-sunken/40">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <span className="text-sm font-medium text-ink flex items-center gap-1.5 whitespace-nowrap">
              <Calendar className="w-4 h-4 text-brand" />
              Planning month:
            </span>
            <MonthSelect
              value={selectedMonth}
              onChange={onSelectMonth}
              className="w-auto font-medium"
            />
            {onToday && <TodayButton onClick={onToday} />}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span>
              Active week weights ({monthWeeks.reduce((sum, w) => sum + (w.workingDays ?? w.daysCount), 0)} working days):
            </span>
            {monthWeeks.map((w) => {
              const totalWd = monthWeeks.reduce((sum, mw) => sum + (mw.workingDays ?? mw.daysCount), 0);
              const wDays = w.workingDays ?? w.daysCount;
              const pct = w.monthWeight !== undefined && w.monthWeight !== null ? w.monthWeight : totalWd > 0 ? Math.round((wDays / totalWd) * 1000) / 10 : 0;
              return (
                <span key={w.id} className="px-2.5 py-1 bg-surface border border-line rounded-md text-ink tabular-nums">
                  <strong className="text-brand-ink font-semibold">{w.weekLabel}</strong>: {wDays}d ({pct}%)
                </span>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat
          label="Monthly FG plan volume"
          value={totalMonthlyDemand.toLocaleString()}
          hint={`Across ${filteredPlans.length} finished good variants`}
        />

        {monthWeeks.slice(0, 3).map((w) => (
          <div key={w.id}>
            <Stat
              label={`${w.weekLabel} (${w.workingDays ?? w.daysCount} working days)`}
              value={(weeklyConsolidatedTotals[w.id] || 0).toLocaleString()}
              hint="Units"
            />
          </div>
        ))}
      </div>

      <MonthlyPlanTable
        selectedMonth={selectedMonth}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        filteredPlans={filteredPlans}
        monthWeeks={monthWeeks}
        totalMonthlyDemand={totalMonthlyDemand}
        weeklyConsolidatedTotals={weeklyConsolidatedTotals}
        canUpload={canUpload}
        onEdit={handleOpenAddModal}
        onDelete={handleDeletePlan}
      />

      <MonthlyPlanAddModal
        isOpen={isAddModalOpen}
        editingPlan={editingPlan}
        formData={formData}
        setFormData={setFormData}
        fgOptions={fgOptions}
        monthWeeks={monthWeeks}
        totalMonthDays={totalMonthDays}
        onFGSelectChange={handleFGSelectChange}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleSavePlan}
      />

      <MonthlyPlanUploadModal
        isOpen={isUploadModalOpen}
        selectedMonth={selectedMonth}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        csvInput={csvInput}
        setCsvInput={setCsvInput}
        isUploading={isUploading}
        onDownloadTemplate={handleDownloadTemplate}
        onClose={() => { setIsUploadModalOpen(false); setSelectedFile(null); setCsvInput(''); }}
        onSubmit={handleCSVUpload}
      />
    </div>
  );
};
