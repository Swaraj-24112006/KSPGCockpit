import React from 'react';
import {
  Users,
  Plus,
  Search,
  Download,
  AlertCircle,
  Loader2,
  RefreshCw,
  XCircle,
  UploadCloud,
  Info
} from 'lucide-react';
import { VendorBuyerItem } from '../../types';
import { useVendorBuyerManager } from './useVendorBuyerManager';
import { VendorBuyerGrid } from './VendorBuyerGrid';
import { VendorBuyerFormModal } from './VendorBuyerFormModal';
import { VendorBuyerUploadModal } from './VendorBuyerUploadModal';

interface VendorBuyerManagerProps {
  vendorBuyers: VendorBuyerItem[];
  onUpdateVendorBuyers: (items: VendorBuyerItem[]) => void;
  canManage?: boolean;
}

export const VendorBuyerManager: React.FC<VendorBuyerManagerProps> = ({
  vendorBuyers,
  onUpdateVendorBuyers,
  canManage = true
}) => {
  const m = useVendorBuyerManager({ vendorBuyers, onUpdateVendorBuyers });

  return (
    <div className="space-y-6">
      {m.error && (
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500" />
            <span>{m.error}</span>
          </div>
          <button onClick={() => m.setError(null)} className="text-red-400 hover:text-red-700">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {m.successMsg && (
        <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{m.successMsg}</span>
          </div>
          <button onClick={() => m.setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-700">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {!canManage && (
        <div className="flex items-center gap-2.5 px-4 py-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs font-medium shadow-xs">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span><strong>Read-Only View:</strong> Uploading vendor relationship spreadsheets and creating/modifying vendor-buyer records are restricted to Supply Planners / Buyers and Administrators. All vendor profiles and mappings remain fully visible.</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Vendor & Buyer Relationship Master</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => m.fetchVendorBuyers(m.currentPage)}
            disabled={m.loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            title="Refresh data from server"
          >
            <RefreshCw className={`w-4 h-4 ${m.loading ? 'animate-spin text-amber-600' : ''}`} />
            Refresh
          </button>

          <button
            onClick={m.handleExportCSV}
            disabled={m.loading}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>

          {canManage && (
            <button
              id="upload-vendor-csv"
              onClick={() => { m.setUploadFile(null); m.setUploadResult(null); m.setIsUploadModalOpen(true); }}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-amber-600" />
              Upload CSV
            </button>
          )}

          {canManage && (
            <button
              onClick={() => m.handleOpenModal()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Relationship
            </button>
          )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search vendor code, name, buyer, city, part..."
              value={m.searchTerm}
              onChange={(e) => m.setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <select
            value={m.buyerFilter}
            onChange={(e) => m.setBuyerFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="ALL">All Buyers ({m.uniqueBuyers.length})</option>
            {m.uniqueBuyers.map((buyer) => (
              <option key={buyer} value={buyer}>
                {buyer}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'RM', 'PM'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => m.setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  m.categoryFilter === cat ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'ALL' ? 'All Types' : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
              <button
                key={status}
                onClick={() => m.setStatusFilter(status)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  m.statusFilter === status
                    ? `bg-white ${status === 'ACTIVE' ? 'text-emerald-700' : status === 'INACTIVE' ? 'text-rose-700' : 'text-slate-900'} shadow-sm`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
          {m.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />}
          <span>
            Showing <strong className="text-slate-900">{m.displayItems.length}</strong> of{' '}
            <strong className="text-slate-900">{m.totalCount || m.displayItems.length}</strong> records
          </span>
        </div>
      </div>

      <VendorBuyerGrid
        loading={m.loading}
        displayItems={m.displayItems}
        canManage={canManage}
        currentPage={m.currentPage}
        totalPages={m.totalPages}
        totalCount={m.totalCount}
        onFetchPage={m.fetchVendorBuyers}
        onEdit={m.handleOpenModal}
        onDelete={m.handleDelete}
      />

      <VendorBuyerFormModal
        isOpen={m.isAddModalOpen}
        editingItem={m.editingItem}
        formData={m.formData}
        setFormData={m.setFormData}
        componentSearchTerm={m.componentSearchTerm}
        setComponentSearchTerm={m.setComponentSearchTerm}
        filteredComponentOptions={m.filteredComponentOptions}
        rawComponentsInput={m.rawComponentsInput}
        setRawComponentsInput={m.setRawComponentsInput}
        saving={m.saving}
        onAddComponent={m.handleAddComponentCode}
        onRemoveComponent={m.handleRemoveComponentCode}
        onApplyRawComponents={m.handleApplyRawComponents}
        onClose={() => m.setIsAddModalOpen(false)}
        onSubmit={m.handleSave}
      />

      <VendorBuyerUploadModal
        isOpen={m.isUploadModalOpen}
        uploadFile={m.uploadFile}
        setUploadFile={m.setUploadFile}
        uploading={m.uploading}
        uploadResult={m.uploadResult}
        setUploadResult={m.setUploadResult}
        onClose={() => m.setIsUploadModalOpen(false)}
        onDownloadTemplate={m.handleDownloadTemplate}
        onSubmit={m.handleUploadCSV}
      />
    </div>
  );
};

export default VendorBuyerManager;
