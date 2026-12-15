import React from 'react';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Field, Input, Select } from '../../../../ui';

interface ContainmentRow {
  action: string;
  responsible: string;
  date: string;
  status: 'planned' | 'in-progress' | 'implemented' | 'proven';
}

interface PpsrFormStep2Props {
  containmentActions: ContainmentRow[];
  setContainmentActions: React.Dispatch<React.SetStateAction<ContainmentRow[]>>;
  handleAddContainmentRow: () => void;
}

export function PpsrFormStep2({
  containmentActions,
  setContainmentActions,
  handleAddContainmentRow,
}: PpsrFormStep2Props) {
  return (
    <Card className="bg-sunken/30 space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-warn-tint rounded-md text-warn-ink">
            <Clock className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-semibold text-ink">Step 2: Temporary containment actions</h4>
        </div>
        <Button size="sm" variant="secondary" icon={Plus} onClick={handleAddContainmentRow}>
          Add measure
        </Button>
      </div>

      <div className="space-y-3">
        {containmentActions.map((c, i) => (
          <Card key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 relative">
            {containmentActions.length > 1 && (
              <div className="sm:col-span-12 flex justify-end -mb-2">
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  aria-label="Remove containment action"
                  onClick={() => setContainmentActions(prev => prev.filter((_, idx) => idx !== i))}
                />
              </div>
            )}

            <div className="sm:col-span-5">
              <Field label="Containment measure">
                <Input
                  type="text"
                  value={c.action}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].action = e.target.value;
                    setContainmentActions(copy);
                  }}
                  placeholder="e.g. Vacuum clean air nozzles / 100% sort stock"
                />
              </Field>
            </div>
            <div className="sm:col-span-3">
              <Field label="Responsible">
                <Input
                  type="text"
                  value={c.responsible}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].responsible = e.target.value;
                    setContainmentActions(copy);
                  }}
                  placeholder="Rahul S."
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Target date">
                <Input
                  type="date"
                  value={c.date}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].date = e.target.value;
                    setContainmentActions(copy);
                  }}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Status">
                <Select
                  value={c.status}
                  onChange={(e) => {
                    const copy = [...containmentActions];
                    copy[i].status = e.target.value as any;
                    setContainmentActions(copy);
                  }}
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In-Progress</option>
                  <option value="implemented">Implemented</option>
                  <option value="proven">Proven (verified)</option>
                </Select>
              </Field>
            </div>
          </Card>
        ))}
      </div>
    </Card>
  );
}
