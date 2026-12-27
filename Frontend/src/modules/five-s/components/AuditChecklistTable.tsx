import React from 'react';
import { Camera } from 'lucide-react';
import { Badge, Field, Input, Table, Td, Th, Tr } from '../../../ui';
import type { ChecklistQuestion, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { LiveCameraCapture } from './LiveCameraCapture';

export interface QuestionDraft {
  score: number | null;
  uploadedPhoto: UploadedPhoto | null;
  previewUrl: string | null;
  note: string;
}

interface AuditChecklistTableProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  questions: ChecklistQuestion[];
  drafts: Record<number, QuestionDraft>;
  onUpdateDraft: (questionId: number, patch: Partial<QuestionDraft>) => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const AuditChecklistTable: React.FC<AuditChecklistTableProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  questions,
  drafts,
  onUpdateDraft,
  onInspectPhoto,
}) => {
  return (
    <Table>
      <thead>
        <tr>
          <Th className="w-28">Question</Th>
          <Th>Checkpoint &amp; options (1 = poor, 5 = standard)</Th>
          <Th className="w-56 text-center">Score (1-5)</Th>
          <Th className="w-36 text-center">Evidence</Th>
        </tr>
      </thead>
      <tbody>
        {questions.map((q) => {
          const draft = drafts[q.id] || {
            score: null,
            uploadedPhoto: null,
            previewUrl: null,
            note: '',
          };
          const needsEvidence = draft.score !== null && draft.score <= 3;

          return (
            <React.Fragment key={q.id}>
              <Tr status={needsEvidence ? 'warn' : undefined}>
                <Td className="font-semibold whitespace-nowrap align-top py-2.5">
                  <div>{q.code}</div>
                  <div className="text-xs font-normal text-ink-muted">
                    {q.pillar.replace(/_/g, ' ')}
                  </div>
                </Td>
                <Td className="py-2.5">
                  <div className="font-semibold text-sm text-ink mb-1">{q.text}</div>
                  <div className="space-y-0.5 text-xs text-ink-muted">
                    {q.options.map((opt) => (
                      <div
                        key={opt.score}
                        className={draft.score === opt.score ? 'text-ink font-semibold' : undefined}
                      >
                        {opt.score}. {opt.label}
                      </div>
                    ))}
                  </div>
                </Td>
                <Td className="align-top py-2.5">
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((val) => {
                      const active = draft.score === val;
                      const activeCls =
                        val >= 4
                          ? 'bg-ok border-ok text-white'
                          : val === 3
                            ? 'bg-warn border-warn text-white'
                            : 'bg-danger border-danger text-white';
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onUpdateDraft(q.id, { score: val })}
                          className={`min-h-[38px] rounded-md font-semibold text-sm tabular-nums border cursor-pointer transition-colors ${
                            active ? activeCls : 'bg-surface border-control text-ink hover:bg-sunken'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </Td>
                <Td className="text-center align-top py-2.5">
                  {draft.score === null ? (
                    <Badge tone="neutral">Pending</Badge>
                  ) : !needsEvidence ? (
                    <Badge tone="ok">OK (4-5)</Badge>
                  ) : draft.uploadedPhoto ? (
                    <Badge tone="ok">Before uploaded</Badge>
                  ) : (
                    <Badge tone="danger">Photo required</Badge>
                  )}
                </Td>
              </Tr>

              {needsEvidence && (
                <tr>
                  <td colSpan={4} className="bg-warn-tint/40 border-b border-line p-3">
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-warn-ink">
                        <Camera className="w-4 h-4" strokeWidth={1.75} />
                        <span>
                          Score {draft.score}/5 requires a live before photo and description ({draft.score && draft.score <= 2 ? '4h' : '8h'} TAT target)
                        </span>
                      </div>

                      <LiveCameraCapture
                        zone={zone}
                        shift={shift}
                        auditorName={auditorName}
                        label={`Before photo: ${subLineCode} ${q.code} (${draft.score}/5)`}
                        kind="before"
                        uploadedPhoto={draft.uploadedPhoto}
                        previewUrl={draft.previewUrl}
                        onUploaded={(photo, previewUrl) =>
                          onUpdateDraft(q.id, { uploadedPhoto: photo, previewUrl })
                        }
                        compact
                        onInspectPhoto={onInspectPhoto}
                      />

                      <Field label="Problem description (minimum 5 characters)" required>
                        <Input
                          type="text"
                          value={draft.note}
                          onChange={(e) => onUpdateDraft(q.id, { note: e.target.value })}
                          placeholder={`Describe ${q.code} non-compliance...`}
                        />
                      </Field>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          );
        })}
      </tbody>
    </Table>
  );
};
