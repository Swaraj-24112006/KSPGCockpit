import React from 'react';
import {
  Layers,
  Plus,
  Search,
  Download,
  UploadCloud,
  RefreshCw
} from 'lucide-react';
import { BOMItem } from '../../types';
import { Banner, Button, Card, Input, Select, Spinner } from '../../../../ui';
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
    <div className="space-y-4">
      {!canManage && (
        <Banner tone="info" title="Read-only view">
          Uploading BOM files and modifying bill-of-materials definitions are restricted to planners and administrators. All BOM configurations remain visible.
        </Banner>
      )}

      {state.successMsg && (
        <Banner tone="ok">{state.successMsg}</Banner>
      )}
      {state.error && (
        <Banner
          tone="danger"
          action={
            <Button variant="ghost" size="sm" onClick={() => state.setError(null)}>
              Dismiss
            </Button>
          }
        >
          {state.error}
        </Banner>
      )}

      {/* Header Bar */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">BOM Master (Bill of Materials)</h2>
              <p className="text-xs text-ink-muted">Parent finished goods linked with RM and PM component quantities</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={state.loading}
              onClick={() => state.fetchBOMs(state.currentPage)}
            >
              Refresh
            </Button>
            <Button
              id="export-bom-csv"
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={() => exportBomCsv(state.displayData)}
            >
              Export CSV
            </Button>
            {canManage && (
              <Button
                id="upload-bom-csv"
                variant="secondary"
                size="sm"
                icon={UploadCloud}
                onClick={() => { state.setUploadFile(null); state.setUploadResult(null); state.setIsUploadModalOpen(true); }}
              >
                Upload CSV
              </Button>
            )}
            {canManage && (
              <Button
                id="add-bom-btn"
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => state.handleOpenAddModal()}
              >
                Add BOM item
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Filter and Search Toolbar */}
      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                id="bom-search-input"
                type="text"
                placeholder="Search FG code, component, description..."
                value={state.searchTerm}
                onChange={(e) => state.setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              id="bom-fg-filter"
              value={state.selectedFGFilter}
              onChange={(e) => state.setSelectedFGFilter(e.target.value)}
              className="w-auto min-w-[220px]"
            >
              <option value="ALL">All Finished Goods ({state.uniqueFGs.length})</option>
              {state.uniqueFGs.map((fg) => (
                <option key={fg.code} value={fg.code}>
                  {fg.code} - {fg.desc}
                </option>
              ))}
            </Select>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {([['ALL', 'All types'], ['RM', 'Raw material (RM)'], ['PM', 'Packaging (PM)']] as const).map(([cat, label]) => (
                <Button
                  key={cat}
                  variant={state.categoryFilter === cat ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => state.setCategoryFilter(cat)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="text-xs font-medium text-ink-muted">
            {state.loading ? (
              <span className="inline-flex items-center gap-1.5"><Spinner size="sm" /> Loading...</span>
            ) : (
              <>Showing <span className="text-ink font-semibold tabular-nums">{state.displayData.length}</span> of {state.totalCount || boms.length} BOM relations</>
            )}
          </div>
        </div>
      </Card>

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
