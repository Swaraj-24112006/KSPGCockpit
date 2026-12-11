import React from 'react';
import { Cpu, Usb } from 'lucide-react';
import { Badge, Banner, Card, Checkbox, EmptyState, Table, Td, Th, Tr } from '../../../../ui';

interface ScanHistoryEntry {
  timestamp: string | number | Date;
  cleanCode: string;
  codeType: string;
  symbology: string;
  source: string;
  rawCode: string;
}

interface ScannerSettings {
  enabled: boolean;
  stripAimId: boolean;
  parseStructuredData: boolean;
  audioFeedback: boolean;
  greenSpotVisual: boolean;
  interCharThresholdMs: number;
}

export const ScannerHistoryTab: React.FC<{ scanHistory: ScanHistoryEntry[] }> = ({ scanHistory }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-semibold text-ink">
        Real-time scan history buffer
      </h3>
      <span className="text-xs text-ink-muted tabular-nums">
        Total captures: {scanHistory.length}
      </span>
    </div>

    {scanHistory.length === 0 ? (
      <EmptyState
        title="No scans recorded in current session"
        body="Point your Gryphon GD4500 imager at a QR code or use the test bench."
      />
    ) : (
      <Table>
        <thead>
          <tr>
            <Th>Time</Th>
            <Th>Clean code</Th>
            <Th>Type</Th>
            <Th>Symbology</Th>
            <Th>Interface</Th>
            <Th>Raw input</Th>
          </tr>
        </thead>
        <tbody>
          {scanHistory.map((item, idx) => (
            <Tr key={idx}>
              <Td className="text-ink-muted tabular-nums text-xs">
                {new Date(item.timestamp).toLocaleTimeString()}
              </Td>
              <Td className="font-code font-semibold text-ink text-xs">{item.cleanCode}</Td>
              <Td><Badge tone="info">{item.codeType}</Badge></Td>
              <Td className="text-ok-ink text-xs">{item.symbology}</Td>
              <Td className="text-warn-ink text-xs">{item.source}</Td>
              <Td className="text-ink-muted font-code truncate max-w-[200px] text-xs" title={item.rawCode}>
                {item.rawCode}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    )}
  </div>
);

export const ScannerSetupGuideTab: React.FC = () => (
  <div className="space-y-4 text-xs text-ink">
    <Card className="bg-sunken space-y-2">
      <h3 className="text-sm font-semibold text-ink">
        Datalogic Gryphon GD4500 quick programming reference
      </h3>
      <p className="text-ink-muted leading-relaxed">
        The GD4500 corded imager works out of the box in <strong className="font-semibold text-ink">USB Keyboard Wedge</strong> mode
        with zero drivers needed. Configure the scanner with a standard Enter suffix for traceability capture.
      </p>
    </Card>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="space-y-2">
        <h4 className="font-semibold text-ink flex items-center gap-2 text-sm">
          <Usb className="w-4 h-4 text-brand" />
          <span>Mode 1: USB Keyboard Wedge (recommended)</span>
        </h4>
        <ol className="list-decimal list-inside space-y-1 text-ink-muted leading-relaxed">
          <li>Plug the Datalogic Gryphon GD4500 USB cable into your workstation.</li>
          <li>Scan the Restore USB Keyboard Default barcode from the quick reference guide.</li>
          <li>Scan the Enter Suffix (CR/LF) barcode.</li>
          <li>The application captures rapid keystroke bursts without requiring input focus.</li>
        </ol>
      </Card>

      <Card className="space-y-2">
        <h4 className="font-semibold text-ink flex items-center gap-2 text-sm">
          <Cpu className="w-4 h-4 text-ok" />
          <span>Mode 2: USB-COM (virtual COM port)</span>
        </h4>
        <ol className="list-decimal list-inside space-y-1 text-ink-muted leading-relaxed">
          <li>Scan the USB-COM Mode programming barcode on the scanner.</li>
          <li>Click Connect USB-COM port in this dialog.</li>
          <li>Select the Datalogic device from the browser port picker.</li>
          <li>Scans stream continuously even when the window runs in the background.</li>
        </ol>
      </Card>
    </div>

    <Banner tone="warn" title="Automotive symbologies configured">
      <ul className="list-disc list-inside space-y-1 text-xs mt-1">
        <li><strong>Data Matrix (ECC 200)</strong>: Direct part marking and laser-etched serial tags.</li>
        <li><strong>QR Code (Model 2)</strong>: Aggregated mother box label tags containing full component pedigree.</li>
        <li><strong>Ford AIAG B-10 syntax</strong>: ISO/IEC 15434 data trailers with P/S/Q identifiers.</li>
      </ul>
    </Banner>
  </div>
);

export const ScannerSettingsTab: React.FC<{
  settings: ScannerSettings;
  updateSettings: (patch: Partial<ScannerSettings>) => void;
}> = ({ settings, updateSettings }) => {
  const toggles: Array<{
    key: keyof Omit<ScannerSettings, 'interCharThresholdMs'>;
    title: string;
    desc: string;
  }> = [
    { key: 'enabled', title: 'Hardware wedge listener', desc: 'Capture background keystroke bursts from GD4500 USB' },
    { key: 'stripAimId', title: 'Strip AIM symbology identifiers', desc: 'Remove ]d1, ]Q1, ]C0 prefixes from decoded payloads' },
    { key: 'parseStructuredData', title: 'Parse automotive structured data', desc: 'Extract pure serials from Ford AIAG, GS1, and JSON formats' },
    { key: 'audioFeedback', title: 'Audio feedback (good read tone)', desc: 'Play Datalogic 1800Hz–2400Hz confirmation tone' },
    { key: 'greenSpotVisual', title: 'Datalogic Green Spot feedback', desc: 'Show on-screen visual confirmation banner on good read' }
  ];

  return (
    <div className="space-y-3 max-w-xl">
      {toggles.map((item) => (
        <Card key={item.key} className="flex items-center justify-between gap-3 py-3">
          <div>
            <h4 className="text-xs font-semibold text-ink">{item.title}</h4>
            <p className="text-xs text-ink-muted">{item.desc}</p>
          </div>
          <Checkbox
            checked={Boolean(settings[item.key])}
            onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
          />
        </Card>
      ))}

      <Card className="space-y-1.5">
        <div className="flex justify-between items-center">
          <h4 className="text-xs font-semibold text-ink">Hardware burst threshold (ms)</h4>
          <span className="text-xs font-semibold text-brand-ink tabular-nums">
            {settings.interCharThresholdMs} ms
          </span>
        </div>
        <p className="text-xs text-ink-muted">
          Max delay between characters to separate scanner input from human typing
        </p>
        <input
          type="range"
          min="20"
          max="80"
          value={settings.interCharThresholdMs}
          onChange={(e) => updateSettings({ interCharThresholdMs: parseInt(e.target.value, 10) })}
          className="w-full accent-brand"
        />
      </Card>
    </div>
  );
};
