import React, { useState, useEffect } from 'react';
import { useDatalogicScanner } from '../context/DatalogicScannerContext';
import { DatalogicScanEvent } from '../types';
import { CheckCircle2 } from 'lucide-react';
import { Badge } from '../../../ui';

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
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <div className="flex items-center gap-3 px-4 py-2.5 bg-ink text-white rounded-lg shadow-overlay border border-ok">
        <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-ok font-code">Datalogic GD4500</span>
          <span className="text-ink-faint">·</span>
          <span className="font-medium">
            {activeEvent.codeType === 'FG_SERIAL'
              ? 'FG unit'
              : activeEvent.codeType === 'MOTHER_BOX'
              ? 'Mother box'
              : 'Barcode'}
            :
          </span>
          <span className="font-code font-semibold text-white px-2 py-0.5 rounded-sm bg-ink-muted/20 border border-line/30">
            {activeEvent.cleanCode}
          </span>
          <Badge tone="ok">{symbologyLabel}</Badge>
        </div>
      </div>
    </div>
  );
};
