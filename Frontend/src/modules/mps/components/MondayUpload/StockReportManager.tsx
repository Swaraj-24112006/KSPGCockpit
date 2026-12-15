import React from 'react';
import {
  Upload,
  Plus,
  Download,
  Search,
  CheckCircle2,
  Boxes,
  Trash2,
  X,
  Calendar
} from 'lucide-react';
import { Badge, Banner, Button, Card, Input, Stat } from '../../../../ui';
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
    <div className="space-y-4">
      {!canUpload && (
        <Banner tone="info" title="Read-only view">
          Uploading SAP MB52 stock balances and modifying inventory items are restricted to supply planners, demand planners, and administrators.
        </Banner>
      )}

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Boxes className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base font-semibold text-ink">Monday Upload: Stock Report (SAP MB52)</h2>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sunken text-ink border border-line rounded-md text-xs font-medium">
                  <Calendar className="w-3.5 h-3.5 text-brand" />
                  <span>Opening stock as of:</span>
                  {canUpload ? (
                    <input
                      type="date"
                      value={openingStockDate}
                      onChange={(e) => onUpdateOpeningStockDate?.(e.target.value)}
                      className="bg-surface border border-control rounded px-1.5 py-0.5 text-xs font-medium text-ink focus:outline-none cursor-pointer"
                      title="Click to change baseline opening stock date for all calculations"
                    />
                  ) : (
                    <span className="font-semibold text-ink tabular-nums">{openingStockDate}</span>
                  )}
                </div>
              </div>
              <p className="text-xs text-ink-muted mt-1">
                On-hand unrestricted inventory balances. Weekly MRP, Monday Review, and shortages roll forward from this baseline date.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUpload && (
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={() => { s.setUploadStockDate(openingStockDate || todayISO()); s.setIsUploadModalOpen(true); }}
              >
                Upload stock CSV / Excel
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={() => exportStockCsv(s.filteredStocks, openingStockDate)}
            >
              Export CSV
            </Button>
            {canUpload && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => s.handleOpenAddModal()}
              >
                Add stock item
              </Button>
            )}
          </div>
        </div>
      </Card>

      {s.uploadWarnings.length > 0 && (
        <Banner
          tone="warn"
          title={`Stock upload notices (${s.uploadWarnings.length})`}
          action={
            <Button variant="ghost" size="sm" onClick={() => s.setUploadWarnings([])}>
              Dismiss
            </Button>
          }
        >
          <ul className="list-disc pl-5 space-y-0.5 text-xs mt-1">
            {s.uploadWarnings.slice(0, 5).map((w, idx) => <li key={idx}>{w}</li>)}
            {s.uploadWarnings.length > 5 && <li>...and {s.uploadWarnings.length - 5} more warnings</li>}
          </ul>
        </Banner>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat
          label="Finished goods (FG) stock"
          value={s.totalFGStock.toLocaleString()}
          hint="Part prefix starting with 7"
        />
        <Stat
          label="Raw materials (RM) stock"
          value={s.totalRMStock.toLocaleString()}
          hint="On-hand usable stock"
        />
        <Stat
          label="Packaging materials (PM)"
          value={s.totalPMStock.toLocaleString()}
          hint="Liner bags, cartons & boxes"
        />
        <Stat
          label="Below safety stock"
          value={`${s.lowStockCount} materials`}
          tone={s.lowStockCount > 0 ? 'warn' : 'neutral'}
          hint="Requires buyer replenishment"
        />
      </div>

      {canUpload && s.selectedIds.size > 0 && (
        <Banner
          tone="info"
          action={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => s.setSelectedIds(new Set())}
              >
                Deselect all
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                icon={Trash2}
                onClick={s.handleDeleteSelected}
              >
                Delete selected ({s.selectedIds.size})
              </Button>
            </div>
          }
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
            <span>
              {s.selectedIds.size} stock record{s.selectedIds.size > 1 ? 's' : ''} selected
              <span className="text-ink-muted ml-1">(out of {s.filteredStocks.length} visible)</span>
            </span>
          </span>
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-sunken p-1 rounded-md border border-line">
            {([
              ['ALL', `All inventory (${stockList.length})`],
              ['FG', 'Finished goods (FG)'],
              ['RM', 'Raw materials (RM)'],
              ['PM', 'Packaging (PM)']
            ] as const).map(([key, label]) => (
              <Button
                key={key}
                variant={s.typeFilter === key ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => s.setTypeFilter(key)}
              >
                {label}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative min-w-[260px] w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search part number, description, SLOC..."
                value={s.searchTerm}
                onChange={(e) => s.setSearchTerm(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') s.setSearchTerm(''); }}
                className="pl-9 pr-8"
              />
              {s.searchTerm && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={X}
                  onClick={() => s.setSearchTerm('')}
                  className="absolute right-1 top-1/2 -translate-y-1/2"
                  title="Clear search (Esc)"
                  aria-label="Clear search"
                />
              )}
            </div>
            {s.searchTerm.trim() && (
              <Badge tone="info" className="shrink-0">
                {s.filteredStocks.length} matching
              </Badge>
            )}
          </div>
        </div>
      </Card>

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
