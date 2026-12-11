import React from 'react';
import { CheckCircle, Download, Tag } from 'lucide-react';
import { MotherBox } from '../../types';
import { MotherBoxLabelPackage } from '../../utils/qrUtils';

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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3 print:hidden">
      <div>
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Tag className="w-4 h-4 text-blue-600" />
          <span>Individual Finished Goods Serial QR Stickers</span>
        </h4>
      </div>

      <button
        onClick={onDownloadAll}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Download All Unit QRs ({labelPackage.unitLabels.length})</span>
      </button>
    </div>

    {/* Serial Sticker Cards Grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {labelPackage.unitLabels.map((unit, uIdx) => (
        <div
          key={`${unit.serialNumber}-${unit.index || uIdx}`}
          className="border-2 border-slate-800 rounded-lg p-3 bg-white shadow-xs print:border-black print:rounded-none print:shadow-none print-avoid-break flex gap-3.5 items-center"
        >
          {/* 2D QR Code */}
          <div className="flex flex-col items-center justify-center p-1.5 border border-slate-300 rounded bg-slate-50 shrink-0">
            <img
              src={unit.qrDataUrl}
              alt={`QR for ${unit.serialNumber}`}
              className="w-24 h-24 object-contain"
            />
            <span className="font-mono text-xs font-bold text-slate-700 mt-0.5">
              #{unit.index} of {box.itemSerials.length}
            </span>
          </div>

          {/* Unit Details */}
          <div className="flex-1 min-w-0 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-1">
              <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-bold font-mono">
                UNIT #{unit.index}
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-300 flex items-center gap-0.5">
                <CheckCircle className="w-2.5 h-2.5" /> QC PASS
              </span>
            </div>

            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold block">
                Serial ID
              </span>
              <div className="font-mono text-xs font-extrabold text-slate-950 truncate">
                {unit.serialNumber}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold block">
                Part No & Name
              </span>
              <div className="font-mono text-xs font-bold text-slate-800 truncate">
                {unit.partNumber}
              </div>
              <div className="text-xs text-slate-600 truncate">
                {unit.productName}
              </div>
            </div>

            <div className="pt-1 border-t border-slate-200 flex justify-between text-xs text-slate-500 font-mono">
              <span>Date: {unit.productionDate}</span>
              <span>Box: {unit.boxId}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
