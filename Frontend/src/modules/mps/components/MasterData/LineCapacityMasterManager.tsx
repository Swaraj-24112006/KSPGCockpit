import React from 'react';
import {
  Gauge,
  Plus,
  Search,
  Download,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
  X,
  Lock
} from 'lucide-react';
import { LineCapacityConfigState, LineCapacityMasterItem } from '../../types';
import { useLineCapacityMaster } from './useLineCapacityMaster';
import { LineCapacityConfigAndStrip } from './LineCapacityConfigAndStrip';
import { LineCapacityTable } from './LineCapacityTable';
import { LineCapacityAddModal, LineCapacityUploadModal } from './LineCapacityAddAndUploadModals';

interface LineCapacityMasterManagerProps {
  capacityMasters?: LineCapacityMasterItem[];
  onUpdateCapacityMasters?: (items: LineCapacityMasterItem[]) => void;
  capacityConfig?: LineCapacityConfigState;
  onUpdateCapacityConfig?: (cfg: LineCapacityConfigState) => void;
  canManage?: boolean;
}

export const LineCapacityMasterManager: React.FC<LineCapacityMasterManagerProps> = ({
  onUpdateCapacityMasters,
  capacityConfig,
  onUpdateCapacityConfig,
  canManage = true
}) => {
  const m = useLineCapacityMaster({
    onUpdateCapacityMasters,
    capacityConfig,
    onUpdateCapacityConfig,
    canManage
  });

  return (
    <div className="space-y-5">
      {m.successMsg && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{m.successMsg}</span>
          </div>
          <button onClick={() => m.setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {m.error && (
        <div className="flex items-center justify-between bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{m.error}</span>
          </div>
          <button onClick={() => m.setError(null)} className="text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!canManage && (
        <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl text-xs font-medium">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Read-only view: switch to the <strong>Production &amp; Shop Floor</strong> persona to edit FG rates, per-line efficiencies, shift settings, or upload CSVs.
          </span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Gauge className="w-6 h-6 text-emerald-600" />
            Line Capacity Master
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure FG output/hr rates and efficiency %. Lines &amp; mini-factories are synced from BOM FG Headers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              m.fetchRates(m.currentPage);
              m.fetchAllAndSync();
              m.fetchConfig();
            }}
            disabled={m.loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${m.loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            id="download-capacity-template"
            onClick={m.handleDownloadTemplate}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Template
          </button>

          <button
            id="export-capacity-csv"
            onClick={m.handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>

          {canManage && (
            <button
              id="upload-capacity-csv"
              onClick={() => {
                m.setUploadFile(null);
                m.setUploadResult(null);
                m.setIsUploadModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-emerald-600" />
              Upload CSV
            </button>
          )}

          {canManage && (
            <button
              id="add-capacity-rate-btn"
              onClick={() => m.setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add FG Rate
            </button>
          )}
        </div>
      </div>

      <LineCapacityConfigAndStrip
        canManage={canManage}
        defaultEffPctInput={m.defaultEffPctInput}
        setDefaultEffPctInput={m.setDefaultEffPctInput}
        hoursPerShiftInput={m.hoursPerShiftInput}
        setHoursPerShiftInput={m.setHoursPerShiftInput}
        shiftsPerDayInput={m.shiftsPerDayInput}
        setShiftsPerDayInput={m.setShiftsPerDayInput}
        savingConfig={m.savingConfig}
        onSaveGlobalConfig={m.handleSaveGlobalConfig}
        lineSummaries={m.lineSummaries}
        lineFilter={m.lineFilter}
        setLineFilter={m.setLineFilter}
        lineEfficiencyInputs={m.lineEfficiencyInputs}
        setLineEfficiencyInputs={m.setLineEfficiencyInputs}
        applyingLine={m.applyingLine}
        onApplyLineEfficiency={m.handleApplyLineEfficiency}
      />

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="capacity-search-input"
              type="text"
              placeholder="Search FG code, description, line, mini-factory..."
              value={m.searchTerm}
              onChange={(e) => m.setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            id="capacity-line-filter"
            value={m.lineFilter}
            onChange={(e) => m.setLineFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Lines ({m.uniqueLines.length})</option>
            {m.uniqueLines.map((ln) => (
              <option key={ln} value={ln}>
                {ln}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
          {m.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
          <span>
            Showing <strong className="text-slate-900">{m.apiData.length}</strong> of{' '}
            <strong className="text-slate-900">{m.totalCount}</strong> capacity records
          </span>
        </div>
      </div>

      <LineCapacityTable
        apiData={m.apiData}
        loading={m.loading}
        saving={m.saving}
        canManage={canManage}
        inlineEditFg={m.inlineEditFg}
        inlineOutput={m.inlineOutput}
        setInlineOutput={m.setInlineOutput}
        inlineEfficiency={m.inlineEfficiency}
        setInlineEfficiency={m.setInlineEfficiency}
        defaultEffPctInput={m.defaultEffPctInput}
        currentPage={m.currentPage}
        totalPages={m.totalPages}
        totalCount={m.totalCount}
        onFetchPage={m.fetchRates}
        onStartEdit={m.startInlineEdit}
        onCancelEdit={m.cancelInlineEdit}
        onSaveEdit={m.saveInlineEdit}
        onDelete={m.handleDelete}
      />

      <LineCapacityAddModal
        isOpen={m.isAddModalOpen}
        fgOptions={m.fgOptions}
        availableFgsToAdd={m.availableFgsToAdd}
        addForm={m.addForm}
        setAddForm={m.setAddForm}
        defaultEffPctInput={m.defaultEffPctInput}
        saving={m.saving}
        onClose={() => m.setIsAddModalOpen(false)}
        onSubmit={m.handleCreateRecord}
      />

      <LineCapacityUploadModal
        isOpen={m.isUploadModalOpen}
        uploadFile={m.uploadFile}
        setUploadFile={m.setUploadFile}
        uploading={m.uploading}
        uploadResult={m.uploadResult}
        onClose={() => m.setIsUploadModalOpen(false)}
        onDownloadTemplate={m.handleDownloadTemplate}
        onSubmit={m.handleUploadCSV}
      />
    </div>
  );
};
