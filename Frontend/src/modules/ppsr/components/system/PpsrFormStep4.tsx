import React from 'react';
import { Camera, CheckCircle, Plus, Trash2, TrendingDown, Upload } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge, Button, Card, Field, Input, Select, Table, Td, Textarea, Th, Tr } from '../../../../ui';
import SpecLimitInputPanel from '../../SpecLimitInputPanel';

interface CorrectiveActionRow {
  measure: string;
  responsible: string;
  deadline: string;
  status: 'planned' | 'in-progress' | 'completed' | 'proven';
}

interface PpsrFormStep4Props {
  correctiveActions: CorrectiveActionRow[];
  setCorrectiveActions: React.Dispatch<React.SetStateAction<CorrectiveActionRow[]>>;
  handleAddCorrectiveRow: () => void;
  evidenceType: 'data' | 'photo' | 'both';
  setEvidenceType: (v: 'data' | 'photo' | 'both') => void;
  effectivenessEvidence: string;
  setEffectivenessEvidence: (v: string) => void;
  defectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  handleAddDefectRow: () => void;
  handleUpdateDefectRow: (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => void;
  handleRemoveDefectRow: (index: number) => void;
  effSpecUsl: number;
  setEffSpecUsl: (v: number) => void;
  effSpecLsl: number;
  setEffSpecLsl: (v: number) => void;
  effSpecMeasurements: number[];
  setEffSpecMeasurements: (v: number[]) => void;
  sketchPhoto: string;
  setSketchPhoto: (v: string) => void;
}

export function PpsrFormStep4(props: PpsrFormStep4Props) {
  return (
    <div className="space-y-6">
      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-ok-tint rounded-md text-ok-ink">
              <CheckCircle className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-semibold text-ink">Step 4.1: Permanent corrective actions</h4>
          </div>
          <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddCorrectiveRow}>
            Add solution
          </Button>
        </div>

        <div className="space-y-3">
          {props.correctiveActions.map((ca, i) => (
            <Card key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-3 relative">
              {props.correctiveActions.length > 1 && (
                <div className="sm:col-span-12 flex justify-end -mb-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    aria-label="Remove corrective action"
                    onClick={() => props.setCorrectiveActions(prev => prev.filter((_, idx) => idx !== i))}
                  />
                </div>
              )}

              <div className="sm:col-span-5">
                <Field label="Permanent solution measure">
                  <Input
                    type="text"
                    value={ca.measure}
                    onChange={(e) => {
                      const copy = [...props.correctiveActions];
                      copy[i].measure = e.target.value;
                      props.setCorrectiveActions(copy);
                    }}
                    placeholder="e.g. Install dual metal pre-filters and update PMS"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Responsible owner">
                  <Input
                    type="text"
                    value={ca.responsible}
                    onChange={(e) => {
                      const copy = [...props.correctiveActions];
                      copy[i].responsible = e.target.value;
                      props.setCorrectiveActions(copy);
                    }}
                    placeholder="Arjun Mehra"
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Deadline date">
                  <Input
                    type="date"
                    value={ca.deadline}
                    onChange={(e) => {
                      const copy = [...props.correctiveActions];
                      copy[i].deadline = e.target.value;
                      props.setCorrectiveActions(copy);
                    }}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Status">
                  <Select
                    value={ca.status}
                    onChange={(e) => {
                      const copy = [...props.correctiveActions];
                      copy[i].status = e.target.value as any;
                      props.setCorrectiveActions(copy);
                    }}
                  >
                    <option value="planned">Planned</option>
                    <option value="in-progress">In-Progress</option>
                    <option value="completed">Completed</option>
                    <option value="proven">Proven (verified)</option>
                  </Select>
                </Field>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <Card className="bg-sunken/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <h4 className="text-sm font-semibold text-ink">Step 4.2: Evidence &amp; effectiveness verification</h4>

          <div className="flex items-center gap-1.5 bg-surface p-1 rounded-md border border-line">
            <Button
              size="sm"
              variant={props.evidenceType === 'data' ? 'primary' : 'ghost'}
              icon={TrendingDown}
              onClick={() => props.setEvidenceType('data')}
            >
              Data (date &amp; defects)
            </Button>
            <Button
              size="sm"
              variant={props.evidenceType === 'photo' ? 'primary' : 'ghost'}
              icon={Camera}
              onClick={() => props.setEvidenceType('photo')}
            >
              Photo upload
            </Button>
          </div>
        </div>

        <Field label="Effectiveness summary statement">
          <Textarea
            value={props.effectivenessEvidence}
            onChange={(e) => props.setEffectivenessEvidence(e.target.value)}
            rows={2}
            placeholder="Describe post-implementation defect reduction (e.g., Defect count dropped from 6.2 to 0.1)..."
          />
        </Field>

        {(props.evidenceType === 'data' || props.evidenceType === 'both') && (
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-xs font-semibold text-ink">Defect trend data input</span>
              <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddDefectRow}>
                Add data point
              </Button>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th className="w-10">#</Th>
                  <Th>Date / stage name</Th>
                  <Th className="w-40">Number of defects</Th>
                  <Th className="text-right w-16">Action</Th>
                </tr>
              </thead>
              <tbody>
                {props.defectTrendData.map((row, idx) => (
                  <Tr key={idx}>
                    <Td className="text-ink-muted tabular-nums">{idx + 1}</Td>
                    <Td>
                      <Input
                        type="text"
                        value={row.date}
                        onChange={(e) => props.handleUpdateDefectRow(idx, 'date', e.target.value)}
                        placeholder="e.g. Day 1 (initial)"
                      />
                    </Td>
                    <Td>
                      <Input
                        type="number"
                        step="0.1"
                        value={row.defectsCount}
                        onChange={(e) => props.handleUpdateDefectRow(idx, 'defectsCount', parseFloat(e.target.value) || 0)}
                        className="w-28"
                      />
                    </Td>
                    <Td className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        aria-label="Remove defect row"
                        onClick={() => props.handleRemoveDefectRow(idx)}
                      />
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <TrendingDown className="w-3.5 h-3.5 text-ok" />
                <span>Defect reduction trend chart</span>
              </div>

              <Card className="bg-sunken/30 p-3">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={props.defectTrendData.map(d => ({ name: d.date, defects: d.defectsCount }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="name" stroke="var(--color-ink-muted)" fontSize={12} tickLine={false} />
                    <YAxis stroke="var(--color-ink-muted)" fontSize={12} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-line)',
                        borderRadius: '6px',
                        color: 'var(--color-ink)',
                        fontSize: '12px'
                      }}
                      formatter={(val: any) => [`${val} defects`, 'Defects']}
                    />
                    <Line
                      type="monotone"
                      dataKey="defects"
                      stroke="var(--color-ok)"
                      strokeWidth={2.5}
                      dot={{ r: 5, fill: 'var(--color-ok)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                      activeDot={{ r: 7, fill: 'var(--color-brand)' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </div>

            <SpecLimitInputPanel
              usl={props.effSpecUsl}
              lsl={props.effSpecLsl}
              measurements={props.effSpecMeasurements}
              onUslChange={props.setEffSpecUsl}
              onLslChange={props.setEffSpecLsl}
              onMeasurementsChange={props.setEffSpecMeasurements}
              title="Specification-limit trend graph (effectiveness verification)"
            />
          </Card>
        )}

        {(props.evidenceType === 'photo' || props.evidenceType === 'both') && (
          <Card className="space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Camera className="w-4 h-4 text-brand" />
              <span>Photo upload &amp; visual evidence</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-ink">Upload image file</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => props.setSketchPhoto(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                  id="photo-upload-step4"
                />
                <label
                  htmlFor="photo-upload-step4"
                  className="w-full h-[var(--control-h)] bg-sunken/40 hover:bg-sunken border border-dashed border-control rounded-md px-4 flex items-center justify-center gap-2 cursor-pointer transition-colors text-xs font-medium text-brand-ink"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose photo file</span>
                </label>
              </div>

              <Field label="Or visual image URL">
                <Input
                  type="text"
                  value={props.sketchPhoto}
                  onChange={(e) => props.setSketchPhoto(e.target.value)}
                  placeholder="Paste image URL..."
                />
              </Field>
            </div>

            {props.sketchPhoto && (
              <div className="mt-3 flex items-center gap-3 pt-3 border-t border-line">
                <img src={props.sketchPhoto} alt="Evidence" className="w-20 h-20 object-cover rounded-md border border-line" />
                <div className="space-y-1">
                  <Badge tone="ok">Photo attached</Badge>
                  <div>
                    <Button size="sm" variant="danger" onClick={() => props.setSketchPhoto('')}>
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}
      </Card>
    </div>
  );
}
