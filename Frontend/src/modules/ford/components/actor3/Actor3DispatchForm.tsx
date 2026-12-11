import React from 'react';
import { FileCheck } from 'lucide-react';
import { CustomerMaster, MotherBox } from '../../types';
import { Banner, Button, Card, Field, Input, Select, Table, Td, Th, Tr } from '../../../../ui';

interface Actor3DispatchFormProps {
  isGerman: boolean;
  t: Record<string, any>;
  formatText: (tpl: string, params: Record<string, any>) => string;
  finalCustomers: CustomerMaster[];
  selectedCustomerId: string;
  setSelectedCustomerId: (val: string) => void;
  scInvoiceNumber: string;
  setScInvoiceNumber: (val: string) => void;
  dispatchDate: string;
  setDispatchDate: (val: string) => void;
  vehicleNumber: string;
  setVehicleNumber: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  boxScanInput: string;
  setBoxScanInput: (val: string) => void;
  selectedBoxIds: string[];
  selectedBoxes: MotherBox[];
  totalUnits: number;
  errorMessage: string | null;
  onScanBox: (code: string) => void;
  onToggleBoxSelection: (id: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const Actor3DispatchForm: React.FC<Actor3DispatchFormProps> = ({
  isGerman,
  t,
  formatText,
  finalCustomers,
  selectedCustomerId,
  setSelectedCustomerId,
  scInvoiceNumber,
  setScInvoiceNumber,
  dispatchDate,
  setDispatchDate,
  vehicleNumber,
  setVehicleNumber,
  notes,
  setNotes,
  boxScanInput,
  setBoxScanInput,
  selectedBoxIds,
  selectedBoxes,
  totalUnits,
  errorMessage,
  onScanBox,
  onToggleBoxSelection,
  onSubmit
}) => (
  <div className="lg:col-span-2 space-y-6">
    <Card>
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-semibold text-ink">{t.actor3Section1Title}</h3>
          {isGerman && (
            <span className="text-xs text-brand-ink bg-brand-tint px-2 py-0.5 rounded-sm">
              Lieferschein nach VDA-Standard
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label={t.actor3FinalCustomerLabel}>
            <Select value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)}>
              {finalCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t.actor3InvoiceNumberLabel} required>
            <Input
              type="text"
              required
              value={scInvoiceNumber}
              onChange={(e) => setScInvoiceNumber(e.target.value)}
              placeholder={t.actor3InvoicePlaceholder}
              className="font-code"
            />
          </Field>

          <Field label={t.actor3DispatchDateLabel}>
            <Input type="date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} />
          </Field>

          <Field label={t.actor3VehicleLabel}>
            <Input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder={t.actor3VehiclePlaceholder}
              className="font-code"
            />
          </Field>

          <Field label={t.actor3NotesLabel} className="md:col-span-2">
            <Input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.actor3NotesPlaceholder}
            />
          </Field>
        </div>

        <div className="space-y-3 pt-3 border-t border-line">
          <div className="flex justify-between items-center text-xs">
            <h3 className="text-sm font-semibold text-ink">{t.actor3Section2Title}</h3>
            <span className="font-semibold text-brand-ink tabular-nums">
              {formatText(t.actor3BoxesSelectedInfo, { count: selectedBoxIds.length, units: totalUnits })}
            </span>
          </div>

          <div className="flex gap-2">
            <Input
              type="text"
              data-datalogic-scanner-input="true"
              value={boxScanInput}
              onChange={(e) => setBoxScanInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onScanBox(boxScanInput);
                }
              }}
              placeholder={t.actor3ScanBoxPlaceholder}
              className="font-code"
            />
            <Button variant="primary" size="md" onClick={() => onScanBox(boxScanInput)}>
              {t.actor3AddBoxBtn}
            </Button>
          </div>

          {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}

          {selectedBoxes.length > 0 ? (
            <Card padding="none" className="p-3 bg-sunken space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  {isGerman
                    ? `Für Endkunden-Warenausgang ausgewählte Kisten (${selectedBoxes.length})`
                    : `Boxes ready for final customer dispatch (${selectedBoxes.length})`}
                </span>
                <span className="font-semibold text-brand-ink tabular-nums">
                  {totalUnits} {isGerman ? 'Stück gesamt' : 'total units'}
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-line">
                <Table>
                  <thead>
                    <tr>
                      <Th className="w-10 text-center">#</Th>
                      <Th>{isGerman ? 'Mutterkisten-ID' : 'Mother box ID'}</Th>
                      <Th>{isGerman ? 'Produkt & Sachnr.' : 'Product & part no'}</Th>
                      <Th className="text-center">{isGerman ? 'Menge' : 'Qty'}</Th>
                      <Th>{isGerman ? 'Werksrechnung' : 'Factory ref'}</Th>
                      <Th numeric>{isGerman ? 'Aktion' : 'Action'}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBoxes.map((box, index) => (
                      <Tr key={box.id}>
                        <Td className="text-center text-ink-muted tabular-nums">{index + 1}</Td>
                        <Td className="font-code font-semibold text-ink">{box.id}</Td>
                        <Td>
                          <span className="font-medium text-ink">{box.productName}</span>
                          <span className="text-xs text-ink-muted font-code ml-1.5">({box.partNumber})</span>
                        </Td>
                        <Td className="text-center font-semibold text-brand-ink tabular-nums">
                          {box.itemSerials.length} {isGerman ? 'Stk.' : 'pcs'}
                        </Td>
                        <Td className="font-code text-ink-muted">{box.factoryInvoiceNumber || 'Direct'}</Td>
                        <Td numeric>
                          <Button variant="ghost" size="sm" onClick={() => onToggleBoxSelection(box.id)}>
                            {isGerman ? 'Entfernen' : 'Remove'}
                          </Button>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Card>
          ) : (
            <p className="text-xs text-ink-muted">
              {isGerman
                ? 'Scannen Sie eine Mutterkiste oder wählen Sie diese aus dem Lagerbestand aus.'
                : 'Scan a mother box or select from sister concern inventory.'}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-line flex justify-end">
          <Button
            variant="primary"
            size="md"
            type="submit"
            icon={FileCheck}
            disabled={selectedBoxIds.length === 0}
          >
            {t.actor3ExecuteDispatchBtn}
          </Button>
        </div>
      </form>
    </Card>
  </div>
);
