import React from 'react';
import {
  Check,
  CheckCircle2,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import { ImpactItem, Kaizen, KaizenImpactAssessment } from '../../../../types';
import { Badge, Banner, Button, Card, EmptyState, Field, Input, Select, Textarea } from '../../../../ui';

interface ImpactCategoryMeta {
  key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface KaizenImpactSheetBodyProps {
  kaizen: Kaizen;
  impactData: KaizenImpactAssessment;
  items: ImpactCategoryMeta[];
  totalRequired: number;
  totalCompleted: number;
  isAllCompleted: boolean;
  newResourceName: string;
  setNewResourceName: (v: string) => void;
  newResourceRole: string;
  setNewResourceRole: (v: string) => void;
  newResourceTask: string;
  setNewResourceTask: (v: string) => void;
  currentWorker: string;
  setCurrentWorker: (v: string) => void;
  toggleRequired: (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => void;
  updateImpactItem: (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate', fields: Partial<ImpactItem>) => void;
  handleAddResource: () => void;
  handleRemoveResource: (id: string) => void;
  handleCompleteItem: (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => void;
  handleSaveAssessment: () => void;
  handleSubmitFinalClosure: () => void;
}

export function KaizenImpactSheetBody({
  kaizen,
  impactData,
  items,
  totalRequired,
  totalCompleted,
  isAllCompleted,
  newResourceName,
  setNewResourceName,
  newResourceRole,
  setNewResourceRole,
  newResourceTask,
  setNewResourceTask,
  currentWorker,
  setCurrentWorker,
  toggleRequired,
  updateImpactItem,
  handleAddResource,
  handleRemoveResource,
  handleCompleteItem,
  handleSaveAssessment,
  handleSubmitFinalClosure,
}: KaizenImpactSheetBodyProps) {
  return (
    <div
      id="fivem-impact-sheet-container"
      className="bg-surface rounded-lg p-6 md:p-8 border border-line-strong space-y-6 text-ink"
    >
      <div className="border-b border-line-strong pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge tone="warn">5M &amp; process impact sheet</Badge>
            <Badge tone="neutral">
              <span className="font-code">{kaizen.srNo}</span>
            </Badge>
            <Badge tone={impactData.overallClosureStatus === 'Fully Closed' ? 'ok' : 'warn'}>
              {impactData.overallClosureStatus || 'In-Progress'}
            </Badge>
          </div>
          <h2 className="text-xl font-semibold text-ink">
            Post-Kaizen process impact assessment &amp; closure
          </h2>
        </div>

        <Card padding="md" className="bg-sunken text-right shrink-0">
          <span className="text-xs text-ink-muted block">Review completion progress</span>
          <span className="text-base font-semibold font-code text-ok-ink tabular-nums">
            {totalCompleted} / {totalRequired} items signed off
          </span>
        </Card>
      </div>

      <Card padding="md" className="bg-sunken text-xs space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2">
          <div>
            <span className="text-ink-muted block">Kaizen title:</span>
            <span className="font-semibold text-ink text-sm">{kaizen.title}</span>
          </div>
          <div className="sm:text-right">
            <span className="text-ink-muted block">Kaizen initiator:</span>
            <span className="font-code font-semibold text-ok-ink">{kaizen.ideaBy}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-ink-muted pt-1">
          <div>Minifactory: <span className="font-semibold text-ink">{kaizen.minifactory}</span></div>
          <div>Location: <span className="font-semibold text-ink">{kaizen.location}</span></div>
          <div>Machine: <span className="font-semibold text-ink">{kaizen.machine}</span></div>
          <div>CFT status: <span className="font-semibold text-ink">{kaizen.status}</span></div>
        </div>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-line pb-2 gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-warn" />
            <h3 className="text-sm font-semibold text-ink">
              1. Committee review matrix (5M, Safety, PFD &amp; PFMEA)
            </h3>
          </div>
          <span className="text-xs text-ink-muted">Toggle requirement &amp; assign actions</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const data = impactData[item.key];
            const IconComp = item.icon;

            return (
              <Card
                key={item.key}
                padding="md"
                stripe={data.required ? 'brand' : undefined}
                className={data.required ? '' : 'opacity-65 bg-sunken'}
              >
                <div className="flex items-center justify-between border-b border-line pb-2.5 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <IconComp className="w-4 h-4 text-brand shrink-0" />
                    <h4 className="text-xs font-semibold text-ink truncate">{item.label}</h4>
                  </div>

                  <Button
                    size="sm"
                    variant={data.required ? 'primary' : 'secondary'}
                    onClick={() => toggleRequired(item.key)}
                  >
                    {data.required ? 'Impact needed' : 'Not required'}
                  </Button>
                </div>

                {data.required && (
                  <div className="mt-3 space-y-2.5">
                    <Field label="Action description / specific standard update">
                      <Input
                        type="text"
                        value={data.description || ''}
                        onChange={(e) => updateImpactItem(item.key, { description: e.target.value })}
                        placeholder="e.g. Update SOP drawing and operator check card"
                      />
                    </Field>
                    <Field label="Assigned responsibility">
                      <Input
                        type="text"
                        value={data.assignedTo || kaizen.ideaBy}
                        onChange={(e) => updateImpactItem(item.key, { assignedTo: e.target.value })}
                      />
                    </Field>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between border-b border-line pb-2 gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-semibold text-ink">
              2. Allocated helper resources ({impactData.allocatedResources.length})
            </h3>
          </div>
          <span className="text-xs text-ink-muted">Assign plant experts to assist initiator</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <Card padding="md" className="md:col-span-5 bg-sunken space-y-3">
            <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-brand" />
              <span>Allocate support member</span>
            </h4>

            <div className="space-y-2.5">
              <Field label="Member name" required>
                <Input
                  type="text"
                  value={newResourceName}
                  onChange={(e) => setNewResourceName(e.target.value)}
                  placeholder="e.g. Sunita Rao"
                />
              </Field>
              <Field label="Role / dept">
                <Select value={newResourceRole} onChange={(e) => setNewResourceRole(e.target.value)}>
                  <option value="Quality Engineer">Quality Engineer</option>
                  <option value="Safety Specialist">Safety Specialist</option>
                  <option value="Process Lead">Process Lead</option>
                  <option value="Tooling Specialist">Tooling Specialist</option>
                  <option value="Maintenance Engineer">Maintenance Engineer</option>
                </Select>
              </Field>
              <Field label="Assigned task">
                <Input
                  type="text"
                  value={newResourceTask}
                  onChange={(e) => setNewResourceTask(e.target.value)}
                  placeholder="e.g. PFMEA revision"
                />
              </Field>
            </div>

            <Button variant="primary" icon={Plus} onClick={handleAddResource} className="w-full">
              Add helper to team
            </Button>
          </Card>

          <div className="md:col-span-7">
            {impactData.allocatedResources.length === 0 ? (
              <EmptyState
                title="No additional helpers allocated"
                body={`${kaizen.ideaBy || 'Initiator'} handles all standard impact closure tasks.`}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {impactData.allocatedResources.map((res) => (
                  <Card key={res.id} padding="md" className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-xs text-ink">{res.name}</span>
                        <Badge tone="neutral">{res.role}</Badge>
                      </div>
                      <p className="text-xs text-ink-muted truncate">
                        Task: <span className="font-medium text-ink">{res.taskAssigned}</span>
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      onClick={() => handleRemoveResource(res.id)}
                      title="Remove helper"
                    />
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4 pt-2 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-ok" />
            <h3 className="text-sm font-semibold text-ink">
              3. Log sign-off credentials &amp; execution closure
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-ok shrink-0" />
            <span className="text-xs text-ink-muted">Role:</span>
            <div className="w-60">
              <Select value={currentWorker} onChange={(e) => setCurrentWorker(e.target.value)}>
                <option value={kaizen.ideaBy}>{kaizen.ideaBy} (Initiator)</option>
                {impactData.allocatedResources.map((r) => (
                  <option key={r.id} value={`${r.name} (${r.role})`}>
                    {r.name} ({r.role})
                  </option>
                ))}
                <option value="Sanjay Patil (Safety Specialist)">Sanjay Patil (Safety Specialist)</option>
                <option value="Sunita Rao (Quality Lead)">Sunita Rao (Quality Lead)</option>
                <option value="Amit Mehta (Kaizen Lead)">Amit Mehta (Kaizen Lead)</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const data = impactData[item.key];
            const IconComp = item.icon;

            if (!data.required) {
              return (
                <div key={item.key} className="bg-sunken border border-line rounded-md p-3 text-xs flex items-center justify-between text-ink-muted">
                  <div className="flex items-center gap-2">
                    <IconComp className="w-4 h-4 text-ink-subtle" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <Badge tone="neutral">Not required</Badge>
                </div>
              );
            }

            return (
              <Card
                key={item.key}
                padding="md"
                stripe={data.status === 'Completed' ? 'ok' : 'warn'}
                className="space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <IconComp className="w-4 h-4 text-brand" />
                    <h4 className="text-xs font-semibold text-ink">{item.label}</h4>
                  </div>

                  <Badge tone={data.status === 'Completed' ? 'ok' : 'warn'}>
                    {data.status === 'Completed' ? `Completed on ${data.completedDate}` : 'Pending sign-off'}
                  </Badge>
                </div>

                <div className="text-xs text-ink bg-sunken p-2.5 rounded border border-line space-y-0.5">
                  <div>Action needed: <span className="font-semibold">{data.description || 'Action required as per committee review'}</span></div>
                  <div className="text-ink-muted">Assigned responsibility: <span className="font-semibold text-ink">{data.assignedTo || kaizen.ideaBy}</span></div>
                </div>

                <Field label="Evidence / verification remarks">
                  <Textarea
                    value={data.notes || ''}
                    onChange={(e) => updateImpactItem(item.key, { notes: e.target.value })}
                    rows={2}
                    placeholder="e.g. Updated SOP document #SOP-5M-102 and conducted operator retraining."
                  />
                </Field>

                <div className="flex justify-end pt-1">
                  {data.status === 'Completed' ? (
                    <Badge tone="ok">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Signed off by {data.completedBy}</span>
                    </Badge>
                  ) : (
                    <Button size="sm" variant="primary" icon={Check} onClick={() => handleCompleteItem(item.key)}>
                      Sign off &amp; complete item
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <Banner
        tone={isAllCompleted ? 'ok' : 'warn'}
        title={`Overall impact closure progress: ${totalCompleted} of ${totalRequired} completed`}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="secondary" icon={Save} onClick={handleSaveAssessment}>
              Save draft
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={Send}
              disabled={!isAllCompleted}
              onClick={handleSubmitFinalClosure}
            >
              Submit final Kaizen closure
            </Button>
          </div>
        }
      >
        {isAllCompleted
          ? 'All required process impacts have been signed off. Submit to finalize closure.'
          : 'Complete all required 5M, Safety, PFD, and PFMEA items above to enable final closure.'}
      </Banner>
    </div>
  );
}
