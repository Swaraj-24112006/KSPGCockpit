import React, { useState, useEffect } from 'react';
import { useDatalogicScanner } from '../context/DatalogicScannerContext';
import { Usb } from 'lucide-react';
import { Badge, Banner, Button, Dialog, Tabs } from '../../../ui';
import { INITIAL_TEST_BARCODES, TestBarcodeItem } from './diagnostics/diagnosticsData';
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

  const [activeTab, setActiveTab] = useState<'bench' | 'history' | 'settings' | 'barcodes'>('bench');
  const [testBarcodes, setTestBarcodes] = useState<TestBarcodeItem[]>(INITIAL_TEST_BARCODES);
  const [serialConnecting, setSerialConnecting] = useState(false);
  const [serialError, setSerialError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const generateAll = async () => {
      const { generateQRDataUrl } = await import('../utils/qrUtils');
      const updated = await Promise.all(
        testBarcodes.map(async (item) => {
          const url = await generateQRDataUrl(item.rawPayload, { width: 180, margin: 1 });
          return { ...item, qrDataUrl: url };
        })
      );
      if (isMounted) setTestBarcodes(updated);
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

  return (
    <Dialog
      open={isDiagnosticsOpen}
      onClose={() => setIsDiagnosticsOpen(false)}
      title="Datalogic Gryphon 4500 Handheld 2D Imager"
      size="lg"
      footer={
        <div className="w-full flex items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">
            GD4500 integration v1.0 · Ford automotive traceability
          </span>
          <Button variant="primary" size="sm" onClick={() => setIsDiagnosticsOpen(false)}>
            Close diagnostics
          </Button>
        </div>
      }
    >
      <div className="max-h-[75vh] overflow-y-auto space-y-4">
        <div className="p-3 bg-sunken border border-line rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ok" dot>
              USB wedge active (&lt; {settings.interCharThresholdMs}ms)
            </Badge>
            <Badge tone={isWebSerialConnected ? 'ok' : 'neutral'} dot>
              USB-COM: {isWebSerialConnected ? 'Connected' : 'Standby'}
            </Badge>
            <Badge tone="info">GD4500 corded</Badge>
          </div>

          {isWebSerialSupported && (
            <Button
              variant={isWebSerialConnected ? 'danger' : 'secondary'}
              size="sm"
              icon={Usb}
              loading={serialConnecting}
              onClick={handleSerialToggle}
            >
              {isWebSerialConnected ? 'Disconnect serial' : 'Connect USB-COM port'}
            </Button>
          )}
        </div>

        <Tabs
          value={activeTab}
          onChange={(id) => setActiveTab(id as typeof activeTab)}
          tabs={[
            { id: 'bench', label: 'Barcode test bench' },
            { id: 'history', label: 'Scan telemetry log', count: scanHistory.length },
            { id: 'barcodes', label: 'GD4500 setup guide' },
            { id: 'settings', label: 'Settings' }
          ]}
        />

        {serialError && <Banner tone="danger">{serialError}</Banner>}

        {activeTab === 'bench' && (
          <ScannerTestBenchTab
            testBarcodes={testBarcodes}
            settings={settings}
            lastScan={lastScan}
            simulateScan={simulateScan}
            simulateHardwareKeyWedge={simulateHardwareKeyWedge}
          />
        )}

        {activeTab === 'history' && <ScannerHistoryTab scanHistory={scanHistory} />}
        {activeTab === 'barcodes' && <ScannerSetupGuideTab />}
        {activeTab === 'settings' && (
          <ScannerSettingsTab settings={settings} updateSettings={updateSettings} />
        )}
      </div>
    </Dialog>
  );
};
