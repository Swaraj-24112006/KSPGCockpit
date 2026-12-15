import React from 'react';
import {
  Gauge,
  Plus,
  Search,
  Download,
  UploadCloud,
  FileSpreadsheet,
  RefreshCw,
  Lock
} from 'lucide-react';
import { Banner, Button, Card, Input, Select, Spinner } from '../../../../ui';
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
  onRefreshCapacity?: () => Promise<void> | void;
  canManage?: boolean;
}

export const LineCapacityMasterManager: React.FC<LineCapacityMasterManagerProps> = ({
  onUpdateCapacityMasters,
  capacityConfig,
  onUpdateCapacityConfig,
  onRefreshCapacity,
  canManage = true
}) => {
  const m = useLineCapacityMaster({
    onUpdateCapacityMasters,
    capacityConfig,
    onUpdateCapacityConfig,
    onRefreshCapacity,
    canManage
  });

  return (
    <div className="space-y-4">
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

      {!canManage && (
        <Banner tone="warn" title="Read-only view">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Switch to the <strong>Production &amp; Shop Floor</strong> persona to edit FG rates, per-line efficiencies, shift settings, or upload CSVs.
          </span>
        </Banner>
      )}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Gauge className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Line Capacity Master</h2>
              <p className="text-xs text-ink-muted">
                Configure FG output/hr rates and efficiency %. Lines and mini-factories sync from BOM FG headers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={m.loading}
              onClick={() => {
                m.fetchRates(m.currentPage);
                m.fetchAllAndSync();
                m.fetchConfig();
              }}
            >
              Refresh
            </Button>

            <Button
              id="download-capacity-template"
              variant="secondary"
              size="sm"
              icon={FileSpreadsheet}
              onClick={m.handleDownloadTemplate}
            >
              Template
            </Button>

            <Button
              id="export-capacity-csv"
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={m.handleExportCSV}
            >
              Export CSV
            </Button>

            {canManage && (
              <Button
                id="upload-capacity-csv"
                variant="secondary"
                size="sm"
                icon={UploadCloud}
                onClick={() => {
                  m.setUploadFile(null);
                  m.setUploadResult(null);
                  m.setIsUploadModalOpen(true);
                }}
              >
                Upload Excel / CSV
              </Button>
            )}

            {canManage && (
              <Button
                id="add-capacity-rate-btn"
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => m.setIsAddModalOpen(true)}
              >
                Add FG rate
              </Button>
            )}
          </div>
        </div>
      </Card>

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

      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                id="capacity-search-input"
                type="text"
                placeholder="Search FG code, description, line, mini-factory..."
                value={m.searchTerm}
                onChange={(e) => m.setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              id="capacity-mf-filter"
              value={m.miniFactoryFilter}
              onChange={(e) => {
                m.setMiniFactoryFilter(e.target.value);
                m.setLineFilter('ALL');
              }}
              className="w-auto min-w-[190px]"
            >
              <option value="ALL">All mini-factories ({m.uniqueMiniFactories.length})</option>
              {m.uniqueMiniFactories.map((mf) => (
                <option key={mf.key} value={mf.value}>
                  {mf.label}
                </option>
              ))}
            </Select>

            <Select
              id="capacity-line-filter"
              value={m.lineFilter}
              onChange={(e) => m.setLineFilter(e.target.value)}
              className="w-auto min-w-[180px]"
            >
              <option value="ALL">All lines ({m.uniqueLines.length})</option>
              {m.uniqueLines.map((ln) => (
                <option key={ln} value={ln}>
                  {ln}
                </option>
              ))}
            </Select>
          </div>

          <div className="text-xs font-medium text-ink-muted flex items-center gap-2">
            {m.loading && <Spinner size="sm" />}
            <span>
              Showing <strong className="text-ink tabular-nums">{m.apiData.length}</strong> of{' '}
              <strong className="text-ink tabular-nums">{m.totalCount}</strong> capacity records
            </span>
          </div>
        </div>
      </Card>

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
