import React from 'react';
import { CheckCircle, Globe, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Field, Input } from '../../../../ui';

interface StandardizationRow {
  measure: string;
  responsible: string;
  date: string;
  status: 'completed';
}

interface ReadAcrossRow {
  proposal: string;
  responsible: string;
  deadline: string;
}

interface PpsrFormStep5Props {
  standardizationActions: StandardizationRow[];
  setStandardizationActions: React.Dispatch<React.SetStateAction<StandardizationRow[]>>;
  handleAddStandardizationRow: () => void;
  readAcrossActions: ReadAcrossRow[];
  setReadAcrossActions: React.Dispatch<React.SetStateAction<ReadAcrossRow[]>>;
  handleAddReadAcrossRow: () => void;
  leadOwner: string;
  setLeadOwner: (v: string) => void;
  steeringCommittee: string;
  setSteeringCommittee: (v: string) => void;
}

export function PpsrFormStep5(props: PpsrFormStep5Props) {
  return (
    <div className="space-y-6">
      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-ok-tint rounded-md text-ok-ink">
              <CheckCircle className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-ink">Step 5.1: Standardization measures (SOPs, control plans)</h4>
          </div>
          <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddStandardizationRow}>
            Add SOP entry
          </Button>
        </div>

        <div className="space-y-3">
          {props.standardizationActions.map((s, i) => (
            <Card key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 relative">
              {props.standardizationActions.length > 1 && (
                <div className="sm:col-span-12 flex justify-end -mb-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    aria-label="Remove SOP entry"
                    onClick={() => props.setStandardizationActions(prev => prev.filter((_, idx) => idx !== i))}
                  />
                </div>
              )}

              <div className="sm:col-span-6">
                <Field label="SOP / manual / work instruction updated">
                  <Input
                    type="text"
                    value={s.measure}
                    onChange={(e) => {
                      const copy = [...props.standardizationActions];
                      copy[i].measure = e.target.value;
                      props.setStandardizationActions(copy);
                    }}
                    placeholder="e.g. Integrate pre-filter daily check logs into standard ledger"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Responsible owner">
                  <Input
                    type="text"
                    value={s.responsible}
                    onChange={(e) => {
                      const copy = [...props.standardizationActions];
                      copy[i].responsible = e.target.value;
                      props.setStandardizationActions(copy);
                    }}
                    placeholder="Arjun Mehra"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Date deployed">
                  <Input
                    type="date"
                    value={s.date}
                    onChange={(e) => {
                      const copy = [...props.standardizationActions];
                      copy[i].date = e.target.value;
                      props.setStandardizationActions(copy);
                    }}
                  />
                </Field>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-brand-tint rounded-md text-brand-ink">
              <Globe className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-ink">Step 5.2: Read across (lessons shared)</h4>
          </div>
          <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddReadAcrossRow}>
            Add read across
          </Button>
        </div>

        <div className="space-y-3">
          {props.readAcrossActions.map((r, i) => (
            <Card key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 relative">
              {props.readAcrossActions.length > 1 && (
                <div className="sm:col-span-12 flex justify-end -mb-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    aria-label="Remove read across entry"
                    onClick={() => props.setReadAcrossActions(prev => prev.filter((_, idx) => idx !== i))}
                  />
                </div>
              )}

              <div className="sm:col-span-6">
                <Field label="Read across proposal / sourced asset">
                  <Input
                    type="text"
                    value={r.proposal}
                    onChange={(e) => {
                      const copy = [...props.readAcrossActions];
                      copy[i].proposal = e.target.value;
                      props.setReadAcrossActions(copy);
                    }}
                    placeholder="e.g. Share filter check checklists and SOP to Chennai & Hosur plants"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Responsible owner">
                  <Input
                    type="text"
                    value={r.responsible}
                    onChange={(e) => {
                      const copy = [...props.readAcrossActions];
                      copy[i].responsible = e.target.value;
                      props.setReadAcrossActions(copy);
                    }}
                    placeholder="Vijay D."
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Target deadline">
                  <Input
                    type="date"
                    value={r.deadline}
                    onChange={(e) => {
                      const copy = [...props.readAcrossActions];
                      copy[i].deadline = e.target.value;
                      props.setReadAcrossActions(copy);
                    }}
                  />
                </Field>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <Card className="bg-sunken/30 space-y-4">
        <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
          Step 5.3: Completion signatures &amp; approval
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Project leader (prepared by)" required>
            <Input
              type="text"
              required
              value={props.leadOwner}
              onChange={(e) => props.setLeadOwner(e.target.value)}
              placeholder="e.g. Arjun Mehra (Automation Engineer)"
            />
          </Field>
          <Field label="Steering committee sign-off (supervisor)">
            <Input
              type="text"
              value={props.steeringCommittee}
              onChange={(e) => props.setSteeringCommittee(e.target.value)}
              placeholder="e.g. Rajesh Patil (Steering Committee)"
            />
          </Field>
        </div>
      </Card>
    </div>
  );
}
