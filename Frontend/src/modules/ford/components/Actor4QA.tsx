import React, { useState, useMemo } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { FGProduct, MotherBox } from '../types';
import { ScannerModal } from './ScannerModal';
import { ContainmentEmailModal } from './ContainmentEmailModal';
import { MobileScannerTerminal } from './MobileScannerTerminal';
import { Actor4GenealogyCard } from './actor4/Actor4GenealogyCard';
import { Actor4ResultsTable, Actor4NoticesTable } from './actor4/Actor4Tables';
import { useDatalogicScanHandler } from '../context/DatalogicScannerContext';
import { playScanBeep } from '../utils/qrUtils';
import {
  exportContainmentRecallCSV,
  exportHistoricalContainmentNoticeCSV
} from '../utils/csvExportUtils';
import { ShieldAlert, Search, Scan, Smartphone } from 'lucide-react';
import { Badge, Button, Card, Field, Input, Select } from '../../../ui';
import { cx } from '../../../lib/cx';

export const Actor4QA: React.FC = () => {
  const {
    products,
    customers,
    boxes,
    fgProducts,
    containmentNotices
  } = useTraceability();
  const { t, formatText } = useLanguage();

  // Search mode & inputs
  const [searchMode, setSearchMode] = useState<'scan' | 'daterange'>('scan');
  const [fgQrSearchInput, setFgQrSearchInput] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [filterProductId, setFilterProductId] = useState<string>('ALL');

  // Execution state
  const [hasExecuted, setHasExecuted] = useState<boolean>(false);
  const [lastExecutedQuery, setLastExecutedQuery] = useState<string>('');

  // Selected items for QA containment notice
  const [selectedSerials, setSelectedSerials] = useState<string[]>([]);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [isContainmentModalOpen, setIsContainmentModalOpen] = useState<boolean>(false);
  const [isMobileTerminalOpen, setIsMobileTerminalOpen] = useState<boolean>(false);

  // Helper mapping box ID to MotherBox
  const boxMap = useMemo(() => {
    const map = new Map<string, MotherBox>();
    boxes.forEach((b) => map.set(b.id, b));
    return map;
  }, [boxes]);

  // Execute Traceability Search
  const searchResults: FGProduct[] = useMemo(() => {
    if (!hasExecuted) return [];

    if (searchMode === 'scan') {
      const q = fgQrSearchInput.trim().toUpperCase();
      if (!q) return [];
      // Exact match or contains
      return fgProducts.filter(
        (fg) => fg.serialNumber.toUpperCase() === q || fg.boxId?.toUpperCase() === q
      );
    } else {
      // Date range & product filter
      return fgProducts.filter((fg) => {
        const itemDate = fg.productionDate;
        const matchesDate = itemDate >= startDate && itemDate <= endDate;
        const matchesProduct = filterProductId === 'ALL' || fg.productId === filterProductId;
        return matchesDate && matchesProduct;
      });
    }
  }, [hasExecuted, searchMode, fgQrSearchInput, startDate, endDate, filterProductId, fgProducts]);

  // Datalogic Gryphon 4500 Handheld 2D Imager Integration (Station 4: QA & Recall)
  useDatalogicScanHandler(
    (scan) => {
      // If modal is open, let modal handle it
      if (isScannerOpen || isContainmentModalOpen || isMobileTerminalOpen) return false;

      const code = scan.cleanCode;
      setSearchMode('scan');
      setFgQrSearchInput(code);
      setHasExecuted(true);
      setLastExecutedQuery(code);
      setSelectedSerials([]);
      return true;
    },
    10,
    [isScannerOpen, isContainmentModalOpen, isMobileTerminalOpen]
  );

  // Trigger search execution
  const handleExecute = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    playScanBeep(true);
    setHasExecuted(true);
    setLastExecutedQuery(searchMode === 'scan' ? fgQrSearchInput : `${startDate} to ${endDate}`);
    setSelectedSerials([]);
  };

  // Toggle selection
  const handleToggleSelect = (serial: string) => {
    if (selectedSerials.includes(serial)) {
      setSelectedSerials((prev) => prev.filter((s) => s !== serial));
    } else {
      setSelectedSerials((prev) => [...prev, serial]);
    }
  };

  const handleSelectAll = () => {
    if (selectedSerials.length === searchResults.length) {
      setSelectedSerials([]);
    } else {
      setSelectedSerials(searchResults.map((s) => s.serialNumber));
    }
  };

  // Select all units in the same mother box
  const handleSelectEntireBox = (boxId?: string) => {
    if (!boxId) return;
    const boxSerials = fgProducts.filter((p) => p.boxId === boxId).map((p) => p.serialNumber);
    setSelectedSerials((prev) => Array.from(new Set([...prev, ...boxSerials])));
  };

  const selectedItemsObjects = useMemo(() => {
    return fgProducts.filter((p) => selectedSerials.includes(p.serialNumber));
  }, [fgProducts, selectedSerials]);

  // Export QA Containment Recall results as formatted CSV report
  const handleExportCSV = (targetItems?: FGProduct[]) => {
    const itemsToExport =
      targetItems ||
      (selectedSerials.length > 0 ? selectedItemsObjects : searchResults);

    if (itemsToExport.length === 0) return;

    playScanBeep(true);
    exportContainmentRecallCSV(itemsToExport, boxes, customers, {
      batchName: searchMode === 'scan' ? fgQrSearchInput : `${startDate}_to_${endDate}`,
      defectDescription: 'Suspected Batch Quality Deviation / Burst Test Micro-porosity Defect',
      severity: 'CRITICAL',
      investigatedBy: 'QA Lead Auditor (QMS)',
      quarantineInstructions: 'Immediately segregate and quarantine listed serial numbers in red containment bin. Do not feed into OEM assembly line.',
      filename: `QA_Containment_Recall_Report_${itemsToExport.length}Units.csv`
    });
  };

  const handleExportHistoricalNoticeCSV = (notice: (typeof containmentNotices)[0]) => {
    playScanBeep(true);
    exportHistoricalContainmentNoticeCSV(notice, fgProducts, boxes, customers);
  };

  return (
    <div className="space-y-6">
      <Card stripe="danger" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-danger-tint text-danger-ink flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="danger">{t.actor4Badge}</Badge>
              <h2 className="text-base font-semibold text-ink">{t.actor4Title}</h2>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{t.actor4Subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="secondary" size="sm" icon={Smartphone} onClick={() => setIsMobileTerminalOpen(true)}>
            Mobile audit terminal
          </Button>
          <Button variant="danger" size="sm" icon={Scan} onClick={() => setIsScannerOpen(true)}>
            Scan defective FG QR
          </Button>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <h3 className="text-sm font-semibold text-ink">
            Traceability investigation criteria
          </h3>

          <div className="flex bg-sunken p-1 rounded-md border border-line text-xs font-medium">
            <button
              type="button"
              onClick={() => setSearchMode('scan')}
              className={cx(
                'px-3 py-1 rounded-sm transition-colors cursor-pointer',
                searchMode === 'scan' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
            >
              {t.actor4SearchModeSerial}
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('daterange')}
              className={cx(
                'px-3 py-1 rounded-sm transition-colors cursor-pointer',
                searchMode === 'daterange' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
              )}
            >
              {t.actor4SearchModeDate}
            </button>
          </div>
        </div>

        <form onSubmit={handleExecute} className="space-y-4">
          {searchMode === 'scan' ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <Field label="Finished good product QR code / serial number" required className="md:col-span-3">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    data-datalogic-scanner-input="true"
                    required
                    value={fgQrSearchInput}
                    onChange={(e) => setFgQrSearchInput(e.target.value)}
                    placeholder="e.g. FG-BRK-20260901-001 or FG-FP-20260902-101"
                    className="font-code"
                  />
                  <Button variant="secondary" size="md" icon={Scan} onClick={() => setIsScannerOpen(true)}>
                    Scan
                  </Button>
                </div>
              </Field>

              <Button variant="danger" size="md" type="submit" icon={Search} className="w-full">
                Execute trace
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <Field label="From date" required>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Field>

              <Field label="To date" required>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Field>

              <Field label="Filter product (optional)">
                <Select value={filterProductId} onChange={(e) => setFilterProductId(e.target.value)}>
                  <option value="ALL">All automotive parts</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              </Field>

              <Button variant="danger" size="md" type="submit" icon={Search} className="w-full">
                Execute range search
              </Button>
            </div>
          )}
        </form>
      </Card>

      {/* Single Item Genealogy Spotlight Card (when 1 item found) */}
      {searchResults.length === 1 && (
        <Actor4GenealogyCard item={searchResults[0]} boxMap={boxMap} />
      )}

      {/* Results Table & Containment Selection */}
      <Actor4ResultsTable
        searchResults={searchResults}
        selectedSerials={selectedSerials}
        boxMap={boxMap}
        onSelectAll={handleSelectAll}
        onToggleSelect={handleToggleSelect}
        onSelectEntireBox={handleSelectEntireBox}
        onExportCSV={() => handleExportCSV()}
        onOpenContainmentModal={() => setIsContainmentModalOpen(true)}
      />

      {/* Historical Containment Notices Audit Log */}
      <Actor4NoticesTable
        containmentNotices={containmentNotices}
        onExportNoticeCSV={handleExportHistoricalNoticeCSV}
      />

      {/* Scanner modal */}
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(scanned) => {
          setFgQrSearchInput(scanned);
          setSearchMode('scan');
          setTimeout(() => handleExecute(), 200);
        }}
        title="Scan Defective FG Product QR"
        placeholder="FG-BRK-YYYYMMDD-XXX"
        suggestedValues={Array.from(new Set(fgProducts.map((f) => f.serialNumber))).slice(0, 8)}
      />

      {/* Automated Containment Email Modal */}
      <ContainmentEmailModal
        isOpen={isContainmentModalOpen}
        onClose={() => setIsContainmentModalOpen(false)}
        selectedItems={selectedItemsObjects}
        boxes={boxes}
        customers={customers}
      />

      {/* Handheld Mobile Scanner Terminal (Default: Audit Mode) */}
      <MobileScannerTerminal
        isOpen={isMobileTerminalOpen}
        onClose={() => setIsMobileTerminalOpen(false)}
        defaultMode="audit"
      />
    </div>
  );
};
