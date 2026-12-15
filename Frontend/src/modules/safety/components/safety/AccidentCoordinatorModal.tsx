import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Card, Dialog, Field, Input, Select, Table, Td, Textarea, Th, Tr } from '../../../../ui';
import { AccidentCorrectiveAction, AccidentReport } from '../../types';
import AccidentFishboneDiagram, { IshikawaCausesData } from './AccidentFishboneDiagram';

export function AccidentCoordinatorModal({
  item,
  onClose,
  onUpdateAccident,
}: {
  item: AccidentReport | null;
  onClose: () => void;
  onUpdateAccident: (id: string, data: Partial<AccidentReport>) => Promise<void>;
}) {
  const [coordInvestDate, setCoordInvestDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [coordPpeCauses, setCoordPpeCauses] = useState<string[]>([]);
  const [coordEnvCauses, setCoordEnvCauses] = useState<string[]>([]);
  const [coordMachCauses, setCoordMachCauses] = useState<string[]>([]);
  const [coordInjuredCauses, setCoordInjuredCauses] = useState<string[]>([]);
  const [coordMgmtCauses, setCoordMgmtCauses] = useState<string[]>([]);
  const [coordJobProcCauses, setCoordJobProcCauses] = useState<string[]>([]);
  const [coordWhy1, setCoordWhy1] = useState('');
  const [coordWhy2, setCoordWhy2] = useState('');
  const [coordWhy3, setCoordWhy3] = useState('');
  const [coordWhy4, setCoordWhy4] = useState('');
  const [coordWhy5, setCoordWhy5] = useState('');
  const [coordRootCauseDesc, setCoordRootCauseDesc] = useState('');
  const [coordActions, setCoordActions] = useState<AccidentCorrectiveAction[]>([
    { srNo: 1, correctiveAction: 'One point lesson display on station.', responsibility: 'Gunaji', targetDate: '11-02-2025', status: 'Completed' },
    { srNo: 2, correctiveAction: 'Given awarness & trainning to all team member to wear handgloves', responsibility: 'Gunaji', targetDate: '11-02-2025', status: 'Completed' },
  ]);
  const [coordInvestigators, setCoordInvestigators] = useState<string>(
    'Gunaji Parab\nPrince Yadav, Vishwajit Patil\nAmey Kanjale, Santosh Wankhede'
  );
  const [coordStatus, setCoordStatus] = useState<'Reported by Doctor' | 'Under Coordinator Investigation' | 'Actions In-Progress' | 'Closed'>('Closed');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordInvestDate(
      item.investigationDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    );
    setCoordPpeCauses(item.ishikawaCauses?.ppe || []);
    setCoordEnvCauses(item.ishikawaCauses?.environmental || []);
    setCoordMachCauses(item.ishikawaCauses?.machineEquipment || []);
    setCoordInjuredCauses(item.ishikawaCauses?.injuredPerson || []);
    setCoordMgmtCauses(item.ishikawaCauses?.management || []);
    setCoordJobProcCauses(item.ishikawaCauses?.jobProcedure || []);
    setCoordWhy1(item.why1 || '');
    setCoordWhy2(item.why2 || '');
    setCoordWhy3(item.why3 || '');
    setCoordWhy4(item.why4 || '');
    setCoordWhy5(item.why5 || '');
    setCoordRootCauseDesc(item.rootCauseDescription || '');
    setCoordActions(
      item.correctiveActions && item.correctiveActions.length > 0
        ? item.correctiveActions
        : [{ srNo: 1, correctiveAction: 'One point lesson display on station.', responsibility: 'Area Supervisor', targetDate: 'Next Shift', status: 'Completed' }]
    );
    setCoordInvestigators(item.investigators ? item.investigators.join('\n') : 'Gunaji Parab\nPrince Yadav');
    setCoordStatus(item.status || 'Under Coordinator Investigation');
  }, [item]);

  if (!item) return null;

  const toggleFishboneItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setter((prev) => (prev.includes(val) ? prev.filter((i) => i !== val) : [...prev, val]));
  };

  const handleToggleFishboneCategory = (category: keyof IshikawaCausesData, val: string) => {
    if (category === 'ppe') toggleFishboneItem(setCoordPpeCauses, val);
    else if (category === 'environmental') toggleFishboneItem(setCoordEnvCauses, val);
    else if (category === 'machineEquipment') toggleFishboneItem(setCoordMachCauses, val);
    else if (category === 'injuredPerson') toggleFishboneItem(setCoordInjuredCauses, val);
    else if (category === 'management') toggleFishboneItem(setCoordMgmtCauses, val);
    else if (category === 'jobProcedure') toggleFishboneItem(setCoordJobProcCauses, val);
  };

  const handleAddActionRow = () => {
    setCoordActions((prev) => [
      ...prev,
      { srNo: prev.length + 1, correctiveAction: '', responsibility: '', targetDate: new Date().toLocaleDateString('en-GB'), status: 'Pending' },
    ]);
  };

  const handleUpdateActionRow = (idx: number, field: keyof AccidentCorrectiveAction, val: any) => {
    setCoordActions((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const handleDeleteActionRow = (idx: number) => {
    setCoordActions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const investigatorsList = coordInvestigators
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onUpdateAccident(item.id, {
        investigationDate: coordInvestDate,
        ishikawaCauses: {
          ppe: coordPpeCauses,
          environmental: coordEnvCauses,
          machineEquipment: coordMachCauses,
          injuredPerson: coordInjuredCauses,
          management: coordMgmtCauses,
          jobProcedure: coordJobProcCauses,
        },
        why1: coordWhy1,
        why2: coordWhy2,
        why3: coordWhy3,
        why4: coordWhy4,
        why5: coordWhy5,
        rootCauseDescription: coordRootCauseDesc,
        correctiveActions: coordActions,
        investigators: investigatorsList,
        status: coordStatus,
        closingDate: coordStatus === 'Closed' ? new Date().toLocaleDateString('en-GB') : '',
      });

      onClose();
      alert('Coordinator Investigation, 5-Why RCA, and Corrective Actions updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update coordinator investigation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      title={`Coordinator investigation — Accident #${item.recordNo} (${item.nameOfInjured})`}
      size="lg"
    >
      <form onSubmit={handleCoordinatorSubmit} className="space-y-5 text-xs">
        <div className="bg-sunken border border-line rounded-lg p-3 space-y-1">
          <div><strong className="text-ink">Injured:</strong> {item.nameOfInjured} ({item.divDepartment}) · <strong className="text-ink">Date:</strong> {item.accidentDate}</div>
          <div><strong className="text-ink">Doctor findings:</strong> {item.natureOfInjury} on {item.bodyPartInjured} (Reported by {item.medicalOfficerName})</div>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">
            1. Cause(s) of the incident — Interactive fishbone diagram
          </div>
          <AccidentFishboneDiagram
            interactive
            problemTitle={item.briefDescription || item.natureOfInjury}
            causes={{
              ppe: coordPpeCauses,
              environmental: coordEnvCauses,
              machineEquipment: coordMachCauses,
              injuredPerson: coordInjuredCauses,
              management: coordMgmtCauses,
              jobProcedure: coordJobProcCauses,
            }}
            onToggleCause={handleToggleFishboneCategory}
          />
        </div>

        <Card className="p-4 space-y-3" stripe="warn">
          <div className="text-sm font-semibold text-ink border-b border-line pb-1">
            2. Describe the causes — 5-Why analysis
          </div>
          <div className="space-y-2">
            {[
              { label: 'Why 1', val: coordWhy1, set: setCoordWhy1, ph: 'Why did the physical event happen?', req: true },
              { label: 'Why 2', val: coordWhy2, set: setCoordWhy2, ph: 'Why?', req: true },
              { label: 'Why 3', val: coordWhy3, set: setCoordWhy3, ph: 'Why?', req: false },
              { label: 'Why 4', val: coordWhy4, set: setCoordWhy4, ph: 'Why?', req: false },
              { label: 'Why 5', val: coordWhy5, set: setCoordWhy5, ph: 'Why (systemic root cause)?', req: false },
            ].map((w) => (
              <div key={w.label} className="flex items-center gap-2">
                <span className="w-16 font-medium text-ink-muted shrink-0">{w.label}:</span>
                <Input type="text" placeholder={w.ph} value={w.val} onChange={(e) => w.set(e.target.value)} required={w.req} />
              </div>
            ))}
          </div>
          <Field label="Root cause synthesis" required>
            <Textarea rows={2} placeholder="Synthesized systemic explanation..." value={coordRootCauseDesc} onChange={(e) => setCoordRootCauseDesc(e.target.value)} required />
          </Field>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-1">
            <div className="text-sm font-semibold text-ink">3. Corrective action(s)</div>
            <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={handleAddActionRow}>
              Add action row
            </Button>
          </div>
          <Card>
            <Table>
              <thead>
                <tr>
                  <Th>Sr.</Th>
                  <Th>Corrective action</Th>
                  <Th>Responsibility</Th>
                  <Th>Target date</Th>
                  <Th className="text-center">Remove</Th>
                </tr>
              </thead>
              <tbody>
                {coordActions.map((act, idx) => (
                  <Tr key={idx}>
                    <Td numeric className="font-code">{idx + 1}</Td>
                    <Td>
                      <Input type="text" value={act.correctiveAction} onChange={(e) => handleUpdateActionRow(idx, 'correctiveAction', e.target.value)} placeholder="Action item" required />
                    </Td>
                    <Td>
                      <Input type="text" value={act.responsibility} onChange={(e) => handleUpdateActionRow(idx, 'responsibility', e.target.value)} placeholder="Owner" required />
                    </Td>
                    <Td>
                      <Input type="text" value={act.targetDate} onChange={(e) => handleUpdateActionRow(idx, 'targetDate', e.target.value)} placeholder="DD-MM-YYYY" required />
                    </Td>
                    <Td className="text-center">
                      <Button type="button" size="sm" variant="ghost" icon={X} onClick={() => handleDeleteActionRow(idx)} title="Delete row" />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-line">
          <Field label="Investigation done by (names, 1 per line)">
            <Textarea rows={3} value={coordInvestigators} onChange={(e) => setCoordInvestigators(e.target.value)} />
          </Field>
          <Field label="Overall accident closure status">
            <Select value={coordStatus} onChange={(e) => setCoordStatus(e.target.value as any)}>
              <option value="Reported by Doctor">Reported by doctor</option>
              <option value="Under Coordinator Investigation">Under coordinator investigation</option>
              <option value="Actions In-Progress">Actions in progress</option>
              <option value="Closed">Closed (investigation &amp; CAPA verified)</option>
            </Select>
          </Field>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting} loading={isSubmitting}>
            {isSubmitting ? 'Saving investigation...' : 'Save investigation & CAPA'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
