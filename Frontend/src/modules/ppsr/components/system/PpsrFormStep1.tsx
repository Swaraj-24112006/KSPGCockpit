import React from 'react';
import { Camera, Plus, SlidersHorizontal, Trash2, TrendingDown, Upload, User } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge, Button, Card, Field, Input, Select, Table, Td, Textarea, Th, Tr } from '../../../../ui';
import SpecLimitInputPanel from '../../SpecLimitInputPanel';

interface PpsrFormStep1Props {
  title: string; setTitle: (v: string) => void;
  plant: string; setPlant: (v: string) => void;
  lineStation: string; setLineStation: (v: string) => void;
  productComponent: string; setProductComponent: (v: string) => void;
  amountDefects: string; setAmountDefects: (v: string) => void;
  discoveredOn: string; setDiscoveredOn: (v: string) => void;
  discoveredBy: string; setDiscoveredBy: (v: string) => void;
  repeatCase: 'yes' | 'no'; setRepeatCase: (v: 'yes' | 'no') => void;
  initialEvidenceType: 'data' | 'photo' | 'both'; setInitialEvidenceType: (v: 'data' | 'photo' | 'both') => void;
  initialDefectTrendData: Array<{ date: string; defectsCount: number; stage?: string }>;
  handleAddInitialDefectRow: () => void;
  handleUpdateInitialDefectRow: (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => void;
  handleRemoveInitialDefectRow: (index: number) => void;
  initialSpecUsl: number; setInitialSpecUsl: (v: number) => void;
  initialSpecLsl: number; setInitialSpecLsl: (v: number) => void;
  initialSpecMeasurements: number[]; setInitialSpecMeasurements: (v: number[]) => void;
  sketchPhoto: string; setSketchPhoto: (v: string) => void;
  problemStatement: string; setProblemStatement: (v: string) => void;
  whatIs: string; setWhatIs: (v: string) => void;
  whatIsNot: string; setWhatIsNot: (v: string) => void;
  whereIs: string; setWhereIs: (v: string) => void;
  whereIsNot: string; setWhereIsNot: (v: string) => void;
  howIs: string; setHowIs: (v: string) => void;
  howIsNot: string; setHowIsNot: (v: string) => void;
  whenIs: string; setWhenIs: (v: string) => void;
  whenIsNot: string; setWhenIsNot: (v: string) => void;
}

export function PpsrFormStep1(props: PpsrFormStep1Props) {
  return (
    <div className="space-y-6">
      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center gap-2 border-b border-line pb-2">
          <User className="w-4 h-4 text-brand shrink-0" />
          <h4 className="text-sm font-semibold text-ink">Step 1.1: General parameters</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Problem / project title" required>
            <Input
              type="text"
              required
              value={props.title}
              onChange={(e) => props.setTitle(e.target.value)}
              placeholder="e.g. Micro-dust contamination in paint booth"
            />
          </Field>
          <Field label="Plant location">
            <Select value={props.plant} onChange={(e) => props.setPlant(e.target.value)}>
              <option value="Division Power System Takwe Pune">Division Power System Takwe Pune</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Line / station">
            <Input
              type="text"
              value={props.lineStation}
              onChange={(e) => props.setLineStation(e.target.value)}
              placeholder="e.g. Paint Cabin ST-3"
            />
          </Field>
          <Field label="Product / component">
            <Input
              type="text"
              value={props.productComponent}
              onChange={(e) => props.setProductComponent(e.target.value)}
              placeholder="e.g. SUV-500 side door"
            />
          </Field>
          <Field label="Amount defects">
            <Input
              type="text"
              value={props.amountDefects}
              onChange={(e) => props.setAmountDefects(e.target.value)}
              placeholder="e.g. 8% defect rate"
            />
          </Field>
          <Field label="Discovered on">
            <Input
              type="date"
              value={props.discoveredOn}
              onChange={(e) => props.setDiscoveredOn(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Discovered by">
            <Input
              type="text"
              value={props.discoveredBy}
              onChange={(e) => props.setDiscoveredBy(e.target.value)}
              placeholder="e.g. Suresh Kumar (QA Inspector)"
            />
          </Field>
          <Field label="Repeat case?">
            <Select
              value={props.repeatCase}
              onChange={(e) => props.setRepeatCase(e.target.value as 'yes' | 'no')}
            >
              <option value="no">No, first time occurrence</option>
              <option value="yes">Yes, recurring problem</option>
            </Select>
          </Field>
        </div>

        <Card className="bg-surface space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
            <h4 className="text-sm font-semibold text-ink">Step 1.1: Initial problem evidence options</h4>

            <div className="flex items-center gap-1.5 bg-sunken p-1 rounded-md border border-line">
              <Button
                size="sm"
                variant={props.initialEvidenceType === 'data' ? 'primary' : 'ghost'}
                icon={TrendingDown}
                onClick={() => props.setInitialEvidenceType('data')}
              >
                Data (date &amp; defects)
              </Button>
              <Button
                size="sm"
                variant={props.initialEvidenceType === 'photo' ? 'primary' : 'ghost'}
                icon={Camera}
                onClick={() => props.setInitialEvidenceType('photo')}
              >
                Photo upload
              </Button>
            </div>
          </div>

          {(props.initialEvidenceType === 'data' || props.initialEvidenceType === 'both') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <span className="text-xs font-semibold text-ink">Initial defect data input</span>
                <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddInitialDefectRow}>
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
                  {props.initialDefectTrendData.map((row, idx) => (
                    <Tr key={idx}>
                      <Td className="text-ink-muted tabular-nums">{idx + 1}</Td>
                      <Td>
                        <Input
                          type="text"
                          value={row.date}
                          onChange={(e) => props.handleUpdateInitialDefectRow(idx, 'date', e.target.value)}
                          placeholder="e.g. 13-12-2027"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          step="0.1"
                          value={row.defectsCount}
                          onChange={(e) => props.handleUpdateInitialDefectRow(idx, 'defectsCount', parseFloat(e.target.value) || 0)}
                          className="w-28"
                        />
                      </Td>
                      <Td className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          aria-label="Remove data point"
                          onClick={() => props.handleRemoveInitialDefectRow(idx)}
                        />
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>

              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <TrendingDown className="w-3.5 h-3.5 text-ok" />
                  <span>Initial defect baseline chart</span>
                </div>

                <Card className="bg-sunken/30 p-3">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={props.initialDefectTrendData.map(d => ({ name: d.date, defects: d.defectsCount }))}>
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
                usl={props.initialSpecUsl}
                lsl={props.initialSpecLsl}
                measurements={props.initialSpecMeasurements}
                onUslChange={props.setInitialSpecUsl}
                onLslChange={props.setInitialSpecLsl}
                onMeasurementsChange={props.setInitialSpecMeasurements}
                title="Specification-limit trend graph (initial baseline)"
              />
            </div>
          )}

          {(props.initialEvidenceType === 'photo' || props.initialEvidenceType === 'both') && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Camera className="w-4 h-4 text-brand" />
                <span>Initial defect photo upload</span>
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
                    id="photo-upload-step1"
                  />
                  <label
                    htmlFor="photo-upload-step1"
                    className="w-full h-[var(--control-h)] bg-sunken/40 hover:bg-sunken border border-dashed border-control rounded-md px-4 flex items-center justify-center gap-2 cursor-pointer transition-colors text-xs font-medium text-brand-ink"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Choose defect photo</span>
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
                  <img src={props.sketchPhoto} alt="Initial defect evidence" className="w-20 h-20 object-cover rounded-md border border-line" />
                  <div className="space-y-1">
                    <Badge tone="ok">Initial photo attached</Badge>
                    <div>
                      <Button size="sm" variant="danger" onClick={() => props.setSketchPhoto('')}>
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        <Field label="Detailed problem statement" required>
          <Textarea
            value={props.problemStatement}
            onChange={(e) => props.setProblemStatement(e.target.value)}
            required
            rows={3}
            placeholder="Detail the failure symptoms, defective quantities, frequency, and impact on production flow..."
          />
        </Field>
      </Card>

      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center gap-2 border-b border-line pb-2">
          <SlidersHorizontal className="w-4 h-4 text-brand shrink-0" />
          <h4 className="text-sm font-semibold text-ink">Step 1.2: Facts analysis (IS / IS NOT comparison)</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card stripe="danger" className="bg-danger-tint/20 space-y-3">
            <h5 className="text-xs font-semibold text-danger-ink flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-danger shrink-0" />
              <span>The problem IS (NOK — Non-conforming)</span>
            </h5>
            <Field label="What is the problem?">
              <Input type="text" value={props.whatIs} onChange={(e) => props.setWhatIs(e.target.value)} placeholder="e.g. Specks on SUV side doors" />
            </Field>
            <Field label="Where is the problem?">
              <Input type="text" value={props.whereIs} onChange={(e) => props.setWhereIs(e.target.value)} placeholder="e.g. ST-3 spray cabin" />
            </Field>
            <Field label="How is the problem happening?">
              <Input type="text" value={props.howIs} onChange={(e) => props.setHowIs(e.target.value)} placeholder="e.g. Continuous 8% rework rate" />
            </Field>
            <Field label="When is the problem observed?">
              <Input type="text" value={props.whenIs} onChange={(e) => props.setWhenIs(e.target.value)} placeholder="e.g. Shift B July 8" />
            </Field>
          </Card>

          <Card stripe="ok" className="bg-ok-tint/20 space-y-3">
            <h5 className="text-xs font-semibold text-ok-ink flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-ok shrink-0" />
              <span>The problem IS NOT (OK — Conforming)</span>
            </h5>
            <Field label="What is not the problem?">
              <Input type="text" value={props.whatIsNot} onChange={(e) => props.setWhatIsNot(e.target.value)} placeholder="e.g. No thin coat or paint runs" />
            </Field>
            <Field label="Where is not the problem?">
              <Input type="text" value={props.whereIsNot} onChange={(e) => props.setWhereIsNot(e.target.value)} placeholder="e.g. Hosur or Chennai plants" />
            </Field>
            <Field label="How is not the problem?">
              <Input type="text" value={props.howIsNot} onChange={(e) => props.setHowIsNot(e.target.value)} placeholder="e.g. Intermittent, seasonal, random" />
            </Field>
            <Field label="When is not the problem?">
              <Input type="text" value={props.whenIsNot} onChange={(e) => props.setWhenIsNot(e.target.value)} placeholder="e.g. Previous month batches" />
            </Field>
          </Card>
        </div>
      </Card>
    </div>
  );
}
