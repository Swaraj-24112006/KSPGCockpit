import React from 'react';
import {
  Users,
  Plus,
  Search,
  Download,
  RefreshCw,
  UploadCloud
} from 'lucide-react';
import { Banner, Button, Card, Input, Select, Spinner } from '../../../../ui';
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
    <div className="space-y-4">
      {m.error && (
        <Banner
          tone="danger"
          action={
            <Button variant="ghost" size="sm" onClick={() => m.setError(null)}>
              Dismiss
            </Button>
          }
        >
          {m.error}
        </Banner>
      )}

      {m.successMsg && (
        <Banner
          tone="ok"
          action={
            <Button variant="ghost" size="sm" onClick={() => m.setSuccessMsg(null)}>
              Dismiss
            </Button>
          }
        >
          {m.successMsg}
        </Banner>
      )}

      {!canManage && (
        <Banner tone="info" title="Read-only view">
          Uploading vendor relationship spreadsheets and creating or modifying vendor-buyer records are restricted to supply planners, buyers, and administrators.
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Vendor &amp; Buyer Relationship Master</h2>
              <p className="text-xs text-ink-muted">Supplier profiles, buyer assignments, lead times, and supplied component mappings</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={m.loading}
              onClick={() => m.fetchVendorBuyers(m.currentPage)}
              title="Refresh data from server"
            >
              Refresh
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={m.handleExportCSV}
              disabled={m.loading}
            >
              Export CSV
            </Button>

            {canManage && (
              <Button
                id="upload-vendor-csv"
                variant="secondary"
                size="sm"
                icon={UploadCloud}
                onClick={() => { m.setUploadFile(null); m.setUploadResult(null); m.setIsUploadModalOpen(true); }}
              >
                Upload CSV
              </Button>
            )}

            {canManage && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => m.handleOpenModal()}
              >
                Add relationship
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search vendor code, name, buyer, city, part..."
                value={m.searchTerm}
                onChange={(e) => m.setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={m.buyerFilter}
              onChange={(e) => m.setBuyerFilter(e.target.value)}
              className="w-auto min-w-[180px]"
            >
              <option value="ALL">All buyers ({m.uniqueBuyers.length})</option>
              {m.uniqueBuyers.map((buyer) => (
                <option key={buyer} value={buyer}>
                  {buyer}
                </option>
              ))}
            </Select>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {(['ALL', 'RM', 'PM'] as const).map((cat) => (
                <Button
                  key={cat}
                  variant={m.categoryFilter === cat ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => m.setCategoryFilter(cat)}
                >
                  {cat === 'ALL' ? 'All types' : cat}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
                <Button
                  key={status}
                  variant={m.statusFilter === status ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => m.setStatusFilter(status)}
                >
                  {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Button>
              ))}
            </div>
          </div>

          <div className="text-xs font-medium text-ink-muted flex items-center gap-2">
            {m.loading && <Spinner size="sm" />}
            <span>
              Showing <strong className="text-ink tabular-nums">{m.displayItems.length}</strong> of{' '}
              <strong className="text-ink tabular-nums">{m.totalCount || m.displayItems.length}</strong> records
            </span>
          </div>
        </div>
      </Card>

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
