import React from 'react';
import {
  Upload,
  Plus,
  Download,
  Search,
  AlertTriangle,
  CheckCircle2,
  Boxes,
  Trash2,
  Info,
  X,
  Calendar
} from 'lucide-react';
import { StockReportItem } from '../../types';
import { todayISO } from '../../utils/dateContext';
import { downloadStockTemplate, exportStockCsv } from './stockReportUtils';
import { useStockReport } from './useStockReport';
import { StockReportTable } from './StockReportTable';
import { StockAddModal, StockUploadModal } from './StockReportModals';

interface StockReportManagerProps {
  stockList: StockReportItem[];
  onUpdateStock: (items: StockReportItem[]) => void;
  openingStockDate?: string;
  onUpdateOpeningStockDate?: (date: string) => void;
  globalSearchTerm?: string;
  canUpload?: boolean;
}

export const StockReportManager: React.FC<StockReportManagerProps> = ({
  stockList,
  onUpdateStock,
  openingStockDate = todayISO(),
  onUpdateOpeningStockDate,
  globalSearchTerm = '',
  canUpload = true
}) => {
  const s = useStockReport({
    stockList,
    onUpdateStock,
    openingStockDate,
    onUpdateOpeningStockDate,
    globalSearchTerm
  });

  return (
    <div className="space-y-6">
      {!canUpload && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading SAP MB52 stock balances and modifying inventory items are restricted to Supply Planners, Demand Planners, and Administrators. All stock balances remain fully visible.</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">Monday Upload: Stock Report (SAP MB52)</h1>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-lg text-xs font-semibold">
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                <span>Opening Stock As Of:</span>
                {canUpload ? (
                  <input
                    type="date"
                    value={openingStockDate}
                    onChange={(e) => onUpdateOpeningStockDate?.(e.target.value)}
                    className="bg-white border border-teal-300 rounded px-1.5 py-0.5 text-xs font-mono font-bold text-teal-900 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer"
                    title="Click to change baseline opening stock date for all calculations"
                  />
                ) : (
                  <span className="font-mono font-bold text-teal-900">{openingStockDate}</span>
                )}
              </div>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Current on-hand unrestricted inventory balances. Calculations across Weekly MRP, Monday Review & Shortages roll forward from this baseline date.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canUpload && (
            <button
              onClick={() => { s.setUploadStockDate(openingStockDate || todayISO()); s.setIsUploadModalOpen(true); }}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors shadow-sm"
            >
              <Upload className="w-4 h-4 text-teal-600" />
              Upload Stock CSV / Excel
            </button>
          )}
          <button
            onClick={() => exportStockCsv(s.filteredStocks, openingStockDate)}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          {canUpload && (
            <button
              onClick={() => s.handleOpenAddModal()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Stock Item
            </button>
          )}
        </div>
      </div>

      {s.uploadWarnings.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-sm flex items-start gap-3 animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-semibold mb-1">Stock Upload Notices ({s.uploadWarnings.length}):</div>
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Finished Goods (FG) Stock</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {s.totalFGStock.toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
          </div>
          <div className="text-xs text-blue-600 font-semibold mt-1">Part prefix starting with '7'</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Raw Materials (RM) Stock</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {s.totalRMStock.toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">On-hand usable stock</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Packaging Materials (PM)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">
            {s.totalPMStock.toLocaleString()} <span className="text-xs text-slate-500 font-normal">Units</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Liner bags, cartons & boxes</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Below Safety Stock</div>
          <div className="text-2xl font-bold text-amber-600 mt-1 font-mono">{s.lowStockCount} Materials</div>
          <div className="text-xs text-slate-500 mt-1">Requires buyer replenishment</div>
        </div>
      </div>

      {canUpload && s.selectedIds.size > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-teal-50 border border-teal-300 p-3.5 rounded-xl text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2.5 text-teal-900 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-teal-600" />
            <span>{s.selectedIds.size} stock record{s.selectedIds.size > 1 ? 's' : ''} selected</span>
            <span className="text-xs text-teal-700 font-normal">(out of {s.filteredStocks.length} visible)</span>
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
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {([
            ['ALL', `All Inventory (${stockList.length})`, 'text-teal-700'],
            ['FG', 'Finished Goods (FG)', 'text-blue-700'],
            ['RM', 'Raw Materials (RM)', 'text-emerald-700'],
            ['PM', 'Packaging (PM)', 'text-purple-700']
          ] as const).map(([key, label, activeColor]) => (
            <button
              key={key}
              onClick={() => s.setTypeFilter(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                s.typeFilter === key ? `bg-white ${activeColor} shadow-sm` : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative min-w-[280px] w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search part number, description, SLOC..."
              value={s.searchTerm}
              onChange={(e) => s.setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') s.setSearchTerm(''); }}
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all shadow-inner"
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
            <span className="hidden sm:inline-flex shrink-0 items-center px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
              {s.filteredStocks.length} matching
            </span>
          )}
        </div>
      </div>

      <StockReportTable
        filteredStocks={s.filteredStocks}
        searchTerm={s.searchTerm}
        setSearchTerm={s.setSearchTerm}
        selectAllCheckboxRef={s.selectAllCheckboxRef}
        isAllSelected={s.isAllSelected}
        onToggleSelectAll={s.handleToggleSelectAll}
        selectedIds={s.selectedIds}
        onToggleSelect={s.handleToggleSelect}
        isItemReadOnly={s.isItemReadOnly}
        openingStockDate={openingStockDate}
        canUpload={canUpload}
        onEdit={s.handleOpenAddModal}
        onDelete={s.handleDelete}
      />

      <StockAddModal
        isOpen={s.isAddModalOpen}
        editingItem={s.editingItem}
        formData={s.formData}
        setFormData={s.setFormData}
        openingStockDate={openingStockDate}
        onClose={() => s.setIsAddModalOpen(false)}
        onSubmit={s.handleSave}
      />

      <StockUploadModal
        isOpen={s.isUploadModalOpen}
        uploadStockDate={s.uploadStockDate}
        setUploadStockDate={s.setUploadStockDate}
        uploadMode={s.uploadMode}
        setUploadMode={s.setUploadMode}
        selectedFile={s.selectedFile}
        setSelectedFile={s.setSelectedFile}
        isDragging={s.isDragging}
        setIsDragging={s.setIsDragging}
        csvInput={s.csvInput}
        setCsvInput={s.setCsvInput}
        isSubmitting={s.isSubmitting}
        onDownloadTemplate={downloadStockTemplate}
        onClose={() => { s.setIsUploadModalOpen(false); s.setSelectedFile(null); s.setCsvInput(''); }}
        onSubmit={s.handleCSVUpload}
      />
    </div>
  );
};
