import React, { useEffect, useState } from 'react';
import { MotherBox } from '../types';
import {
  Printer,
  Download,
  X,
  CheckCircle,
  Box,
  Tag,
  Layers,
  Barcode
} from 'lucide-react';
import { MotherBoxLabelCards } from './labels/MotherBoxLabelCards';
import { UnitSerialStickersGrid } from './labels/UnitSerialStickersGrid';

import {
  generateCompleteBoxLabelPackage,
  MotherBoxLabelPackage,
  downloadDataUrlAsFile
} from '../utils/qrUtils';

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

  // Generate complete QR package (Mother QR + All unique serial ID QRs)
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

  // Sync tab if defaultTab changes
  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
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
    // Download mother QR
    downloadDataUrlAsFile(labelPackage.motherQrDataUrl, `${box.id}-MOTHER-QR`);

    // Download each unit serial QR with slight delay to prevent browser block
    labelPackage.unitLabels.forEach((unit, idx) => {
      setTimeout(() => {
        downloadDataUrlAsFile(unit.qrDataUrl, `${unit.serialNumber}-SERIAL-QR`);
      }, (idx + 1) * 200);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden print:border-none print:shadow-none print:max-w-none print:w-full">
        {/* Header - Hidden during print */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Printable QR Labels & Serial Tags
                </h3>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Box Complete ({box.itemSerials.length}/{box.boxCapacity} Pcs)
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Box Mother QR: <strong className="font-mono text-slate-800">{box.id}</strong> • {box.productName}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Labels</span>
            </button>

            <div className="relative group">
              <button
                onClick={handleDownloadMotherQR}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                title="Save Mother QR as PNG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save QR</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Selection Tabs - Hidden during print */}
        <div className="px-6 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('mother')}
              className={`flex items-center gap-2 py-2.5 px-3 border-b-2 font-bold text-xs transition-all ${
                activeTab === 'mother'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Box className="w-4 h-4" />
              <span>Mother Box Labels (Carton + Inlay)</span>
            </button>

            <button
              onClick={() => setActiveTab('serials')}
              className={`flex items-center gap-2 py-2.5 px-3 border-b-2 font-bold text-xs transition-all ${
                activeTab === 'serials'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>Unit Serial Stickers ({box.itemSerials.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bundle')}
              className={`flex items-center gap-2 py-2.5 px-3 border-b-2 font-bold text-xs transition-all ${
                activeTab === 'bundle'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Full Print Bundle (Mother + Serials)</span>
            </button>
          </div>

          <div className="text-xs text-slate-400 py-2">
            Standard 2D Barcode (ISO/IEC 18004 • IATF 16949)
          </div>
        </div>

        {/* Modal Body / Printable Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto print:max-h-none print:p-4 print:overflow-visible space-y-6">
          {isLoading ? (
            <div className="p-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold">Generating high-density QR codes for box and all serial units...</p>
            </div>
          ) : !labelPackage ? (
            <div className="p-12 text-center text-xs text-red-600">Failed to generate label package.</div>
          ) : (
            <>
              {/* TAB 1: MOTHER BOX LABELS */}
              {(activeTab === 'mother' || activeTab === 'bundle') && (
                <MotherBoxLabelCards box={box} labelPackage={labelPackage} shift={shift} />
              )}

              {/* Page break between Mother Carton Label and Individual Serial Stickers in Bundle print */}
              {activeTab === 'bundle' && (
                <div className="print-page-break border-t-2 border-dashed border-slate-200 pt-6">
                  <div className="flex items-center justify-between pb-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    <span>Part 2: Individual Unit Serial Labels for this Box</span>
                    <span>{box.itemSerials.length} Pieces Total</span>
                  </div>
                </div>
              )}

              {/* TAB 2: INDIVIDUAL UNIT SERIAL LABELS */}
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
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-600 print:hidden">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              Mother Box ID: <strong className="font-mono text-slate-900">{box.id}</strong> • Encloses {box.itemSerials.length} unique serial IDs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print {activeTab === 'mother' ? 'Mother Labels' : activeTab === 'serials' ? 'Serial Stickers' : 'All Labels'}</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
