import React, { useEffect, useState } from 'react';
import { MotherBox } from '../types';
import {
  generateCompleteBoxLabelPackage,
  MotherBoxLabelPackage,
  downloadDataUrlAsFile
} from '../utils/qrUtils';
import { Printer, Download, X, CheckCircle, Barcode } from 'lucide-react';
import { Badge, Button, Spinner, Tabs } from '../../../ui';
import { MotherBoxLabelCards } from './labels/MotherBoxLabelCards';
import { UnitSerialStickersGrid } from './labels/UnitSerialStickersGrid';

interface MotherQRLabelModalProps {
  box: MotherBox | null;
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'mother' | 'serials' | 'bundle';
  shift?: string;
}

export const MotherQRLabelModal: React.FC<MotherQRLabelModalProps> = ({
  box,
  isOpen,
  onClose,
  defaultTab = 'mother',
  shift = 'Shift A'
}) => {
  const [activeTab, setActiveTab] = useState<'mother' | 'serials' | 'bundle'>(defaultTab);
  const [labelPackage, setLabelPackage] = useState<MotherBoxLabelPackage | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (box && isOpen) {
      setIsLoading(true);
      generateCompleteBoxLabelPackage(box, shift)
        .then((pkg) => {
          setLabelPackage(pkg);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to generate box label package:', err);
          setIsLoading(false);
        });
    } else {
      setLabelPackage(null);
    }
  }, [box, isOpen, shift]);

  useEffect(() => {
    if (defaultTab) setActiveTab(defaultTab);
  }, [defaultTab]);

  if (!isOpen || !box) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadMotherQR = () => {
    if (!labelPackage?.motherQrDataUrl) return;
    downloadDataUrlAsFile(labelPackage.motherQrDataUrl, `${box.id}-MOTHER-QR`);
  };

  const handleDownloadAllSerialQRs = () => {
    if (!labelPackage) return;
    downloadDataUrlAsFile(labelPackage.motherQrDataUrl, `${box.id}-MOTHER-QR`);
    labelPackage.unitLabels.forEach((unit, idx) => {
      setTimeout(() => {
        downloadDataUrlAsFile(unit.qrDataUrl, `${unit.serialNumber}-SERIAL-QR`);
      }, (idx + 1) * 200);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-3 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-surface rounded-lg shadow-overlay border border-line w-full max-w-4xl overflow-hidden print:border-0 print:shadow-none print:max-w-none print:w-full">
        {/* Header - Hidden during print */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-line bg-sunken gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-ink">
                  Printable QR labels &amp; serial tags
                </h3>
                <Badge tone="ok">
                  <CheckCircle className="w-3 h-3" />
                  <span>Box complete ({box.itemSerials.length}/{box.boxCapacity} pcs)</span>
                </Badge>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Box Mother QR: <strong className="font-code text-ink">{box.id}</strong> · {box.productName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" icon={Printer} onClick={handlePrint} disabled={isLoading}>
              Print labels
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleDownloadMotherQR}
              disabled={isLoading}
              title="Save Mother QR as PNG"
            >
              Save QR
            </Button>
            <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Close" />
          </div>
        </div>

        {/* View Selection Tabs - Hidden during print */}
        <div className="px-6 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-3 pt-1 print:hidden">
          <Tabs
            value={activeTab}
            onChange={(id) => setActiveTab(id as typeof activeTab)}
            className="border-b-0"
            tabs={[
              { id: 'mother', label: 'Mother box labels (carton + inlay)' },
              { id: 'serials', label: 'Unit serial stickers', count: box.itemSerials.length },
              { id: 'bundle', label: 'Full print bundle (mother + serials)' }
            ]}
          />
          <span className="text-xs text-ink-muted py-2">
            ISO/IEC 18004 · IATF 16949
          </span>
        </div>

        {/* Printable Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto print:max-h-none print:p-4 print:overflow-visible space-y-6">
          {isLoading ? (
            <div className="p-16 flex flex-col items-center justify-center space-y-3 text-ink-muted">
              <Spinner size="md" />
              <p className="text-xs font-medium">
                Generating QR codes for box and serial units...
              </p>
            </div>
          ) : !labelPackage ? (
            <div className="p-12 text-center text-xs text-danger-ink">
              Failed to generate label package.
            </div>
          ) : (
            <>
              {(activeTab === 'mother' || activeTab === 'bundle') && (
                <MotherBoxLabelCards box={box} labelPackage={labelPackage} shift={shift} />
              )}

              {activeTab === 'bundle' && (
                <div className="print-page-break border-t-2 border-dashed border-line pt-6">
                  <div className="flex items-center justify-between pb-2 text-ink-muted text-xs font-semibold">
                    <span>Part 2: Individual unit serial labels for this box</span>
                    <span>{box.itemSerials.length} pieces total</span>
                  </div>
                </div>
              )}

              {(activeTab === 'serials' || activeTab === 'bundle') && (
                <UnitSerialStickersGrid
                  box={box}
                  labelPackage={labelPackage}
                  onDownloadAll={handleDownloadAllSerialQRs}
                />
              )}
            </>
          )}
        </div>

        {/* Modal Footer - Hidden during print */}
        <div className="px-6 py-3 bg-sunken border-t border-line flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-ink-muted print:hidden">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-ok" aria-hidden="true" />
            <span>
              Mother Box ID: <strong className="font-code text-ink">{box.id}</strong> · Encloses{' '}
              {box.itemSerials.length} unique serial IDs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" icon={Printer} onClick={handlePrint} disabled={isLoading}>
              Print {activeTab === 'mother' ? 'mother labels' : activeTab === 'serials' ? 'serial stickers' : 'all labels'}
            </Button>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
