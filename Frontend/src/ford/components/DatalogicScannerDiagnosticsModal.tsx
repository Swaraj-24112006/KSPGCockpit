import React, { useState, useEffect } from 'react';
import { useDatalogicScanner } from '../context/DatalogicScannerContext';
import { useLanguage } from '../context/LanguageContext';
import { generateQRDataUrl } from '../utils/qrUtils';
import {
  X,
  Scan,
  Usb,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Settings2,
  HelpCircle,
  FileText,
  Volume2,
  VolumeX,
  Sparkles,
  ExternalLink,
  RefreshCw,
  QrCode
} from 'lucide-react';

import {
  INITIAL_TEST_BARCODES,
  TestBarcodeItem
} from './diagnostics/diagnosticsData';
import { ScannerTestBenchTab } from './diagnostics/ScannerTestBenchTab';
import {
  ScannerHistoryTab,
  ScannerSetupGuideTab,
  ScannerSettingsTab
} from './diagnostics/ScannerDiagnosticsTabs';

export const DatalogicScannerDiagnosticsModal: React.FC = () => {
  const {
    settings,
    updateSettings,
    lastScan,
    scanHistory,
    isWebSerialSupported,
    isWebSerialConnected,
    connectWebSerial,
    disconnectWebSerial,
    simulateScan,
    simulateHardwareKeyWedge,
    isDiagnosticsOpen,
    setIsDiagnosticsOpen
  } = useDatalogicScanner();

  const { isGerman } = useLanguage();
  const [activeTab, setActiveTab] = useState<'bench' | 'history' | 'settings' | 'barcodes'>('bench');
  const [testBarcodes, setTestBarcodes] = useState<TestBarcodeItem[]>(INITIAL_TEST_BARCODES);

  const [serialConnecting, setSerialConnecting] = useState(false);
  const [serialError, setSerialError] = useState<string | null>(null);

  // Generate real QR images for on-screen test scanning
  useEffect(() => {
    let isMounted = true;
    const generateAll = async () => {
      const updated = await Promise.all(
        testBarcodes.map(async (item) => {
          const url = await generateQRDataUrl(item.rawPayload, { width: 180, margin: 1 });
          return { ...item, qrDataUrl: url };
        })
      );
      if (isMounted) {
        setTestBarcodes(updated);
      }
    };

    generateAll();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSerialToggle = async () => {
    setSerialError(null);
    if (isWebSerialConnected) {
      await disconnectWebSerial();
    } else {
      setSerialConnecting(true);
      try {
        await connectWebSerial();
      } catch (err: any) {
        setSerialError(err?.message || 'Failed to connect serial port');
      } finally {
        setSerialConnecting(false);
      }
    }
  };

  if (!isDiagnosticsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white font-bold">
              <Scan className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Datalogic Gryphon™ 4500 Handheld 2D Imager
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-semibold">
                  GD4500 Corded
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDiagnosticsOpen(false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Hardware Status Ribbon */}
        <div className="px-6 py-2.5 bg-slate-800 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-slate-200">USB Keyboard Wedge:</span>
              <span className="text-emerald-400 font-mono">Active (Burst &lt; {settings.interCharThresholdMs}ms)</span>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <Usb className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-semibold text-slate-200">USB-COM Serial:</span>
              {isWebSerialConnected ? (
                <span className="text-emerald-400 font-mono font-semibold">Connected</span>
              ) : (
                <span className="text-slate-400 font-mono">Standby</span>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-slate-200">Green Spot™:</span>
              <span className="text-amber-300">Enabled</span>
            </div>
          </div>

          {isWebSerialSupported && (
            <button
              type="button"
              onClick={handleSerialToggle}
              disabled={serialConnecting}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isWebSerialConnected
                  ? 'bg-rose-900/60 hover:bg-rose-900 text-rose-200 border border-rose-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>
                {serialConnecting
                  ? 'Connecting...'
                  : isWebSerialConnected
                  ? 'Disconnect Serial'
                  : 'Connect USB-COM Port'}
              </span>
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 px-6 bg-slate-50 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('bench')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'bench'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>On-Screen Barcode Test Bench</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Scan Telemetry Log ({scanHistory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('barcodes')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'barcodes'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Gryphon 4500 Setup Guide</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'settings'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {serialError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{serialError}</span>
            </div>
          )}

          {/* TAB 1: Test Bench */}
          {activeTab === 'bench' && (
            <ScannerTestBenchTab
              testBarcodes={testBarcodes}
              settings={settings}
              lastScan={lastScan}
              simulateScan={simulateScan}
              simulateHardwareKeyWedge={simulateHardwareKeyWedge}
            />
          )}

          {/* TAB 2: Scan Telemetry History */}
          {activeTab === 'history' && <ScannerHistoryTab scanHistory={scanHistory} />}

          {/* TAB 3: Datalogic Gryphon 4500 Hardware Setup Guide */}
          {activeTab === 'barcodes' && <ScannerSetupGuideTab />}

          {/* TAB 4: Scanner Engine Settings */}
          {activeTab === 'settings' && (
            <ScannerSettingsTab settings={settings} updateSettings={updateSettings} />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Datalogic Gryphon 4500 Series Integration v1.0 • Ford Automotive Traceability</span>
          </div>
          <button
            type="button"
            onClick={() => setIsDiagnosticsOpen(false)}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition-colors"
          >
            Close Diagnostics
          </button>
        </div>
      </div>
    </div>
  );
};

