import React from 'react';
import {
  FileText,
  Upload,
  Plus,
  Download,
  Search,
  Truck,
  Factory,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Info,
  X
} from 'lucide-react';
import { MB51TransactionItem, WeekDefinition, StockReportItem } from '../../types';
import { downloadMb51Template, exportMb51Csv } from './mb51Utils';
import { useMb51Report } from './useMb51Report';
import { MB51Table } from './MB51Table';
import { MB51AddModal, MB51UploadModal } from './MB51Modals';

interface MB51ReportManagerProps {
  mb51List: MB51TransactionItem[];
  onUpdateMB51: (items: MB51TransactionItem[]) => void;
  weeks: WeekDefinition[];
  selectedMonth: string;
  stockList?: StockReportItem[];
  openingStockDate?: string;
  canUpload?: boolean;
}

export const MB51ReportManager: React.FC<MB51ReportManagerProps> = ({
  mb51List,
  onUpdateMB51,
  weeks,
  selectedMonth,
  stockList = [],
  openingStockDate,
  canUpload = true
}) => {
  const s = useMb51Report({
    mb51List,
    onUpdateMB51,
    weeks,
    selectedMonth,
    stockList,
    openingStockDate
  });

  return (
    <div className="space-y-6">
      {!canUpload && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading SAP MB51 movement reports and adding/deleting transactions are restricted to Supply Planners, Demand Planners, and Administrators. All transactions remain fully visible.</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Monday Upload: SAP MB51 Movement Report</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canUpload && (
            <button
              onClick={() => s.setIsUploadModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Upload className="w-4 h-4 text-blue-600" />
              Upload MB51 CSV / Excel
            </button>
          )}
          <button
            onClick={() => exportMb51Csv(s.filteredList)}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          {canUpload && (
            <button
              onClick={() => s.setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Material Doc
            </button>
          )}
        </div>
      </div>

      {s.uploadWarnings.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-sm flex items-start gap-3 animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-semibold mb-1">Upload Completed with Warnings ({s.uploadWarnings.length}):</div>
            <ul className="list-disc pl-5 space-y-0.5 text-xs text-amber-800">
              {s.uploadWarnings.slice(0, 5).map((w, idx) => <li key={idx}>{w}</li>)}
              {s.uploadWarnings.length > 5 && <li>...and {s.uploadWarnings.length - 5} more warnings</li>}
            </ul>
          </div>
          <button
            onClick={() => s.setUploadWarnings([])}
            className="text-xs font-semibold text-amber-700 hover:text-amber-900 px-2.5 py-1 bg-amber-100 hover:bg-amber-200 rounded transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm flex items-start gap-3">
          <div className="p-2.5 bg-blue-50 rounded-lg text-blue-700 font-bold text-xs shrink-0">101 (7xxx)</div>
          <div>
            <div className="text-xs font-bold text-blue-900 uppercase">101 FG Production Receipts</div>
            <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
              {s.fgProductionQty.toLocaleString()} <span className="text-xs font-normal text-slate-500">Units</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-start gap-3">
          <div className="p-2.5 bg-emerald-50 rounded-lg text-emerald-700 font-bold text-xs shrink-0">101 (Non-7)</div>
          <div>
            <div className="text-xs font-bold text-emerald-900 uppercase">101 RM/PM Inward Receipts</div>
            <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
              {s.rmpmReceiptQty.toLocaleString()} <span className="text-xs font-normal text-slate-500">Units</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-purple-200 shadow-sm flex items-start gap-3">
          <div className="p-2.5 bg-purple-50 rounded-lg text-purple-700 font-bold text-xs shrink-0">601 Mvt</div>
          <div>
            <div className="text-xs font-bold text-purple-900 uppercase">601 Finished Good Dispatches</div>
            <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
              {s.fgDispatchQty.toLocaleString()} <span className="text-xs font-normal text-slate-500">Units</span>
            </div>
          </div>
        </div>
      </div>

      {canUpload && s.selectedIds.size > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-blue-50 border border-blue-300 p-3.5 rounded-xl text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2.5 text-blue-900 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
            <span>{s.selectedIds.size} transaction record{s.selectedIds.size > 1 ? 's' : ''} selected</span>
            <span className="text-xs text-blue-700 font-normal">(out of {s.filteredList.length} visible)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => s.setSelectedIds(new Set())}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              Deselect All
            </button>
            <button
              type="button"
              onClick={s.handleDeleteSelected}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected ({s.selectedIds.size})
            </button>
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => s.setSelectedTab('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${s.selectedTab === 'ALL' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              All Movements ({mb51List.length})
            </button>
            <button
              onClick={() => s.setSelectedTab('101_FG')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${s.selectedTab === '101_FG' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Factory className="w-3.5 h-3.5 text-blue-600" />
              101 FG Production
            </button>
            <button
              onClick={() => s.setSelectedTab('101_RMPM')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${s.selectedTab === '101_RMPM' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
              101 RM/PM Inward
            </button>
            <button
              onClick={() => s.setSelectedTab('601_DISPATCH')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${s.selectedTab === '601_DISPATCH' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Truck className="w-3.5 h-3.5 text-purple-600" />
              601 FG Dispatches
            </button>
          </div>

          <select
            value={s.selectedWeekFilter}
            onChange={(e) => s.setSelectedWeekFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-medium"
          >
            <option value="ALL">All Weeks</option>
            {s.monthWeeks.map((w) => (
              <option key={w.id} value={w.id}>{w.weekLabel}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative min-w-[280px] w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search Doc No, Part, Partner..."
              value={s.searchTerm}
              onChange={(e) => s.setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') s.setSearchTerm(''); }}
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all shadow-inner"
            />
            {s.searchTerm && (
              <button
                type="button"
                onClick={() => s.setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                title="Clear search (Esc)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {s.searchTerm.trim() && (
            <span className="hidden sm:inline-flex shrink-0 items-center px-2.5 py-1 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg">
              {s.filteredList.length} matching
            </span>
          )}
        </div>
      </div>

      <MB51Table
        filteredList={s.filteredList}
        searchTerm={s.searchTerm}
        setSearchTerm={s.setSearchTerm}
        selectAllCheckboxRef={s.selectAllCheckboxRef}
        isAllSelected={s.isAllSelected}
        onToggleSelectAll={s.handleToggleSelectAll}
        selectedIds={s.selectedIds}
        onToggleSelect={s.handleToggleSelect}
        isTxReadOnly={s.isTxReadOnly}
        canUpload={canUpload}
        onDelete={s.handleDelete}
      />

      <MB51AddModal
        isOpen={s.isAddModalOpen}
        formData={s.formData}
        setFormData={s.setFormData}
        isSubmitting={s.isSubmitting}
        onClose={() => s.setIsAddModalOpen(false)}
        onSubmit={s.handleSaveTransaction}
      />

      <MB51UploadModal
        isOpen={s.isUploadModalOpen}
        selectedFile={s.selectedFile}
        setSelectedFile={s.setSelectedFile}
        isDragging={s.isDragging}
        setIsDragging={s.setIsDragging}
        csvInput={s.csvInput}
        setCsvInput={s.setCsvInput}
        isSubmitting={s.isSubmitting}
        onDownloadTemplate={() => downloadMb51Template(selectedMonth)}
        onClose={() => { s.setIsUploadModalOpen(false); s.setSelectedFile(null); s.setCsvInput(''); }}
        onSubmit={s.handleCSVUpload}
      />
    </div>
  );
};
