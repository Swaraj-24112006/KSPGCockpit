import React, { useEffect, useState } from 'react';
import { Eye, Save, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, Textarea } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AssignmentCoverageSummary,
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
      const map: Record<number, string> = {};
      for (const q of qRes) map[q.id] = q.text;
      setEditingText(map);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to load configuration.', 'danger');
    }
  };

  useEffect(() => {
    void loadConfig();
  }, [selectedZone]);

  const handleSaveQuestion = async (q: ChecklistQuestion) => {
    const nextText = (editingText[q.id] ?? q.text).trim();
    if (nextText.length < 3) {
      onNotify('Question text must be at least 3 characters.', 'danger');
      return;
    }
    try {
      if (selectedZone !== 'GLOBAL' && q.zone === null) {
        if (nextText === q.text.trim()) {
          onNotify(`Edit ${q.code} wording to create a ${selectedZone}-specific override.`, 'danger');
          return;
        }
        await fiveSApi.createQuestion({
          code: q.code,
          pillar: q.pillar,
          text: nextText,
          order: q.order,
          active: q.active,
          zone: selectedZone,
          options: q.options.map((o) => ({ score: o.score, label: o.label })),
        });
        onNotify(`Created ${selectedZone} override for ${q.code}.`, 'ok');
      } else {
        await fiveSApi.updateQuestion(q.id, { text: nextText });
        onNotify(`Saved ${q.code}${q.zone ? ` (${q.zone})` : ' (Global)'}.`, 'ok');
      }
      await loadConfig();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to save question.', 'danger');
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
        <div className="p-3 space-y-2.5">
          {questions.map((q) => (
            <div key={q.id} className="p-3 rounded-md border border-line bg-surface space-y-2">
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
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    icon={Save}
                    onClick={() => handleSaveQuestion(q)}
                  >
                    {selectedZone !== 'GLOBAL' && q.zone === null ? `Override for ${selectedZone}` : 'Save'}
                  </Button>
                )}
              </div>
              {isCoordinator ? (
                <Textarea
                  rows={2}
                  value={editingText[q.id] ?? q.text}
                  onChange={(e) => setEditingText((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  className="min-h-0"
                />
              ) : (
                <div className="text-xs text-ink">{q.text}</div>
              )}
            </div>
          ))}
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
