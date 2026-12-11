import React, { useState, useEffect } from 'react';
import { useDatalogicScanner } from '../context/DatalogicScannerContext';
import { DatalogicScanEvent } from '../types';
import { CheckCircle2, Scan, Zap } from 'lucide-react';

export const DatalogicGreenSpotIndicator: React.FC = () => {
  const { scannerService } = useDatalogicScanner();
  const [activeEvent, setActiveEvent] = useState<DatalogicScanEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const unsub = scannerService.onGreenSpot((event) => {
      setActiveEvent(event);
      setVisible(true);

      const timer = setTimeout(() => {
        setVisible(false);
      }, 2600);

      return () => clearTimeout(timer);
    });

    return () => unsub();
  }, [scannerService]);

  if (!visible || !activeEvent) return null;

  const symbologyLabel = activeEvent.symbology.replace(/_/g, ' ');

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 ease-out animate-bounce-short">
      <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-900/95 backdrop-blur-md text-white rounded-full shadow-2xl border border-emerald-500/50 ring-4 ring-emerald-500/20">
        {/* Datalogic Patented Green Spot Indicator */}
        <div className="relative flex items-center justify-center shrink-0">
          <div className="w-5 h-5 rounded-full bg-emerald-500 shadow-lg shadow-emerald-400/80 animate-ping absolute opacity-75" />
          <div className="w-5 h-5 rounded-full bg-emerald-400 border-2 border-white flex items-center justify-center shadow-inner relative z-10">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-emerald-400 font-mono tracking-wide">
            DATALOGIC GD4500
          </span>
          <span className="text-slate-500">•</span>
          <span className="font-semibold text-slate-200">
            {activeEvent.codeType === 'FG_SERIAL'
              ? 'FG Unit'
              : activeEvent.codeType === 'MOTHER_BOX'
              ? 'Mother Box'
              : 'Barcode'}
            :
          </span>
          <span className="font-mono font-bold text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
            {activeEvent.cleanCode}
          </span>
          <span className="text-xs text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800 font-medium">
            {symbologyLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

