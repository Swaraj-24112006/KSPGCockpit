import React from 'react';
import { CheckCircle2, Cpu, Play, Scan } from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../../../ui';
import { TestBarcodeItem } from './diagnosticsData';

interface Props {
  testBarcodes: TestBarcodeItem[];
  settings: {
    audioFeedback: boolean;
    stripAimId: boolean;
  };
  lastScan: {
    timestamp: string | number | Date;
    cleanCode: string;
    symbology: string;
    codeType: string;
    source: string;
    interKeyLatencyAvg?: number;
  } | null;
  simulateScan: (rawPayload: string) => void;
  simulateHardwareKeyWedge: (rawPayload: string) => void;
}

export const ScannerTestBenchTab: React.FC<Props> = ({
  testBarcodes,
  settings,
  lastScan,
  simulateScan,
  simulateHardwareKeyWedge
}) => (
  <div className="space-y-4">
    <Banner
      tone="ok"
      title="Ready for physical Datalogic Gryphon GD4500 scanning"
      action={
        <div className="text-right text-xs text-ok-ink space-y-0.5">
          <div>Audio beep: {settings.audioFeedback ? 'ON' : 'OFF'}</div>
          <div>AIM ID strip: {settings.stripAimId ? 'ON' : 'OFF'}</div>
        </div>
      }
    >
      Point your handheld 2D imager at any sample barcode below or simulate a decoded event.
    </Banner>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {testBarcodes.map((item) => (
        <Card key={item.id} className="flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between mb-2 gap-2">
              <Badge tone="neutral" className="font-code">{item.type}</Badge>
              <span className="text-xs text-brand-ink font-code">{item.symbology}</span>
            </div>
            <h4 className="text-xs font-semibold text-ink mb-1">{item.title}</h4>
            <p className="text-xs text-ink-muted">{item.description}</p>
          </div>

          <div className="flex flex-col items-center justify-center p-3 bg-sunken border border-line rounded-md">
            {item.qrDataUrl ? (
              <img
                src={item.qrDataUrl}
                alt={item.title}
                className="w-28 h-28 object-contain bg-surface p-1 rounded-sm border border-line"
              />
            ) : (
              <div className="w-28 h-28 flex items-center justify-center text-xs text-ink-muted">
                Generating...
              </div>
            )}
            <span className="mt-2 text-xs font-code text-ink bg-surface px-2 py-0.5 rounded-sm border border-line max-w-full truncate">
              {item.cleanCode}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={Play}
              onClick={() => simulateScan(item.rawPayload)}
              title="Simulate direct decoded scan event"
            >
              Direct scan
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={Cpu}
              onClick={() => simulateHardwareKeyWedge(item.rawPayload)}
              title="Simulate 10ms hardware keystroke burst"
            >
              Keystroke burst
            </Button>
          </div>
        </Card>
      ))}
    </div>

    {lastScan && (
      <Card stripe="ok" className="space-y-2 bg-sunken">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-ok-ink inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Last decoded barcode event</span>
          </span>
          <span className="text-ink-muted tabular-nums">
            {new Date(lastScan.timestamp).toLocaleTimeString()}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
          <div>
            <span className="text-ink-muted block">Decoded code</span>
            <span className="font-code font-semibold text-ink text-sm">{lastScan.cleanCode}</span>
          </div>
          <div>
            <span className="text-ink-muted block">Symbology</span>
            <span className="text-ok-ink font-medium">{lastScan.symbology}</span>
          </div>
          <div>
            <span className="text-ink-muted block">Classification</span>
            <span className="text-brand-ink font-medium">{lastScan.codeType}</span>
          </div>
          <div>
            <span className="text-ink-muted block">Interface / latency</span>
            <span className="text-ink font-medium">
              <Scan className="w-3 h-3 inline mr-1" />
              {lastScan.source}
              {lastScan.interKeyLatencyAvg ? ` (${lastScan.interKeyLatencyAvg.toFixed(1)}ms)` : ''}
            </span>
          </div>
        </div>
      </Card>
    )}
  </div>
);
