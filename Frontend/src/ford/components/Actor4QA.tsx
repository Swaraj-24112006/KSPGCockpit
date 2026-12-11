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
import {
  ShieldAlert,
  Search,
  Scan,
  Calendar,
  AlertTriangle,
  CheckSquare,
  Square,
  Mail,
  FileCheck,
  Building,
  Truck,
  Box,
  Clock,
  Sparkles,
  Info,
  Download,
  FileSpreadsheet,
  Smartphone
} from 'lucide-react';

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
      {/* Station Header */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">
                {t.actor4Badge}
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                {t.actor4Title}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.actor4Subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMobileTerminalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
          >
            <Smartphone className="w-4 h-4 text-amber-400" />
            <span>Mobile Audit Terminal</span>
          </button>
          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
          >
            <Scan className="w-4 h-4" />
            <span>Scan Defective FG QR</span>
          </button>
        </div>
      </div>

      {/* Query Search Card */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Traceability Investigation Criteria
          </h3>

          {/* Switch Mode: By FG QR vs By Date Range */}
          <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              onClick={() => setSearchMode('scan')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                searchMode === 'scan'
                  ? 'bg-white text-red-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.actor4SearchModeSerial}
            </button>
            <button
              onClick={() => setSearchMode('daterange')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                searchMode === 'daterange'
                  ? 'bg-white text-red-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.actor4SearchModeDate}
            </button>
          </div>
        </div>

        <form onSubmit={handleExecute} className="space-y-4">
          {searchMode === 'scan' ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Finished Good Product QR Code / Serial Number *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    data-datalogic-scanner-input="true"
                    required
                    value={fgQrSearchInput}
                    onChange={(e) => setFgQrSearchInput(e.target.value)}
                    placeholder="e.g. FG-BRK-20260901-001 or FG-FP-20260902-101"
                    className="w-full pl-3 pr-28 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                  />
                  <div className="absolute right-2 top-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-medium flex items-center gap-1"
                    >
                      <Scan className="w-3 h-3" />
                      <span>Scan</span>
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>Execute Trace</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  From Date *
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  To Date *
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Filter Product (Optional)
                </label>
                <select
                  value={filterProductId}
                  onChange={(e) => setFilterProductId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500 focus:outline-hidden"
                >
                  <option value="ALL">All Automotive Parts</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>Execute Range Search</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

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
