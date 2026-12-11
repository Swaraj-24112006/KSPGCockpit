import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Plus,
  Download,
  Calendar,
  RefreshCw,
  Info
} from 'lucide-react';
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
    <div className="space-y-6">
      {!canUpload && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading monthly plans, recalculating prorated weeks, and adding/editing plan records are restricted to Demand Planners and Administrators. All production plans remain fully visible.</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Upload Monthly Plan & Weekly Distribution</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canUpload && (
            <button
              onClick={handleRecalculateAllProrated}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              title="Recalculate weekly breakdown based on active week definitions"
            >
              <RefreshCw className="w-4 h-4 text-slate-500" />
              Recalculate Weeks
            </button>
          )}
          {canUpload && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
            >
              <Upload className="w-4 h-4 text-emerald-600" />
              Upload Plan CSV / Excel
            </button>
          )}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          {canUpload && (
            <button
              onClick={() => handleOpenAddModal()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add FG Plan
            </button>
          )}
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
            <Calendar className="w-4 h-4 text-emerald-600" />
            Planning Month:
          </label>
          <MonthSelect
            value={selectedMonth}
            onChange={onSelectMonth}
            className="px-3.5 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 font-mono"
          />
          {onToday && <TodayButton onClick={onToday} />}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="text-slate-500">
            Active Week Weights ({monthWeeks.reduce((sum, w) => sum + (w.workingDays ?? w.daysCount), 0)} Working Days):
          </span>
          {monthWeeks.map((w) => {
            const totalWd = monthWeeks.reduce((sum, mw) => sum + (mw.workingDays ?? mw.daysCount), 0);
            const wDays = w.workingDays ?? w.daysCount;
            const pct = w.monthWeight !== undefined && w.monthWeight !== null ? w.monthWeight : totalWd > 0 ? Math.round((wDays / totalWd) * 1000) / 10 : 0;
            return (
              <span key={w.id} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-800 font-mono shadow-xs">
                <strong className="text-emerald-700">{w.weekLabel}</strong>: {wDays}d ({pct}%)
              </span>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Monthly FG Plan Volume</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {totalMonthlyDemand.toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-1">
            Across {filteredPlans.length} Finished Good variants
          </div>
        </div>

        {monthWeeks.slice(0, 3).map((w) => (
          <div key={w.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">{w.weekLabel} ({w.workingDays ?? w.daysCount} Working Days)</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
              {(weeklyConsolidatedTotals[w.id] || 0).toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
            </div>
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
