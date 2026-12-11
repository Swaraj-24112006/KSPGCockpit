import React from 'react';
import {
  Plus,
  Trash2,
  Upload,
  Eye,
  X,
  Check,
} from 'lucide-react';
import { Banner, Button, Checkbox, EmptyState, Field, Input, Select } from '../../../../ui';
import { MachineCheckpoint, PokayokeCheckpoint } from '../../types';

interface MasterMachineTabProps {
  checkpoints: MachineCheckpoint[];
  uploadingCheckpointId: string | null;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, field: keyof MachineCheckpoint, value: any) => void;
  onTriggerUpload: (checkpointId: string, isPokayoke: boolean) => void;
  onRemovePhoto: (checkpointId: string, isPokayoke: boolean) => void;
  onPreviewPhoto: (url: string) => void;
}

export const MasterMachineTab: React.FC<MasterMachineTabProps> = ({
  checkpoints,
  uploadingCheckpointId,
  onAdd,
  onDelete,
  onUpdate,
  onTriggerUpload,
  onRemovePhoto,
  onPreviewPhoto,
}) => {
  return (
    <div className="space-y-4">
      <Banner
        tone="info"
        action={
          <Button type="button" variant="primary" size="sm" icon={Plus} onClick={onAdd}>
            Add checkpoint
          </Button>
        }
      >
        Enter the physical parameters operators must check at this machine, with optional MinIO standard reference photos.
      </Banner>

      {checkpoints.length === 0 ? (
        <EmptyState
          title="No machine checkpoints entered yet"
          body='Click "Add checkpoint" to define the first inspection item.'
        />
      ) : (
        <div className="space-y-3">
          {checkpoints.map((item, index) => (
            <div
              key={item.id}
              className="bg-sunken border border-line rounded-lg p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1">
                  <span className="w-7 h-7 rounded-md bg-brand-tint text-brand-ink border border-line text-xs font-code font-semibold flex items-center justify-center shrink-0">
                    {item.sn || index + 1}
                  </span>
                  <Input
                    type="text"
                    value={item.checkPoint}
                    onChange={(e) => onUpdate(item.id, 'checkPoint', e.target.value)}
                    placeholder="Checkpoint name or item to verify..."
                    className="sm:max-w-md font-semibold"
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  onClick={() => onDelete(item.id)}
                  title="Delete checkpoint"
                  aria-label="Delete checkpoint"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Standard / acceptance criteria">
                  <Input
                    type="text"
                    value={item.standard}
                    onChange={(e) => onUpdate(item.id, 'standard', e.target.value)}
                    placeholder="e.g. 4 - 6 bar / No dust"
                  />
                </Field>

                <Field label="Equipment model">
                  <Input
                    type="text"
                    value={item.model}
                    onChange={(e) => onUpdate(item.id, 'model', e.target.value)}
                    placeholder="e.g. Panther WP VP"
                  />
                </Field>

                <Field label="Frequency">
                  <Select
                    value={item.freq}
                    onChange={(e) => onUpdate(item.id, 'freq', e.target.value)}
                  >
                    <option value="Per shift/ Setup">Per shift / Setup</option>
                    <option value="Per shift/ Setup (After 4 Hrs)">Per shift (After 4 Hrs)</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </Select>
                </Field>
              </div>

              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-3">
                <Checkbox
                  label="Operator photo required"
                  checked={item.photoRequired}
                  onChange={(e) => onUpdate(item.id, 'photoRequired', e.target.checked)}
                />

                <div className="flex items-center gap-2">
                  {item.referencePhotoUrl ? (
                    <div className="flex items-center gap-1.5 bg-ok-tint border border-line px-2.5 py-1 rounded-md">
                      <Check className="w-3.5 h-3.5 text-ok-ink" />
                      <span className="text-xs font-medium text-ok-ink">Reference photo set</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={Eye}
                        onClick={() => item.referencePhotoUrl && onPreviewPhoto(item.referencePhotoUrl)}
                        title="View photo"
                        aria-label="View photo"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={X}
                        onClick={() => onRemovePhoto(item.id, false)}
                        title="Remove photo"
                        aria-label="Remove photo"
                      />
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={uploadingCheckpointId === item.id}
                      icon={Upload}
                      onClick={() => onTriggerUpload(item.id, false)}
                    >
                      {uploadingCheckpointId === item.id
                        ? 'Uploading to MinIO...'
                        : 'Attach standard reference photo'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface MasterPokayokeTabProps {
  checkpoints: PokayokeCheckpoint[];
  uploadingCheckpointId: string | null;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, field: keyof PokayokeCheckpoint, value: any) => void;
  onTriggerUpload: (checkpointId: string, isPokayoke: boolean) => void;
  onRemovePhoto: (checkpointId: string, isPokayoke: boolean) => void;
  onPreviewPhoto: (url: string) => void;
}

export const MasterPokayokeTab: React.FC<MasterPokayokeTabProps> = ({
  checkpoints,
  uploadingCheckpointId,
  onAdd,
  onDelete,
  onUpdate,
  onTriggerUpload,
  onRemovePhoto,
  onPreviewPhoto,
}) => {
  return (
    <div className="space-y-4">
      <Banner
        tone="ok"
        action={
          <Button type="button" variant="primary" size="sm" icon={Plus} onClick={onAdd}>
            Add Pokayoke
          </Button>
        }
      >
        Configure Pokayoke (mistake-proofing) sensors, interlocks, and verification rules for this machine.
      </Banner>

      {checkpoints.length === 0 ? (
        <EmptyState
          title="No Pokayoke checkpoints configured yet"
          body='Click "Add Pokayoke" to add error-proofing checks.'
        />
      ) : (
        <div className="space-y-3">
          {checkpoints.map((item) => (
            <div
              key={item.id}
              className="bg-sunken border border-line rounded-lg p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-1">
                  <span className="w-7 h-7 rounded-md bg-brand text-white text-xs font-code font-semibold flex items-center justify-center shrink-0">
                    {item.sn}
                  </span>
                  <Input
                    type="text"
                    value={item.pokayoke}
                    onChange={(e) => onUpdate(item.id, 'pokayoke', e.target.value)}
                    placeholder="Pokayoke sensor or interlock name..."
                    className="sm:max-w-md font-semibold"
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  onClick={() => onDelete(item.id)}
                  title="Delete Pokayoke"
                  aria-label="Delete Pokayoke"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Verification method">
                  <Input
                    type="text"
                    value={item.verifyMethod}
                    onChange={(e) => onUpdate(item.id, 'verifyMethod', e.target.value)}
                    placeholder="e.g. Skip part loading"
                  />
                </Field>

                <Field label="Model target">
                  <Input
                    type="text"
                    value={item.model}
                    onChange={(e) => onUpdate(item.id, 'model', e.target.value)}
                    placeholder="e.g. Panther VP"
                  />
                </Field>

                <Field label="Photo evidence requirement">
                  <Select
                    value={item.requiredPhotoCount}
                    onChange={(e) => {
                      const count = Number(e.target.value);
                      onUpdate(item.id, 'requiredPhotoCount', count);
                      onUpdate(
                        item.id,
                        'photoRequirementLabel',
                        count === 2 ? 'Before and after photo' : count === 1 ? 'Yes' : 'None'
                      );
                    }}
                  >
                    <option value={1}>1 photo required (Standard)</option>
                    <option value={2}>2 photos required (Before &amp; After)</option>
                    <option value={0}>No photo required</option>
                  </Select>
                </Field>
              </div>

              <div className="pt-2 border-t border-line flex items-center justify-end gap-2">
                {item.referencePhotoUrl ? (
                  <div className="flex items-center gap-1.5 bg-ok-tint border border-line px-2.5 py-1 rounded-md">
                    <Check className="w-3.5 h-3.5 text-ok-ink" />
                    <span className="text-xs font-medium text-ok-ink">Reference SOP attached</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={Eye}
                      onClick={() => item.referencePhotoUrl && onPreviewPhoto(item.referencePhotoUrl)}
                      title="View photo"
                      aria-label="View photo"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={X}
                      onClick={() => onRemovePhoto(item.id, true)}
                      title="Remove photo"
                      aria-label="Remove photo"
                    />
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={uploadingCheckpointId === item.id}
                    icon={Upload}
                    onClick={() => onTriggerUpload(item.id, true)}
                  >
                    {uploadingCheckpointId === item.id
                      ? 'Uploading to MinIO...'
                      : 'Attach sensor reference photo'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
