import React from 'react';
import { CheckCircle2, Cpu, Play, Sparkles } from 'lucide-react';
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
  <div className="space-y-6">
    <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Ready for Physical Datalogic Gryphon GD4500 Scanning</span>
          </h3>
        </div>
        <div className="text-right shrink-0">
          <span className="text-xs font-mono text-emerald-700 block">
            Audio Beep: {settings.audioFeedback ? 'ON' : 'OFF'}
          </span>
          <span className="text-xs font-mono text-emerald-700 block">
            AIM ID Strip: {settings.stripAimId ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>
    </div>

    {/* Grid of Scannable Barcodes */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {testBarcodes.map((item) => (
        <div
          key={item.id}
          className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                {item.type}
              </span>
              <span className="text-xs text-blue-600 font-mono">
                {item.symbology}
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-900 mb-1">{item.title}</h4>
            <p className="text-xs text-slate-500 mb-3">{item.description}</p>
          </div>

          <div className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-100 rounded-lg mb-3">
            {item.qrDataUrl ? (
              <img
                src={item.qrDataUrl}
                alt={item.title}
                className="w-32 h-32 object-contain bg-white p-1 rounded border border-slate-200 shadow-2xs"
              />
            ) : (
              <div className="w-32 h-32 flex items-center justify-center text-xs text-slate-400">
                Generating...
              </div>
            )}
            <span className="mt-2 text-xs font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200 max-w-full truncate">
              {item.cleanCode}
            </span>
          </div>

          {/* Simulation trigger buttons */}
          <div className="grid grid-cols-2 gap-2 mt-auto">
            <button
              type="button"
              onClick={() => simulateScan(item.rawPayload)}
              className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              title="Simulate direct decoded scan event"
            >
              <Play className="w-3 h-3" />
              <span>Direct Scan</span>
            </button>

            <button
              type="button"
              onClick={() => simulateHardwareKeyWedge(item.rawPayload)}
              className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
              title="Simulate 10ms hardware keystroke burst from scanner microcontroller"
            >
              <Cpu className="w-3 h-3" />
              <span>Keystroke Burst</span>
            </button>
          </div>
        </div>
      ))}
    </div>

    {/* Last Scan Feedback Display */}
    {lastScan && (
      <div className="p-4 bg-slate-900 text-white rounded-xl shadow-lg border border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Last Decoded Barcode Event</span>
          </span>
          <span className="text-slate-400 font-mono text-xs">
            {new Date(lastScan.timestamp).toLocaleTimeString()}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
          <div>
            <span className="text-slate-400 text-xs block">Decoded Code</span>
            <span className="font-mono font-bold text-white text-sm">{lastScan.cleanCode}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs block">Symbology</span>
            <span className="font-mono text-emerald-300">{lastScan.symbology}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs block">Classification</span>
            <span className="font-mono text-blue-300">{lastScan.codeType}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs block">Interface / Latency</span>
            <span className="font-mono text-amber-300">
              {lastScan.source}
              {lastScan.interKeyLatencyAvg ? ` (${lastScan.interKeyLatencyAvg.toFixed(1)}ms)` : ''}
            </span>
          </div>
        </div>
      </div>
    )}
  </div>
);
