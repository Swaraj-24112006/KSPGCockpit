import React, { useState } from 'react';
import { FGProduct, MotherBox, CustomerMaster } from '../types';
import { useTraceability } from '../context/TraceabilityContext';
import { exportContainmentRecallCSV } from '../utils/csvExportUtils';
import { CheckCircle2, Send, Copy, Check, FileSpreadsheet } from 'lucide-react';
import { Badge, Banner, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../ui';

interface ContainmentEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: FGProduct[];
  boxes: MotherBox[];
  customers: CustomerMaster[];
}

export const ContainmentEmailModal: React.FC<ContainmentEmailModalProps> = ({
  isOpen,
  onClose,
  selectedItems,
  boxes,
  customers
}) => {
  const { sendContainmentNotice } = useTraceability();

  const firstItem = selectedItems[0];
  const parentBox = boxes.find((b) => b.id === firstItem?.boxId);

  const targetCustomerName =
    parentBox?.finalCustomerName || parentBox?.initialRecipientName || 'Customer Quality Assurance';
  const targetCustomer = customers.find(
    (c) =>
      c.name === targetCustomerName ||
      c.id === parentBox?.finalCustomerId ||
      c.id === parentBox?.initialRecipientId
  );
  const targetEmail = parentBox?.finalCustomerEmail || targetCustomer?.email || 'quality@customer-oem.com';

  const [defectDescription, setDefectDescription] = useState('');
  const [severity, setSeverity] = useState<'CRITICAL' | 'MAJOR' | 'MODERATE'>('CRITICAL');
  const [quarantineInstructions, setQuarantineInstructions] = useState('');
  const [investigatedBy, setInvestigatedBy] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const affectedSerials = selectedItems.map((s) => s.serialNumber);
  const affectedBoxIds = Array.from(new Set(selectedItems.map((s) => s.boxId).filter(Boolean))) as string[];

  const emailSubject = `[Containment] Quality quarantine notice: ${firstItem?.productName} - ${affectedSerials.length} suspected units`;

  const handleSend = () => {
    sendContainmentNotice({
      defectDescription,
      severity,
      investigatedBy,
      targetCustomerName,
      targetCustomerEmail: targetEmail,
      suspectedSerialNumbers: affectedSerials,
      affectedBoxIds,
      productName: firstItem?.productName || 'Automotive Component',
      partNumber: firstItem?.partNumber || 'AUTO-PART',
      factoryInvoiceNumber: parentBox?.factoryInvoiceNumber,
      quarantineInstructions
    });

    setIsSent(true);
    setTimeout(() => {
      setIsSent(false);
      onClose();
    }, 1800);
  };

  const handleCopy = () => {
    const text = `SUBJECT: ${emailSubject}\nTO: ${targetEmail}\n\nDEAR ${targetCustomerName} QUALITY TEAM,\n\n${defectDescription}\n\nAFFECTED FG SERIAL NUMBERS (${affectedSerials.length}):\n${affectedSerials.join('\n')}\n\nAFFECTED BOXES:\n${affectedBoxIds.join(', ')}\n\nQUARANTINE INSTRUCTIONS:\n${quarantineInstructions}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCSV = () => {
    exportContainmentRecallCSV(selectedItems, boxes, customers, {
      defectDescription,
      severity,
      investigatedBy,
      quarantineInstructions,
      noticeNumber: `QA-RECALL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      filename: `QA_Recall_Batch_${selectedItems[0]?.partNumber || 'PART'}_${selectedItems.length}Units.csv`
    });
  };

  return (
    <Dialog
      open={Boolean(isOpen && selectedItems.length > 0)}
      onClose={onClose}
      title="Customer containment notification (IATF 16949)"
      size="lg"
      footer={
        !isSent ? (
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={handleCopy}>
                {copied ? 'Copied' : 'Copy notice text'}
              </Button>
              <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={handleExportCSV}>
                Export batch CSV
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" icon={Send} onClick={handleSend}>
                Send containment email
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      <div className="max-h-[70vh] overflow-y-auto space-y-4">
        {isSent ? (
          <Card stripe="ok" className="p-8 text-center space-y-2 bg-ok-tint">
            <CheckCircle2 className="w-10 h-10 text-ok mx-auto" />
            <h4 className="text-base font-semibold text-ok-ink">
              Containment notice dispatched
            </h4>
            <p className="text-xs text-ok-ink max-w-md mx-auto">
              Electronic quarantine notice sent to <strong>{targetEmail}</strong> for {affectedSerials.length} serial numbers.
            </p>
          </Card>
        ) : (
          <>
            <Banner tone="warn" title="Suspected non-conformance action">
              Triggering this quarantine alert notifies customer QA to isolate stock for {affectedSerials.length} suspected finished good units.
            </Banner>

            <Card className="bg-sunken space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Target customer / OEM">
                  <Input type="text" value={targetCustomerName} readOnly />
                </Field>
                <Field label="Recipient quality email">
                  <Input type="email" value={targetEmail} readOnly className="font-code" />
                </Field>
              </div>

              <Field label="Subject line">
                <Input type="text" value={emailSubject} readOnly />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Severity level">
                  <Select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as 'CRITICAL' | 'MAJOR' | 'MODERATE')}
                  >
                    <option value="CRITICAL">Critical (safety / operational stop)</option>
                    <option value="MAJOR">Major (performance / assembly failure)</option>
                    <option value="MODERATE">Moderate (cosmetic / inspection variance)</option>
                  </Select>
                </Field>
                <Field label="QA officer in-charge">
                  <Input
                    type="text"
                    value={investigatedBy}
                    onChange={(e) => setInvestigatedBy(e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Defect description & root cause summary">
                <Textarea
                  rows={2}
                  value={defectDescription}
                  onChange={(e) => setDefectDescription(e.target.value)}
                />
              </Field>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-ink">
                    Suspected FG QR serial numbers ({affectedSerials.length} items)
                  </span>
                  <span className="text-ink-muted">Boxes: {affectedBoxIds.join(', ')}</span>
                </div>
                <div className="bg-surface border border-danger/30 rounded-md p-2 max-h-24 overflow-y-auto flex flex-wrap gap-1.5">
                  {affectedSerials.map((s, idx) => (
                    <Badge key={`${s}-${idx}`} tone="danger" className="font-code">{s}</Badge>
                  ))}
                </div>
              </div>

              <Field label="Quarantine & containment instructions">
                <Textarea
                  rows={3}
                  value={quarantineInstructions}
                  onChange={(e) => setQuarantineInstructions(e.target.value)}
                  className="font-code text-xs"
                />
              </Field>
            </Card>
          </>
        )}
      </div>
    </Dialog>
  );
};
