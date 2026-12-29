import React, { useEffect, useState } from 'react';
import { Eye, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, Field, Input, Textarea } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AssignmentCoverageSummary,
  ChecklistOption,
  ChecklistQuestion,
  CockpitFiveSUser,
  ShiftAssignmentItem,
  ZoneCode,
  ZoneItem,
} from '../types';
import { GOLDEN_PHOTOS_BY_ZONE } from '../utils/assets';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { ShiftAssignmentsSection } from './ShiftAssignmentsSection';

interface StandardsConfigViewProps {
  user: FiveSUserContext;
  zones: ZoneItem[];
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { src?: string; title: string; subtitle?: string }) => void;
}

function sortOptionsByScore(options: ChecklistOption[]): ChecklistOption[] {
  return [...options].sort((a, b) => a.score - b.score);
}

function buildOptionDraftMap(options: ChecklistOption[]): Record<number, string> {
  const map: Record<number, string> = {};
  for (const opt of sortOptionsByScore(options)) {
    map[opt.score] = opt.label;
  }
  return map;
}

export const StandardsConfigView: React.FC<StandardsConfigViewProps> = ({
  user,
  zones,
  onNotify,
  onInspectPhoto,
}) => {
  const isCoordinator = user.five_s_role === 'coordinator';
  const [selectedZone, setSelectedZone] = useState<ZoneCode | 'GLOBAL'>(zones[0]?.code || 'MF1');
  const [questions, setQuestions] = useState<ChecklistQuestion[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [coverage, setCoverage] = useState<AssignmentCoverageSummary | null>(null);
  const [cockpitUsers, setCockpitUsers] = useState<CockpitFiveSUser[]>([]);
  const [editingText, setEditingText] = useState<Record<number, string>>({});
  const [editingOptions, setEditingOptions] = useState<Record<number, Record<number, string>>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadConfig = async () => {
    try {
      const [qRes, aRes, covRes, dirRes] = await Promise.all([
        fiveSApi.getChecklist(selectedZone),
        fiveSApi.getAssignments(),
        fiveSApi.getAssignmentCoverage(),
        isCoordinator ? fiveSApi.getCockpitUsers().catch(() => []) : Promise.resolve([]),
      ]);
      setQuestions(qRes);
      setAssignments(aRes);
      setCoverage(covRes);
      setCockpitUsers(dirRes);
      const textMap: Record<number, string> = {};
      const optionMap: Record<number, Record<number, string>> = {};
      for (const q of qRes) {
        textMap[q.id] = q.text;
        optionMap[q.id] = buildOptionDraftMap(q.options);
      }
      setEditingText(textMap);
      setEditingOptions(optionMap);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to load configuration.', 'danger');
    }
  };

  useEffect(() => {
    void loadConfig();
  }, [selectedZone]);

  const isQuestionDirty = (q: ChecklistQuestion): boolean => {
    const draftText = (editingText[q.id] ?? q.text).trim();
    if (draftText !== q.text.trim()) return true;
    const draftOpts = editingOptions[q.id];
    if (!draftOpts) return false;
    return sortOptionsByScore(q.options).some(
      (opt) => (draftOpts[opt.score] ?? opt.label).trim() !== opt.label.trim()
    );
  };

  const handleResetQuestion = (q: ChecklistQuestion) => {
    setEditingText((prev) => ({ ...prev, [q.id]: q.text }));
    setEditingOptions((prev) => ({ ...prev, [q.id]: buildOptionDraftMap(q.options) }));
  };

  const handleSaveQuestion = async (q: ChecklistQuestion) => {
    const nextText = (editingText[q.id] ?? q.text).trim();
    if (nextText.length < 3) {
      onNotify('Question text must be at least 3 characters. Enter a longer question.', 'danger');
      return;
    }

    const sortedOpts = sortOptionsByScore(q.options);
    const optDraft = editingOptions[q.id] ?? {};
    const nextOptions = sortedOpts.map((opt) => ({
      score: opt.score,
      label: (optDraft[opt.score] ?? opt.label).trim(),
    }));
    const blankOpt = nextOptions.find((opt) => opt.label.length === 0);
    if (blankOpt) {
      onNotify(
        `Option label for score ${blankOpt.score} on ${q.code} cannot be blank. Enter a scoring description.`,
        'danger'
      );
      return;
    }
    if (nextOptions.length !== 5) {
      onNotify(`${q.code} must have all 5 scoring options (1 to 5).`, 'danger');
      return;
    }

    const textChanged = nextText !== q.text.trim();
    const optionsChanged = sortedOpts.some((opt, idx) => nextOptions[idx]?.label !== opt.label.trim());

    setSavingId(q.id);
    try {
      if (selectedZone !== 'GLOBAL' && q.zone === null) {
        if (!textChanged && !optionsChanged) {
          onNotify(
            `Edit ${q.code} wording or options to create a ${selectedZone}-specific override.`,
            'danger'
          );
          return;
        }
        await fiveSApi.createQuestion({
          code: q.code,
          pillar: q.pillar,
          text: nextText,
          order: q.order,
          active: q.active,
          zone: selectedZone,
          options: nextOptions,
        });
        onNotify(`Created ${selectedZone} override for ${q.code}.`, 'ok');
      } else {
        await fiveSApi.updateQuestion(q.id, {
          text: nextText,
          options: nextOptions,
        });
        onNotify(`Saved ${q.code}${q.zone ? ` (${q.zone})` : ' (Global)'}.`, 'ok');
      }
      await loadConfig();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to save question.', 'danger');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Golden standard visuals</h3>
          <ShieldCheck className="w-4 h-4 text-brand" strokeWidth={1.75} />
        </div>
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {zones.map((zone) => {
            const src = GOLDEN_PHOTOS_BY_ZONE[zone.code];
            return (
              <div
                key={zone.code}
                className="rounded-md border border-line bg-surface overflow-hidden flex flex-col"
              >
                <div
                  data-theme="control-room"
                  className="aspect-[4/3] w-full bg-canvas relative cursor-pointer"
                  onClick={() =>
                    onInspectPhoto({
                      src,
                      title: `${zone.name} golden standard`,
                      subtitle: zone.golden_standard_caption,
                    })
                  }
                >
                  <img src={src} alt={zone.name} className="w-full h-full object-cover" />
                  <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 bg-canvas/85 text-ink flex items-center justify-between text-xs font-semibold">
                    <span>{zone.short_name} standard</span>
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </div>
                </div>
                <div className="p-3 space-y-1 flex-1">
                  <div className="text-sm font-semibold text-ink">{zone.name}</div>
                  <div className="text-xs font-medium text-brand-ink">{zone.lines_summary}</div>
                  {zone.golden_standard_cues.map((cue, idx) => (
                    <div key={idx} className="text-xs text-ink-muted">
                      · {cue}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Active checklist questions (Q1-Q11)</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {isCoordinator && (
              <Button
                type="button"
                size="sm"
                variant={selectedZone === 'GLOBAL' ? 'primary' : 'secondary'}
                onClick={() => setSelectedZone('GLOBAL')}
              >
                Global default
              </Button>
            )}
            {zones.map((z) => (
              <Button
                key={z.code}
                type="button"
                size="sm"
                variant={selectedZone === z.code ? 'primary' : 'secondary'}
                onClick={() => setSelectedZone(z.code)}
              >
                {z.short_name}
              </Button>
            ))}
          </div>
        </div>
        <div className="p-3 space-y-3">
          {questions.map((q) => {
            const sortedOptions = sortOptionsByScore(q.options);
            const draftText = editingText[q.id] ?? q.text;
            const trimmedLen = draftText.trim().length;
            const textError =
              trimmedLen === 0
                ? 'Question text cannot be blank. Enter at least 3 characters.'
                : trimmedLen < 3
                  ? 'Question text must be at least 3 characters.'
                  : undefined;
            const dirty = isQuestionDirty(q);

            return (
              <div key={q.id} className="p-3 rounded-md border border-line bg-surface space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {q.code} · {q.pillar.replace(/_/g, ' ')}
                    </span>
                    <Badge tone={q.zone ? 'info' : 'neutral'}>
                      {q.zone ? `${q.zone} override` : 'Global default'}
                    </Badge>
                  </div>
                  {isCoordinator && (
                    <div className="flex items-center gap-2">
                      {dirty && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          icon={RotateCcw}
                          disabled={savingId === q.id}
                          onClick={() => handleResetQuestion(q)}
                        >
                          Reset
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        icon={Save}
                        loading={savingId === q.id}
                        disabled={savingId !== null && savingId !== q.id}
                        onClick={() => handleSaveQuestion(q)}
                      >
                        {selectedZone !== 'GLOBAL' && q.zone === null
                          ? `Override for ${selectedZone}`
                          : 'Save changes'}
                      </Button>
                    </div>
                  )}
                </div>

                {isCoordinator ? (
                  <Field label="Question text" error={textError}>
                    <Textarea
                      rows={2}
                      value={draftText}
                      onChange={(e) => setEditingText((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="min-h-0"
                    />
                  </Field>
                ) : (
                  <div className="text-sm text-ink">{q.text}</div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-ink-muted">Scoring options (1 to 5)</div>
                  <div className="space-y-1.5">
                    {sortedOptions.map((opt) => {
                      const optValue = editingOptions[q.id]?.[opt.score] ?? opt.label;
                      const isBlankOpt = optValue.trim().length === 0;
                      const tone = opt.score >= 4 ? 'ok' : opt.score === 3 ? 'warn' : 'danger';
                      const inputId = `q-${q.id}-opt-${opt.score}`;

                      return (
                        <div key={opt.score} className="space-y-1">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <label htmlFor={inputId} className="shrink-0">
                              <Badge tone={tone} className="w-20 justify-center">
                                Score {opt.score}
                              </Badge>
                            </label>
                            {isCoordinator ? (
                              <Input
                                id={inputId}
                                type="text"
                                value={optValue}
                                aria-invalid={isBlankOpt || undefined}
                                onChange={(e) =>
                                  setEditingOptions((prev) => ({
                                    ...prev,
                                    [q.id]: {
                                      ...(prev[q.id] || {}),
                                      [opt.score]: e.target.value,
                                    },
                                  }))
                                }
                                placeholder={`Enter label for score ${opt.score}...`}
                                className={isBlankOpt ? 'border-danger' : undefined}
                              />
                            ) : (
                              <span className="text-xs text-ink">{opt.label}</span>
                            )}
                          </div>
                          {isCoordinator && isBlankOpt && (
                            <p className="text-xs text-danger-ink sm:pl-22">
                              Option {opt.score} cannot be blank. Enter a scoring description.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <ShiftAssignmentsSection
        isCoordinator={isCoordinator}
        zones={zones}
        assignments={assignments}
        coverage={coverage}
        cockpitUsers={cockpitUsers}
        onReload={loadConfig}
        onNotify={onNotify}
      />
    </div>
  );
};
