import React from 'react';
import { Cpu, Usb } from 'lucide-react';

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
      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
        Real-Time Scan History Buffer
      </h3>
      <span className="text-xs text-slate-500">
        Total captures: {scanHistory.length}
      </span>
    </div>

    {scanHistory.length === 0 ? (
      <div className="p-12 text-center text-slate-400 text-xs">
        No scans recorded in current session. Point your Gryphon GD4500 and scan a code.
      </div>
    ) : (
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Time</th>
              <th className="py-2.5 px-3">Clean Code</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Symbology</th>
              <th className="py-2.5 px-3">Interface</th>
              <th className="py-2.5 px-3">Raw Input</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-xs">
            {scanHistory.map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-500">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </td>
                <td className="py-2 px-3 font-bold text-slate-900">
                  {item.cleanCode}
                </td>
                <td className="py-2 px-3">
                  <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                    {item.codeType}
                  </span>
                </td>
                <td className="py-2 px-3 text-emerald-700">
                  {item.symbology}
                </td>
                <td className="py-2 px-3 text-amber-700">
                  {item.source}
                </td>
                <td className="py-2 px-3 text-slate-400 truncate max-w-[200px]" title={item.rawCode}>
                  {item.rawCode}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

export const ScannerSetupGuideTab: React.FC = () => (
  <div className="space-y-6 text-xs text-slate-700">
    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
      <h3 className="text-sm font-bold text-slate-900">
        Datalogic Gryphon GD4500 Quick Programming Reference
      </h3>
      <p className="leading-relaxed">
        The GD4500 corded imager works out of the box in <strong>USB Keyboard Wedge</strong> mode with zero drivers needed.
        To ensure optimal performance in automotive traceability, the scanner should be configured with standard Enter suffix.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="p-4 border border-slate-200 rounded-xl space-y-3">
        <h4 className="font-bold text-slate-900 flex items-center gap-2">
          <Usb className="w-4 h-4 text-blue-600" />
          <span>Mode 1: USB Keyboard Wedge (Recommended)</span>
        </h4>
        <p className="text-slate-600 leading-relaxed text-xs">
          1. Plug the Datalogic Gryphon GD4500 USB cable into your workstation.<br />
          2. Scan the <em>Restore USB Keyboard Default</em> barcode from the Datalogic Quick Reference Guide.<br />
          3. Scan the <em>Enter Suffix (CR/LF)</em> barcode.<br />
          4. The web app automatically listens for rapid keystroke bursts without requiring focus.
        </p>
      </div>

      <div className="p-4 border border-slate-200 rounded-xl space-y-3">
        <h4 className="font-bold text-slate-900 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-600" />
          <span>Mode 2: USB-COM (Virtual COM Port)</span>
        </h4>
        <p className="text-slate-600 leading-relaxed text-xs">
          1. Scan the <em>USB-COM Mode</em> programming barcode on the scanner.<br />
          2. Click the <strong>Connect USB-COM Port</strong> button in this modal.<br />
          3. Select the Datalogic device from the browser popup.<br />
          4. Scans will stream continuously even when the browser is completely in the background.
        </p>
      </div>
    </div>

    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-amber-900 text-xs">
      <p className="font-bold">Automotive Symbologies Configured:</p>
      <ul className="list-disc list-inside space-y-1 text-amber-800">
        <li><strong>Data Matrix (ECC 200)</strong>: Direct Part Marking (DPM) and laser etched serial tags on brake discs, engines, gears.</li>
        <li><strong>QR Code (Model 2)</strong>: Aggregated Mother Box label tags containing full component pedigree.</li>
        <li><strong>Ford AIAG B-10 Syntax</strong>: ISO/IEC 15434 data trailers with P/S/Q identifiers.</li>
      </ul>
    </div>
  </div>
);

export const ScannerSettingsTab: React.FC<{
  settings: ScannerSettings;
  updateSettings: (patch: Partial<ScannerSettings>) => void;
}> = ({ settings, updateSettings }) => (
  <div className="space-y-4 max-w-xl">
    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
      <div>
        <h4 className="text-xs font-bold text-slate-900">Hardware Wedge Listener</h4>
        <p className="text-xs text-slate-500">Capture background keystroke bursts from GD4500 USB</p>
      </div>
      <input
        type="checkbox"
        checked={settings.enabled}
        onChange={(e) => updateSettings({ enabled: e.target.checked })}
        className="w-4 h-4 text-blue-600 rounded"
      />
    </div>

    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
      <div>
        <h4 className="text-xs font-bold text-slate-900">Strip AIM Symbology Identifiers</h4>
        <p className="text-xs text-slate-500">Remove ]d1, ]Q1, ]C0 prefixes from decoded payloads</p>
      </div>
      <input
        type="checkbox"
        checked={settings.stripAimId}
        onChange={(e) => updateSettings({ stripAimId: e.target.checked })}
        className="w-4 h-4 text-blue-600 rounded"
      />
    </div>

    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
      <div>
        <h4 className="text-xs font-bold text-slate-900">Parse Automotive Structured Data</h4>
        <p className="text-xs text-slate-500">Extract pure serials from Ford AIAG, GS1, and JSON formats</p>
      </div>
      <input
        type="checkbox"
        checked={settings.parseStructuredData}
        onChange={(e) => updateSettings({ parseStructuredData: e.target.checked })}
        className="w-4 h-4 text-blue-600 rounded"
      />
    </div>

    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
      <div>
        <h4 className="text-xs font-bold text-slate-900">Audio Feedback (Good Read Tone)</h4>
        <p className="text-xs text-slate-500">Play authentic Datalogic 1800Hz-2400Hz frequency chime</p>
      </div>
      <input
        type="checkbox"
        checked={settings.audioFeedback}
        onChange={(e) => updateSettings({ audioFeedback: e.target.checked })}
        className="w-4 h-4 text-blue-600 rounded"
      />
    </div>

    <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
      <div>
        <h4 className="text-xs font-bold text-slate-900">Datalogic Green Spot™ Animation</h4>
        <p className="text-xs text-slate-500">Visual feedback simulating the physical green spot</p>
      </div>
      <input
        type="checkbox"
        checked={settings.greenSpotVisual}
        onChange={(e) => updateSettings({ greenSpotVisual: e.target.checked })}
        className="w-4 h-4 text-blue-600 rounded"
      />
    </div>

    <div className="p-3 border border-slate-200 rounded-lg space-y-1.5">
      <div className="flex justify-between items-center">
        <h4 className="text-xs font-bold text-slate-900">Hardware Burst Threshold (ms)</h4>
        <span className="text-xs font-mono font-bold text-blue-600">{settings.interCharThresholdMs} ms</span>
      </div>
      <p className="text-xs text-slate-500">Max delay between characters to separate scanner from human typing</p>
      <input
        type="range"
        min="20"
        max="80"
        value={settings.interCharThresholdMs}
        onChange={(e) => updateSettings({ interCharThresholdMs: parseInt(e.target.value, 10) })}
        className="w-full"
      />
    </div>
  </div>
);
