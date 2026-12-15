import React from 'react';
import { Building, FileCheck, Truck } from 'lucide-react';
import { CustomerMaster, MotherBox } from '../../types';
import { Banner, Button, Card, Field, Input, Select, Table, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor2DispatchFormProps {
  t: Record<string, any>;
  dispatchType: 'DIRECT_SALE' | 'SISTER_CONCERN';
  setDispatchType: (val: 'DIRECT_SALE' | 'SISTER_CONCERN') => void;
  selectedCustomerId: string;
  setSelectedCustomerId: (val: string) => void;
  customers: CustomerMaster[];
  availableRecipients: CustomerMaster[];
  invoiceNumber: string;
  setInvoiceNumber: (val: string) => void;
  dispatchDate: string;
  setDispatchDate: (val: string) => void;
  vehicleNumber: string;
  setVehicleNumber: (val: string) => void;
  boxScanInput: string;
  setBoxScanInput: (val: string) => void;
  selectedBoxIds: string[];
  selectedBoxes: MotherBox[];
  totalUnitsInDispatch: number;
  errorMessage: string | null;
  onScanBox: (code: string) => void;
  onToggleBoxSelection: (id: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const Actor2DispatchForm: React.FC<Actor2DispatchFormProps> = ({
  t,
  dispatchType,
  setDispatchType,
  selectedCustomerId,
  setSelectedCustomerId,
  customers,
  availableRecipients,
  invoiceNumber,
  setInvoiceNumber,
  dispatchDate,
  setDispatchDate,
  vehicleNumber,
  setVehicleNumber,
  boxScanInput,
  setBoxScanInput,
  selectedBoxIds,
  selectedBoxes,
  totalUnitsInDispatch,
  errorMessage,
  onScanBox,
  onToggleBoxSelection,
  onSubmit
}) => (
  <div className="lg:col-span-2 space-y-6">
    <Card>
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ink">1. {t.actor2DispatchType}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setDispatchType('DIRECT_SALE');
                const directCust = customers.find((c) => !c.isSisterConcern);
                if (directCust) setSelectedCustomerId(directCust.id);
              }}
              className={cx(
                'p-3 rounded-lg border text-left flex items-start gap-3 transition-colors cursor-pointer',
                dispatchType === 'DIRECT_SALE'
                  ? 'border-brand bg-brand-tint/50'
                  : 'border-line bg-surface hover:bg-sunken'
              )}
            >
              <div className={cx('w-8 h-8 rounded-md flex items-center justify-center shrink-0', dispatchType === 'DIRECT_SALE' ? 'bg-brand text-white' : 'bg-sunken text-ink-muted')}>
                <Building className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-ink block">{t.actor2TypeDirect}</span>
                <span className="text-xs text-ink-muted">
                  Dispatched directly to OEM / customer. Traceability lifecycle completes here.
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDispatchType('SISTER_CONCERN');
                const scCust = customers.find((c) => c.isSisterConcern);
                if (scCust) setSelectedCustomerId(scCust.id);
              }}
              className={cx(
                'p-3 rounded-lg border text-left flex items-start gap-3 transition-colors cursor-pointer',
                dispatchType === 'SISTER_CONCERN'
                  ? 'border-brand bg-brand-tint/50'
                  : 'border-line bg-surface hover:bg-sunken'
              )}
            >
              <div className={cx('w-8 h-8 rounded-md flex items-center justify-center shrink-0', dispatchType === 'SISTER_CONCERN' ? 'bg-brand text-white' : 'bg-sunken text-ink-muted')}>
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-ink block">{t.actor2TypeSister}</span>
                <span className="text-xs text-ink-muted">
                  Transfer to German sister hub for regional customer distribution.
                </span>
              </div>
            </button>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-line">
          <h3 className="text-sm font-semibold text-ink">2. Customer &amp; invoicing data</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label={dispatchType === 'DIRECT_SALE' ? 'Direct OEM customer' : 'Sister concern unit / plant'} required>
              <Select value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)}>
                {availableRecipients.length > 0 ? (
                  availableRecipients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))
                ) : (
                  <option value="">No matching recipients found in master</option>
                )}
              </Select>
            </Field>

            <Field label="SAP invoice number" required>
              <Input
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="e.g. SAP-INV-99042"
                className="font-code"
              />
            </Field>

            <Field label="Dispatch date">
              <Input
                type="date"
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
              />
            </Field>

            <Field label="Vehicle number / transporter">
              <Input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. MH-12-RN-8822"
                className="font-code"
              />
            </Field>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-line">
          <div className="flex justify-between items-center text-xs">
            <h3 className="text-sm font-semibold text-ink">3. Scan mother boxes for this invoice</h3>
            <span className="font-semibold text-brand-ink tabular-nums">
              {selectedBoxIds.length} boxes selected ({totalUnitsInDispatch} total FG units)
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
              placeholder="Scan Mother Box QR (e.g. BOX-20260908-ALT-004) and press Enter..."
              className="font-code"
            />
            <Button variant="primary" size="md" onClick={() => onScanBox(boxScanInput)}>
              Add box
            </Button>
          </div>

          {errorMessage && <Banner tone="danger">{errorMessage}</Banner>}

          {selectedBoxes.length > 0 ? (
            <Card padding="none" className="p-3 bg-sunken space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  Boxes assigned to current dispatch ({selectedBoxes.length})
                </span>
                <span className="font-semibold text-brand-ink tabular-nums">
                  {totalUnitsInDispatch} total FG units
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-line">
                <Table>
                  <thead>
                    <tr>
                      <Th className="w-10 text-center">#</Th>
                      <Th>Mother box ID</Th>
                      <Th>Product name &amp; part no</Th>
                      <Th className="text-center">Qty (pcs)</Th>
                      <Th>Production date</Th>
                      <Th numeric>Action</Th>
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
                        <Td className="text-center font-semibold text-brand-ink tabular-nums">{box.itemSerials.length}</Td>
                        <Td className="text-ink-muted">{box.productionDate}</Td>
                        <Td numeric>
                          <Button variant="ghost" size="sm" onClick={() => onToggleBoxSelection(box.id)}>
                            Remove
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
              No boxes added yet. Scan a Mother QR above or select boxes from available factory stock.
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
            Complete marriage &amp; generate packing list PDF
          </Button>
        </div>
      </form>
    </Card>
  </div>
);
