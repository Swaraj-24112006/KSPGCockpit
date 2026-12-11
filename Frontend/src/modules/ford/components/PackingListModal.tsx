import React, { useEffect, useState } from 'react';
import { DispatchBatch, SisterConcernDispatchBatch, MotherBox } from '../types';
import { generateQRDataUrl } from '../utils/qrUtils';
import { useLanguage } from '../context/LanguageContext';
import { COMPANY_INFO } from '../constants/company';
import { Printer, X, FileText } from 'lucide-react';
import { Badge, Button, Table, Td, Th, Tr } from '../../../ui';
import { cx } from '../../../lib/cx';

interface PackingListModalProps {
  dispatch: DispatchBatch | SisterConcernDispatchBatch | null;
  boxes: MotherBox[];
  isOpen: boolean;
  onClose: () => void;
  isSisterConcernDispatch?: boolean;
}

type DocLanguage = 'de' | 'en' | 'dual';

export const PackingListModal: React.FC<PackingListModalProps> = ({
  dispatch,
  boxes,
  isOpen,
  onClose,
  isSisterConcernDispatch = false
}) => {
  const { language } = useLanguage();
  const [manifestQr, setManifestQr] = useState<string>('');
  const [docLang, setDocLang] = useState<DocLanguage>(() => {
    if (isSisterConcernDispatch) return 'de';
    return language === 'de' ? 'de' : 'en';
  });

  useEffect(() => {
    if (isSisterConcernDispatch) setDocLang('de');
    else setDocLang(language === 'de' ? 'de' : 'en');
  }, [isSisterConcernDispatch, language, isOpen]);

  useEffect(() => {
    if (dispatch) {
      const invoiceNo = 'invoiceNumber' in dispatch ? dispatch.invoiceNumber : dispatch.scInvoiceNumber;
      generateQRDataUrl(`PACKING-LIST:${invoiceNo}:${dispatch.dispatchDate}:${dispatch.boxIds.length}-BOXES`)
        .then((url) => setManifestQr(url));
    }
  }, [dispatch]);

  if (!isOpen || !dispatch) return null;

  const invoiceNo = 'invoiceNumber' in dispatch ? dispatch.invoiceNumber : dispatch.scInvoiceNumber;
  const customerName = 'customerName' in dispatch ? dispatch.customerName : dispatch.finalCustomerName;
  const customerAddress = 'customerAddress' in dispatch ? dispatch.customerAddress : dispatch.finalCustomerAddress;
  const customerEmail = 'customerEmail' in dispatch ? dispatch.customerEmail : dispatch.finalCustomerEmail;
  const dispatchType = 'dispatchType' in dispatch ? dispatch.dispatchType : 'SISTER_CONCERN_TO_CUSTOMER';

  const dispatchedBoxes = boxes.filter((b) => dispatch.boxIds.includes(b.id));
  const totalUnits = dispatchedBoxes.reduce((acc, b) => acc + b.itemSerials.length, 0);

  const labels = {
    de: {
      modalTitle: 'Automatisierter Lieferschein / Packliste',
      modalSubtitle: 'Automatisch bei Abschluss des Warenausgangs generiert',
      printBtn: 'Lieferschein drucken',
      companyHeader: isSisterConcernDispatch
        ? 'Schwestergesellschaft Niederlassung Deutschland - Distributionszentrum'
        : COMPANY_INFO.name,
      companySub: isSisterConcernDispatch
        ? 'Logistikzentrum Südwest, Industriestraße 12, 70565 Stuttgart · IATF 16949 / VDA 6.1'
        : `${COMPANY_INFO.addressLine1}, ${COMPANY_INFO.city}, ${COMPANY_INFO.state} ${COMPANY_INFO.pincode}, ${COMPANY_INFO.country} · Tel: ${COMPANY_INFO.phone}`,
      docTitle: 'Offizieller Lieferschein & Rückverfolgbarkeits-Manifest',
      scanVerify: 'Scan zur Echtheitsprüfung',
      consignee: 'Warenempfänger / Kundendaten (OEM):',
      invoiceNo: 'Lieferschein-Nr. / Rechnung:',
      dispatchDate: 'Lieferdatum:',
      nature: 'Versandart:',
      natureDirect: 'Direktlieferung an OEM-Kunden',
      natureIntercompany: 'Konzerninterner Transfer (Werk an Schwesterunternehmen)',
      natureSisterConcern: 'Schwestergesellschaft Warenausgang an Endkunden',
      vehicle: 'Fahrzeug / Spedition:',
      factoryRef: 'Ursprüngliche Werksrechnung:',
      tableTitle: 'Versendete Mutterkisten & FG-QR-Einzelseriennummern',
      tableSummary: `Gesamt: ${dispatchedBoxes.length} Kisten (${totalUnits} Fertigerzeugnisse)`,
      thPos: 'Pos.',
      thBoxId: 'Mutterkisten-QR-ID',
      thProduct: 'Produktbezeichnung & Sachnummer',
      thQty: 'Packmenge',
      thSerials: 'Enthaltene FG-QR-Einzelseriennummern',
      grandTotal: 'Gesamtmenge versendet:',
      verified: '100% lückenlose Rückverfolgbarkeit geprüft (IATF 16949 / VDA)',
      notes: 'Versandhinweise / Speditionsinstruktionen:',
      defaultNotes: 'Präzisions-Automobilteile. Unversehrtheit des Mutter-QR-Siegels bei Anlieferung prüfen.',
      preparedBy: 'Erstellt & Geprüft durch',
      stamp: 'Logistik-Freigabestempel',
      stampValue: 'Qualitäts- & Warenausgangsprüfung',
      footer: 'Offizielles Rückverfolgbarkeits-Dokument · VDA 4913 & IATF 16949',
      close: 'Schließen',
      pieces: 'Stk.',
      prodDate: 'Prod-Datum:'
    },
    en: {
      modalTitle: 'Automated packing list / dispatch challan',
      modalSubtitle: 'Generated automatically upon dispatch completion',
      printBtn: 'Print packing list',
      companyHeader: isSisterConcernDispatch
        ? 'Sister Concern Hub - Distribution Division'
        : COMPANY_INFO.name,
      companySub: isSisterConcernDispatch
        ? 'Regional Logistics Hub, Stuttgart/Frankfurt · Intercompany Distribution Center'
        : `${COMPANY_INFO.addressLine1}, ${COMPANY_INFO.city}, ${COMPANY_INFO.state} ${COMPANY_INFO.pincode}, ${COMPANY_INFO.country} · Phone: ${COMPANY_INFO.phone}`,
      docTitle: 'Official dispatch packing list & traceability manifest',
      scanVerify: 'Scan for verification',
      consignee: 'Consignee / customer details:',
      invoiceNo: 'Invoice / challan no:',
      dispatchDate: 'Dispatch date:',
      nature: 'Dispatch nature:',
      natureDirect: 'Direct OEM sale',
      natureIntercompany: 'Intercompany transfer (factory to sister concern)',
      natureSisterConcern: 'Sister concern dispatch to customer',
      vehicle: 'Vehicle / transporter:',
      factoryRef: 'Original factory invoice ref:',
      tableTitle: 'Dispatched boxes & FG QR code serial numbers',
      tableSummary: `Total: ${dispatchedBoxes.length} boxes (${totalUnits} finished goods units)`,
      thPos: '#',
      thBoxId: 'Mother box QR ID',
      thProduct: 'Product description & part no',
      thQty: 'Packed qty',
      thSerials: 'Enclosed FG QR serial numbers',
      grandTotal: 'Grand total units dispatched:',
      verified: '100% traceability verified',
      notes: 'Dispatch notes / instructions:',
      defaultNotes: 'Ensure careful handling. Check mother QR seal integrity on receipt.',
      preparedBy: 'Prepared & checked by',
      stamp: 'Authorized logistics stamp',
      stampValue: 'Quality & gate pass',
      footer: 'Official traceability packing list · IATF 16949 traceability standard',
      close: 'Close',
      pieces: 'pcs',
      prodDate: 'Prod date:'
    },
    dual: {
      modalTitle: 'Lieferschein & packing list (DE / EN)',
      modalSubtitle: 'Bilingual delivery note & dispatch manifest',
      printBtn: 'Drucken / Print',
      companyHeader: isSisterConcernDispatch
        ? 'Schwestergesellschaft / Sister Concern Hub (DE)'
        : COMPANY_INFO.name,
      companySub: isSisterConcernDispatch
        ? 'Logistikzentrum Stuttgart/Frankfurt · IATF 16949 / VDA 6.1'
        : `${COMPANY_INFO.addressLine1}, ${COMPANY_INFO.city} · Phone: ${COMPANY_INFO.phone}`,
      docTitle: 'Offizieller Lieferschein / Official dispatch packing list',
      scanVerify: 'Scan zur Prüfung / Verification',
      consignee: 'Warenempfänger / Consignee:',
      invoiceNo: 'Lieferschein-Nr. / Invoice:',
      dispatchDate: 'Lieferdatum / Date:',
      nature: 'Versandart / Nature:',
      natureDirect: 'Direktlieferung / Direct OEM sale',
      natureIntercompany: 'Transfer Schwesterunternehmen / Intercompany',
      natureSisterConcern: 'Schwestergesellschaft Warenausgang / Customer dispatch',
      vehicle: 'Fahrzeug / Vehicle:',
      factoryRef: 'Werksrechnung / Factory ref:',
      tableTitle: 'Versendete Kisten & Seriennummern / Dispatched boxes & serials',
      tableSummary: `Gesamt / Total: ${dispatchedBoxes.length} (${totalUnits} pcs)`,
      thPos: '#',
      thBoxId: 'Box QR ID',
      thProduct: 'Produkt / Product & part no',
      thQty: 'Menge / Qty',
      thSerials: 'Einzelseriennummern / Enclosed serials',
      grandTotal: 'Gesamtmenge / Grand total:',
      verified: '100% Rückverfolgbarkeit geprüft / Verified',
      notes: 'Versandhinweise / Dispatch notes:',
      defaultNotes: 'Unversehrtheit des Mutter-QR-Siegels prüfen / Check seal on receipt.',
      preparedBy: 'Erstellt durch / Prepared by',
      stamp: 'Freigabestempel / Authorized stamp',
      stampValue: 'Qualitätsfreigabe / Quality release',
      footer: 'IATF 16949 / VDA 4913 · Dual language (DE / EN)',
      close: 'Schließen / Close',
      pieces: 'pcs',
      prodDate: 'Date:'
    }
  }[docLang];

  const getDispatchNatureText = () => {
    if (dispatchType === 'DIRECT_SALE') return labels.natureDirect;
    if (dispatchType === 'SISTER_CONCERN') return labels.natureIntercompany;
    return labels.natureSisterConcern;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-surface rounded-lg shadow-overlay border border-line w-full max-w-4xl overflow-hidden print:border-0 print:shadow-none print:max-w-none print:w-full">
        {/* Header - Hidden on print */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-line bg-sunken print:hidden gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-ink">{labels.modalTitle}</h3>
                <Badge tone="info" className="font-code">{invoiceNo}</Badge>
                {isSisterConcernDispatch && <Badge tone="warn">DE Hub</Badge>}
              </div>
              <p className="text-xs text-ink-muted">{labels.modalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-surface border border-line rounded-md p-0.5 text-xs">
              {(['de', 'en', 'dual'] as DocLanguage[]).map((langOpt) => (
                <button
                  key={langOpt}
                  type="button"
                  onClick={() => setDocLang(langOpt)}
                  className={cx(
                    'px-2 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                    docLang === langOpt ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {langOpt === 'dual' ? 'Dual' : langOpt.toUpperCase()}
                </button>
              ))}
            </div>

            <Button variant="primary" size="sm" icon={Printer} onClick={() => window.print()}>
              {labels.printBtn}
            </Button>
            <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Close" />
          </div>
        </div>

        {/* Printable Document */}
        <div className="p-8 max-h-[75vh] overflow-y-auto print:max-h-none print:p-4 space-y-6 text-ink">
          <div className="flex justify-between items-start border-b-2 border-ink pb-4 gap-4">
            <div>
              <span className="font-semibold text-lg text-ink block">{labels.companyHeader}</span>
              <p className="text-xs text-ink-muted mt-1 max-w-xl">{labels.companySub}</p>
              <div className="inline-block mt-2 px-2.5 py-1 bg-ink text-white text-xs font-semibold rounded-sm">
                {labels.docTitle}
              </div>
            </div>

            <div className="text-right flex flex-col items-end shrink-0">
              {manifestQr && (
                <img src={manifestQr} alt="Invoice QR" className="w-20 h-20 border border-line p-1 mb-1" />
              )}
              <span className="text-xs font-code text-ink-muted">{labels.scanVerify}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-sunken rounded-md border border-line text-xs">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-ink-muted">{labels.consignee}</span>
              <p className="text-sm font-semibold text-ink">{customerName}</p>
              <p className="text-ink-muted leading-relaxed">{customerAddress}</p>
              {customerEmail && <p className="text-ink-muted font-code">Email: {customerEmail}</p>}
            </div>

            <div className="space-y-2 border-t md:border-t-0 md:border-l border-line pt-3 md:pt-0 md:pl-6">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-xs font-medium text-ink-muted">{labels.invoiceNo}</span>
                  <p className="font-code font-semibold text-ink">{invoiceNo}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-ink-muted">{labels.dispatchDate}</span>
                  <p className="font-semibold text-ink">{dispatch.dispatchDate}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-line">
                <div>
                  <span className="text-xs font-medium text-ink-muted">{labels.nature}</span>
                  <p className="font-semibold text-brand-ink">{getDispatchNatureText()}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-ink-muted">{labels.vehicle}</span>
                  <p className="font-code font-semibold text-ink">{dispatch.vehicleNumber || 'Standard freight'}</p>
                </div>
              </div>

              {'factoryInvoiceReference' in dispatch && dispatch.factoryInvoiceReference && (
                <div className="pt-1 border-t border-line">
                  <span className="text-xs font-medium text-ink-muted">{labels.factoryRef}</span>
                  <p className="font-code text-ink">{dispatch.factoryInvoiceReference}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <h4 className="font-semibold text-ink">{labels.tableTitle}</h4>
              <span className="text-ink-muted font-medium">{labels.tableSummary}</span>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-10 text-center">{labels.thPos}</Th>
                  <Th>{labels.thBoxId}</Th>
                  <Th>{labels.thProduct}</Th>
                  <Th className="text-center">{labels.thQty}</Th>
                  <Th>{labels.thSerials}</Th>
                </tr>
              </thead>
              <tbody>
                {dispatchedBoxes.map((b, idx) => (
                  <Tr key={b.id}>
                    <Td className="text-center font-code text-ink-muted">{idx + 1}</Td>
                    <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">
                      {b.id}
                      <div className="text-xs text-ink-muted font-normal">
                        {labels.prodDate} {b.productionDate}
                      </div>
                    </Td>
                    <Td>
                      <div className="font-semibold text-ink">{b.productName}</div>
                      <div className="text-ink-muted font-code text-xs">{b.partNumber}</div>
                    </Td>
                    <Td className="text-center font-semibold text-ink tabular-nums">
                      {b.itemSerials.length} {labels.pieces}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {b.itemSerials.map((s, sIdx) => (
                          <span
                            key={`${s}-${sIdx}`}
                            className="px-1.5 py-0.5 bg-sunken border border-line rounded-sm font-code text-xs text-ink"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-sunken font-semibold text-ink border-t border-line">
                  <td colSpan={3} className="py-2.5 px-3 text-right text-xs">{labels.grandTotal}</td>
                  <td className="py-2.5 px-3 text-center text-brand-ink tabular-nums text-xs">
                    {totalUnits} {labels.pieces}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-ok-ink">{labels.verified}</td>
                </tr>
              </tfoot>
            </Table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-line text-xs">
            <div>
              <span className="text-xs font-medium text-ink-muted">{labels.notes}</span>
              <p className="text-ink-muted mt-1">{dispatch.notes || labels.defaultNotes}</p>
              <p className="text-ink-muted mt-2">
                {labels.preparedBy}: <strong className="font-semibold text-ink">{dispatch.createdBy}</strong> ({dispatch.dispatchDate})
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="border border-dashed border-line rounded-md p-4 flex flex-col justify-between h-24">
                <span className="text-xs text-ink-muted">{labels.preparedBy}</span>
                <div className="border-t border-line pt-1 text-xs font-semibold text-ink">
                  {dispatch.createdBy}
                </div>
              </div>
              <div className="border border-dashed border-line rounded-md p-4 flex flex-col justify-between h-24">
                <span className="text-xs text-ink-muted">{labels.stamp}</span>
                <div className="border-t border-line pt-1 text-xs font-semibold text-ink">
                  {labels.stampValue}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-3 bg-sunken border-t border-line flex justify-between items-center text-xs text-ink-muted print:hidden">
          <span>{labels.footer}</span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {labels.close}
          </Button>
        </div>
      </div>
    </div>
  );
};
