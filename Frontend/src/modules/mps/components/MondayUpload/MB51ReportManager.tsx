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
  Trash2,
  X
} from 'lucide-react';
import { Badge, Banner, Button, Card, Input, Select, Stat } from '../../../../ui';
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
    <div className="space-y-4">
      {!canUpload && (
        <Banner tone="info" title="Read-only view">
          Uploading SAP MB51 movement reports and adding or deleting transactions are restricted to supply planners, demand planners, and administrators.
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Monday Upload: SAP MB51 Movement Report</h2>
              <p className="text-xs text-ink-muted">101 production/vendor receipts and 601 finished good dispatches</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canUpload && (
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={() => s.setIsUploadModalOpen(true)}
              >
                Upload MB51 CSV / Excel
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={() => exportMb51Csv(s.filteredList)}
            >
              Export CSV
            </Button>
            {canUpload && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => s.setIsAddModalOpen(true)}
              >
                Add material doc
              </Button>
            )}
          </div>
        </div>
      </Card>

      {s.uploadWarnings.length > 0 && (
        <Banner
          tone="warn"
          title={`Upload completed with warnings (${s.uploadWarnings.length})`}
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat
          label="101 FG production receipts"
          value={s.fgProductionQty.toLocaleString()}
          hint="Movement 101 (prefix 7xxx) units"
        />
        <Stat
          label="101 RM/PM inward receipts"
          value={s.rmpmReceiptQty.toLocaleString()}
          tone="ok"
          hint="Movement 101 (non-7xxx) units"
        />
        <Stat
          label="601 finished good dispatches"
          value={s.fgDispatchQty.toLocaleString()}
          hint="Movement 601 units"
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
              {s.selectedIds.size} transaction record{s.selectedIds.size > 1 ? 's' : ''} selected
              <span className="text-ink-muted ml-1">(out of {s.filteredList.length} visible)</span>
            </span>
          </span>
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex flex-wrap items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              <Button
                variant={s.selectedTab === 'ALL' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => s.setSelectedTab('ALL')}
              >
                All movements ({mb51List.length})
              </Button>
              <Button
                variant={s.selectedTab === '101_FG' ? 'primary' : 'ghost'}
                size="sm"
                icon={Factory}
                onClick={() => s.setSelectedTab('101_FG')}
              >
                101 FG production
              </Button>
              <Button
                variant={s.selectedTab === '101_RMPM' ? 'primary' : 'ghost'}
                size="sm"
                icon={ArrowDownLeft}
                onClick={() => s.setSelectedTab('101_RMPM')}
              >
                101 RM/PM inward
              </Button>
              <Button
                variant={s.selectedTab === '601_DISPATCH' ? 'primary' : 'ghost'}
                size="sm"
                icon={Truck}
                onClick={() => s.setSelectedTab('601_DISPATCH')}
              >
                601 FG dispatches
              </Button>
            </div>

            <Select
              value={s.selectedWeekFilter}
              onChange={(e) => s.setSelectedWeekFilter(e.target.value)}
              className="w-auto min-w-[140px]"
            >
              <option value="ALL">All weeks</option>
              {s.monthWeeks.map((w) => (
                <option key={w.id} value={w.id}>{w.weekLabel}</option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative min-w-[260px] w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search doc no, part, partner..."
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
                {s.filteredList.length} matching
              </Badge>
            )}
          </div>
        </div>
      </Card>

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
