import React from 'react';
import { CheckCircle, Download, Tag } from 'lucide-react';
import { MotherBox } from '../../types';
import { MotherBoxLabelPackage } from '../../utils/qrUtils';
import { Badge, Button } from '../../../../ui';

interface UnitSerialStickersGridProps {
  box: MotherBox;
  labelPackage: MotherBoxLabelPackage;
  onDownloadAll: () => void;
}

export const UnitSerialStickersGrid: React.FC<UnitSerialStickersGridProps> = ({
  box,
  labelPackage,
  onDownloadAll
}) => (
  <div className="space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3 print:hidden">
      <h4 className="text-sm font-semibold text-ink flex items-center gap-2">
        <Tag className="w-4 h-4 text-brand" />
        <span>Individual finished goods serial QR stickers</span>
      </h4>

      <Button variant="secondary" size="sm" icon={Download} onClick={onDownloadAll}>
        Download all unit QRs ({labelPackage.unitLabels.length})
      </Button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {labelPackage.unitLabels.map((unit, uIdx) => (
        <div
          key={`${unit.serialNumber}-${unit.index || uIdx}`}
          className="border-2 border-ink rounded-md p-3 bg-surface print:bg-white print:border-ink print:rounded-none print-avoid-break flex gap-3.5 items-center"
        >
          <div className="flex flex-col items-center justify-center p-1.5 border border-line rounded-sm bg-sunken shrink-0">
            <img
              src={unit.qrDataUrl}
              alt={`QR for ${unit.serialNumber}`}
              className="w-24 h-24 object-contain"
            />
            <span className="font-code text-xs font-semibold text-ink mt-0.5 tabular-nums">
              #{unit.index} of {box.itemSerials.length}
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-1">
              <Badge tone="info" className="font-code">Unit #{unit.index}</Badge>
              <Badge tone="ok">
                <CheckCircle className="w-3 h-3" />
                <span>QC pass</span>
              </Badge>
            </div>

            <div>
              <span className="text-xs text-ink-muted block">Serial ID</span>
              <div className="font-code text-xs font-semibold text-ink truncate">
                {unit.serialNumber}
              </div>
            </div>

            <div>
              <span className="text-xs text-ink-muted block">Part no &amp; name</span>
              <div className="font-code text-xs font-semibold text-ink truncate">
                {unit.partNumber}
              </div>
              <div className="text-xs text-ink-muted truncate">{unit.productName}</div>
            </div>

            <div className="pt-1 border-t border-line flex justify-between text-xs text-ink-muted font-code">
              <span>Date: {unit.productionDate}</span>
              <span>Box: {unit.boxId}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
