import React from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { MotherBox } from '../../types';
import { COMPANY_INFO } from '../../constants/company';
import { MotherBoxLabelPackage } from '../../utils/qrUtils';
import { Badge } from '../../../../ui';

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
    <div className="border-2 border-ink rounded-lg p-6 bg-surface print:bg-white print:border-ink print:rounded-none print-avoid-break">
      <div className="flex items-center justify-between border-b-2 border-ink pb-3 mb-4 gap-3">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 bg-ink text-white text-xs font-code font-semibold rounded-sm">
            Label 1: Exterior
          </span>
          <div>
            <h4 className="text-sm font-semibold text-ink">{COMPANY_INFO.name}</h4>
            <span className="text-xs text-ink-muted font-medium">
              {COMPANY_INFO.addressLine1}, {COMPANY_INFO.city} · Takwe Plant · IATF 16949
            </span>
          </div>
        </div>
        <div className="text-right space-y-1">
          <span className="text-xs font-code font-semibold text-ink block tabular-nums">
            Capacity: {box.itemSerials.length} / {box.boxCapacity} units
          </span>
          <Badge tone="ok">100% sealed &amp; verified</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="flex flex-col items-center justify-center p-3 border border-line rounded-md bg-sunken">
          <img
            src={labelPackage.motherQrDataUrl}
            alt={`Mother QR Code for ${box.id}`}
            className="w-44 h-44 object-contain"
          />
          <span className="mt-2 font-code text-xs font-semibold text-ink">{box.id}</span>
          <span className="text-xs text-ink-muted">Scan at primary dispatch</span>
        </div>

        <div className="md:col-span-2 space-y-3 text-xs">
          <div>
            <span className="text-xs text-ink-muted font-medium block">
              Finished good description
            </span>
            <div className="text-base font-semibold text-ink leading-tight">
              {box.productName}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-2.5 bg-sunken rounded-md border border-line">
              <span className="text-xs text-ink-muted font-medium block">
                Automotive part number
              </span>
              <div className="font-code text-sm font-semibold text-ink">
                {box.partNumber}
              </div>
            </div>

            <div className="p-2.5 bg-sunken rounded-md border border-line">
              <span className="text-xs text-ink-muted font-medium block">
                Box-level Mother QR ID
              </span>
              <div className="font-code text-sm font-semibold text-brand-ink">
                {box.id}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs pt-1">
            <div className="p-2 bg-sunken rounded-sm border border-line">
              <span className="text-ink-muted block">Production date</span>
              <span className="font-semibold text-ink">{box.productionDate}</span>
            </div>
            <div className="p-2 bg-sunken rounded-sm border border-line">
              <span className="text-ink-muted block">Shift &amp; timestamp</span>
              <span className="font-semibold text-ink">
                {shift} · {box.packedAt.slice(11, 16)}
              </span>
            </div>
            <div className="p-2 bg-sunken rounded-sm border border-line">
              <span className="text-ink-muted block">Packing in-charge</span>
              <span className="font-semibold text-ink truncate block">{box.packedBy}</span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-line flex flex-wrap justify-between items-center text-xs text-ink-muted gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-ok" />
              <span>IATF 16949 compliant · Affix securely on carton exterior</span>
            </div>
            <span className="font-semibold text-ink tabular-nums">
              Total: {box.itemSerials.length} pcs enclosed
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* LABEL 2: INTERIOR CHECKLIST INLAY LABEL */}
    <div className="border-2 border-dashed border-ink-muted rounded-lg p-6 bg-surface print:bg-white print:border-ink print:border-solid print:rounded-none print-avoid-break">
      <div className="flex items-center justify-between border-b-2 border-ink pb-2.5 mb-3.5 gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="info">Label 2: Inside box</Badge>
          <div>
            <h4 className="text-xs font-semibold text-ink">
              Interior component traceability inlay
            </h4>
            <span className="text-xs text-ink-muted">
              Store directly inside carton with packed automotive components
            </span>
          </div>
        </div>
        <span className="text-xs font-medium text-ink tabular-nums">
          Enclosed serial register ({box.itemSerials.length} units)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        <div className="flex flex-col items-center justify-center p-2.5 border border-line rounded-md bg-sunken">
          <img
            src={labelPackage.motherQrDataUrl}
            alt={`QR ${box.id}`}
            className="w-28 h-28 object-contain"
          />
          <span className="font-code text-xs font-semibold text-ink mt-1">{box.id}</span>
          <span className="text-xs text-ink-muted text-center">Internal inlay copy</span>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-xs">
          <div className="flex justify-between items-center bg-sunken p-2 rounded-sm border border-line">
            <div>
              <span className="text-xs text-ink-muted font-medium">Part reference</span>
              <p className="font-semibold text-ink">{box.productName}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-ink-muted font-medium">Part number</span>
              <p className="font-code font-semibold text-ink">{box.partNumber}</p>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-ink block mb-1">
              Individual serial numbers packed in this box:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {labelPackage.unitLabels.map((unit, uIdx) => (
                <div
                  key={`${unit.serialNumber}-${unit.index || uIdx}`}
                  className="flex items-center gap-2 p-1.5 bg-sunken rounded-sm border border-line text-xs text-ink"
                >
                  <Badge tone="info" className="tabular-nums">{unit.index}</Badge>
                  <span className="font-code font-semibold text-ink truncate">
                    {unit.serialNumber}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-ok ml-auto shrink-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-line flex justify-between text-xs text-ink-muted">
            <span>Packed on: <strong className="font-semibold text-ink">{box.productionDate}</strong></span>
            <span>Operator: <strong className="font-semibold text-ink">{box.packedBy}</strong></span>
            <span>Standard: <strong className="font-semibold text-ink">IATF 16949 / ISO 9001</strong></span>
          </div>
        </div>
      </div>
    </div>
  </div>
);
