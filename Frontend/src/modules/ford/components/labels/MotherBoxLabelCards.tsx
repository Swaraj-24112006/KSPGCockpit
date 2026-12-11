import React from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { MotherBox } from '../../types';
import { COMPANY_INFO } from '../../constants/company';
import { MotherBoxLabelPackage } from '../../utils/qrUtils';

interface MotherBoxLabelCardsProps {
  box: MotherBox;
  labelPackage: MotherBoxLabelPackage;
  shift: string;
}

export const MotherBoxLabelCards: React.FC<MotherBoxLabelCardsProps> = ({
  box,
  labelPackage,
  shift
}) => (
  <div className="space-y-6 print:space-y-6">
    {/* LABEL 1: EXTERIOR CARTON SHIPPING & TRACEABILITY LABEL */}
    <div className="border-2 border-slate-900 rounded-xl p-6 bg-white shadow-xs print:border-black print:rounded-none print:shadow-none print-avoid-break">
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 bg-slate-950 text-white text-xs font-mono font-bold tracking-wider rounded-xs">
            LABEL 1: EXTERIOR
          </span>
          <div>
            <h4 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">
              {COMPANY_INFO.name}
            </h4>
            <span className="text-xs text-slate-500 uppercase font-semibold">
              {COMPANY_INFO.addressLine1}, {COMPANY_INFO.city} • Takwe Plant • IATF 16949
            </span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-xs font-mono font-extrabold text-slate-900 block">
            CAPACITY: {box.itemSerials.length} / {box.boxCapacity} UNITS
          </span>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300">
            100% SEALED & VERIFIED
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Left: Mother QR Code */}
        <div className="flex flex-col items-center justify-center p-3 border border-slate-300 rounded-lg bg-slate-50/70">
          <img
            src={labelPackage.motherQrDataUrl}
            alt={`Mother QR Code for ${box.id}`}
            className="w-44 h-44 object-contain"
          />
          <span className="mt-2 font-mono text-xs font-extrabold text-slate-950 tracking-wider">
            {box.id}
          </span>
          <span className="text-xs text-slate-500">Scan at Primary Dispatch</span>
        </div>

        {/* Right 2 cols: Box & Product Specifications */}
        <div className="md:col-span-2 space-y-3 text-xs">
          <div>
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">
              Finished Good Description
            </span>
            <div className="text-base font-extrabold text-slate-900 leading-tight">
              {box.productName}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-xs text-slate-500 uppercase font-bold block">
                Automotive Part Number
              </span>
              <div className="font-mono text-sm font-extrabold text-slate-900">
                {box.partNumber}
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-xs text-slate-500 uppercase font-bold block">
                Box-Level Mother QR ID
              </span>
              <div className="font-mono text-sm font-extrabold text-blue-700">
                {box.id}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs pt-1">
            <div className="p-2 bg-slate-50/50 rounded border border-slate-200/80">
              <span className="text-slate-400 block text-xs">Production Date</span>
              <span className="font-bold text-slate-800">{box.productionDate}</span>
            </div>
            <div className="p-2 bg-slate-50/50 rounded border border-slate-200/80">
              <span className="text-slate-400 block text-xs">Shift & Timestamp</span>
              <span className="font-semibold text-slate-800">
                {shift} • {box.packedAt.slice(11, 16)}
              </span>
            </div>
            <div className="p-2 bg-slate-50/50 rounded border border-slate-200/80">
              <span className="text-slate-400 block text-xs">Packing In-Charge</span>
              <span className="font-semibold text-slate-800 truncate block">
                {box.packedBy}
              </span>
            </div>
          </div>

          {/* Footer certification banner */}
          <div className="pt-2.5 border-t border-slate-200 flex flex-wrap justify-between items-center text-xs text-slate-600 gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>IATF 16949 Compliant • Affix Securely on Carton Exterior</span>
            </div>
            <span className="font-mono font-bold text-slate-900">
              TOTAL: {box.itemSerials.length} PCS ENCLOSED
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* LABEL 2: INTERIOR CHECKLIST INLAY LABEL */}
    <div className="border-2 border-dashed border-slate-500 rounded-xl p-6 bg-white shadow-xs print:border-black print:border-solid print:rounded-none print:shadow-none print-avoid-break">
      <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2.5 mb-3.5">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-blue-700 text-white text-xs font-mono font-bold tracking-wider rounded-xs">
            LABEL 2: INSIDE BOX
          </span>
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase">
              Interior Component Traceability Inlay
            </h4>
            <span className="text-xs text-slate-500">
              Store directly inside carton with packed automotive components
            </span>
          </div>
        </div>
        <span className="text-xs font-mono font-bold text-slate-700">
          Enclosed Serial Register ({box.itemSerials.length} Units)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        {/* Mini QR Verification */}
        <div className="flex flex-col items-center justify-center p-2.5 border border-slate-200 rounded-lg bg-slate-50">
          <img
            src={labelPackage.motherQrDataUrl}
            alt={`QR ${box.id}`}
            className="w-28 h-28 object-contain"
          />
          <span className="font-mono text-xs font-bold text-slate-700 mt-1">
            {box.id}
          </span>
          <span className="text-xs text-slate-400 text-center">
            Internal Inlay Copy
          </span>
        </div>

        {/* Serialized Item List inside this Mother Box */}
        <div className="md:col-span-3 space-y-2.5 text-xs">
          <div className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-200 text-xs">
            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold">
                Part Reference
              </span>
              <p className="font-bold text-slate-900">{box.productName}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 uppercase font-semibold">
                Part Number
              </span>
              <p className="font-mono font-bold text-slate-800">{box.partNumber}</p>
            </div>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block mb-1">
              Individual Serial Numbers Packed in this Box:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {labelPackage.unitLabels.map((unit, uIdx) => (
                <div
                  key={`${unit.serialNumber}-${unit.index || uIdx}`}
                  className="flex items-center gap-2 p-1.5 bg-slate-50 rounded border border-slate-200 text-xs font-mono text-slate-800"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold shrink-0">
                    {unit.index}
                  </span>
                  <span className="font-bold text-slate-900 truncate">
                    {unit.serialNumber}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-between text-xs text-slate-500">
            <span>Packed on: <strong>{box.productionDate}</strong></span>
            <span>Operator: <strong>{box.packedBy}</strong></span>
            <span>Standard: <strong>IATF 16949 / ISO 9001</strong></span>
          </div>
        </div>
      </div>
    </div>
  </div>
);
