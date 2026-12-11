import React from 'react';
import {
  Layers,
  Plus,
  Search,
  Download,
  UploadCloud,
  Loader2,
  RefreshCw,
  XCircle,
  Info
} from 'lucide-react';
import { BOMItem } from '../../types';
import { exportBomCsv, downloadBomTemplateCsv } from './bomMasterUtils';
import { useBomMaster } from './useBomMaster';
import { BOMTable } from './BOMTable';
import { BOMFormModal } from './BOMFormModal';
import { BOMUploadModal } from './BOMUploadModal';

interface BOMMasterManagerProps {
  boms: BOMItem[];
  onUpdateBOMs?: (boms: BOMItem[]) => void;
  onUpdateBoms?: (boms: BOMItem[]) => void;
  canManage?: boolean;
}

export const BOMMasterManager: React.FC<BOMMasterManagerProps> = ({
  boms,
  onUpdateBOMs,
  onUpdateBoms,
  canManage = true
}) => {
  const syncBoms = onUpdateBOMs || onUpdateBoms;
  const state = useBomMaster({ boms, syncBoms });

  return (
    <div className="space-y-6">
      {!canManage && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading BOM files and modifying bill-of-materials definitions are restricted to Planners and Administrators. All BOM configurations remain fully visible.</span>
        </div>
      )}

      {state.successMsg && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 animate-in fade-in slide-in-from-top-2">
          <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
          {state.successMsg}
        </div>
      )}
      {state.error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          {state.error}
          <button onClick={() => state.setError(null)} className="ml-auto text-red-400 hover:text-red-600"><XCircle className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">BOM Master (Bill of Materials)</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => state.fetchBOMs(state.currentPage)}
            disabled={state.loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${state.loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            id="export-bom-csv"
            onClick={() => exportBomCsv(state.displayData)}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          {canManage && (
            <button
              id="upload-bom-csv"
              onClick={() => { state.setUploadFile(null); state.setUploadResult(null); state.setIsUploadModalOpen(true); }}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-blue-600" />
              Upload CSV
            </button>
          )}
          {canManage && (
            <button
              id="add-bom-btn"
              onClick={() => state.handleOpenAddModal()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add BOM Item
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="bom-search-input"
              type="text"
              placeholder="Search FG code, component, description..."
              value={state.searchTerm}
              onChange={(e) => state.setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            id="bom-fg-filter"
            value={state.selectedFGFilter}
            onChange={(e) => state.setSelectedFGFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Finished Goods ({state.uniqueFGs.length})</option>
            {state.uniqueFGs.map((fg) => (
              <option key={fg.code} value={fg.code}>
                {fg.code} - {fg.desc}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {([['ALL', 'All Types'], ['RM', 'Raw Material (RM)'], ['PM', 'Packaging (PM)']] as const).map(([cat, label]) => (
              <button
                key={cat}
                onClick={() => state.setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${state.categoryFilter === cat ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-medium text-slate-500">
          {state.loading ? (
            <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Loading...</span>
          ) : (
            <>Showing <span className="text-slate-900 font-bold">{state.displayData.length}</span> of {state.totalCount || boms.length} BOM relations</>
          )}
        </div>
      </div>

      <BOMTable
        loading={state.loading}
        apiData={state.apiData}
        displayData={state.displayData}
        canManage={canManage}
        saving={state.saving}
        currentPage={state.currentPage}
        totalPages={state.totalPages}
        totalCount={state.totalCount}
        onFetchPage={state.fetchBOMs}
        onEdit={state.handleOpenAddModal}
        onDelete={state.handleDeleteBOM}
      />

      <BOMFormModal
        isOpen={state.isAddModalOpen}
        editingBOM={state.editingBOM}
        fgMode={state.fgMode}
        setFgMode={state.setFgMode}
        componentMode={state.componentMode}
        setComponentMode={state.setComponentMode}
        fgOptions={state.fgOptions}
        componentOptions={state.componentOptions}
        formData={state.formData}
        setFormData={state.setFormData}
        newFgData={state.newFgData}
        setNewFgData={state.setNewFgData}
        newComponentData={state.newComponentData}
        setNewComponentData={state.setNewComponentData}
        saving={state.saving}
        onClose={() => state.setIsAddModalOpen(false)}
        onSubmit={state.handleSaveBOM}
      />

      <BOMUploadModal
        isOpen={state.isUploadModalOpen}
        uploadFile={state.uploadFile}
        setUploadFile={state.setUploadFile}
        uploading={state.uploading}
        uploadResult={state.uploadResult}
        setUploadResult={state.setUploadResult}
        onClose={() => state.setIsUploadModalOpen(false)}
        onDownloadTemplate={downloadBomTemplateCsv}
        onSubmit={state.handleUploadCSV}
      />
    </div>
  );
};
