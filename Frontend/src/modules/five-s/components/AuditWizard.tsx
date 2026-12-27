import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { Banner, Button, Card } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AuditTiming,
  AuditType,
  ChecklistQuestion,
  OccurrenceItem,
  ResolvedPeople,
  ShiftCode,
  UploadedPhoto,
  ZoneCode,
  ZoneItem,
} from '../types';
import { createClientRequestId, getCurrentIstShift } from '../utils/assets';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { AuditChecklistTable, type QuestionDraft } from './AuditChecklistTable';
import { AuditCriticalGate } from './AuditCriticalGate';
import { AuditHeaderCard } from './AuditHeaderCard';
import { LiveCameraCapture } from './LiveCameraCapture';
import { QuickSpotForm } from './QuickSpotForm';

interface AuditWizardProps {
  user: FiveSUserContext;
  zones: ZoneItem[];
  initialZoneCode: ZoneCode;
  initialSubLineCode?: string;
  linkedOccurrence: OccurrenceItem | null;
  myDueOccurrences: OccurrenceItem[];
  onSubmitted: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const AuditWizard: React.FC<AuditWizardProps> = ({
  user,
  zones,
  initialZoneCode,
  initialSubLineCode,
  linkedOccurrence,
  myDueOccurrences,
  onSubmitted,
  onNotify,
  onInspectPhoto,
}) => {
  const canSubmitPlanned = user.five_s_role === 'auditor';
  const allowedShifts = useMemo<ShiftCode[]>(() => {
    if (user.five_s_shifts.includes('ALL') || user.five_s_shifts.length === 0) {
      return ['A', 'B', 'C'];
    }
    const filtered = (['A', 'B', 'C'] as ShiftCode[]).filter((sh) => user.five_s_shifts.includes(sh));
    return filtered.length > 0 ? filtered : ['A', 'B', 'C'];
  }, [user.five_s_shifts]);
  const defaultShift = allowedShifts.includes(getCurrentIstShift()) ? getCurrentIstShift() : allowedShifts[0];
  const [entryMode, setEntryMode] = useState<'FULL_AUDIT' | 'QUICK_SPOT'>('FULL_AUDIT');
  const [auditType, setAuditType] = useState<AuditType>(
    linkedOccurrence && canSubmitPlanned ? 'PLANNED' : 'RANDOM'
  );
  const [selectedOccId, setSelectedOccId] = useState<number | ''>(linkedOccurrence?.id ?? '');
  const [zoneCode, setZoneCode] = useState<ZoneCode>(linkedOccurrence?.zone || initialZoneCode);
  const [subLineCode, setSubLineCode] = useState<string>(
    linkedOccurrence?.sub_line || initialSubLineCode || ''
  );
  const [shift, setShift] = useState<ShiftCode>(linkedOccurrence?.shift || defaultShift);
  const [timing, setTiming] = useState<AuditTiming>(linkedOccurrence ? 'Shift-Start' : 'Mid-Shift Spot');

  const [questions, setQuestions] = useState<ChecklistQuestion[]>([]);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [people, setPeople] = useState<ResolvedPeople | null>(null);
  const [peopleError, setPeopleError] = useState<string | null>(null);

  const [overviewPhoto, setOverviewPhoto] = useState<UploadedPhoto | null>(null);
  const [overviewPreview, setOverviewPreview] = useState<string | null>(null);
  const [gatePassed, setGatePassed] = useState<boolean | null>(null);
  const [criticalPhoto, setCriticalPhoto] = useState<UploadedPhoto | null>(null);
  const [criticalPreview, setCriticalPreview] = useState<string | null>(null);
  const [criticalNote, setCriticalNote] = useState('');
  const [drafts, setDrafts] = useState<Record<number, QuestionDraft>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const requestIdRef = useRef(createClientRequestId());

  const zone = useMemo(
    () => zones.find((z) => z.code === zoneCode) || zones[0] || null,
    [zones, zoneCode]
  );

  useEffect(() => {
    if (linkedOccurrence && canSubmitPlanned) {
      setEntryMode('FULL_AUDIT');
      setAuditType('PLANNED');
      setSelectedOccId(linkedOccurrence.id);
      setZoneCode(linkedOccurrence.zone);
      setSubLineCode(linkedOccurrence.sub_line);
      setShift(linkedOccurrence.shift);
      setTiming('Shift-Start');
    } else if (zone && (!subLineCode || !zone.sub_lines.some((sl) => sl.code === subLineCode))) {
      setSubLineCode(initialSubLineCode || zone.sub_lines[0]?.code || '');
    }
  }, [linkedOccurrence, canSubmitPlanned, zone, initialSubLineCode, subLineCode]);

  useEffect(() => {
    if (!zone) return;
    setQuestionsError(null);
    fiveSApi
      .getChecklist(zone.code)
      .then((list) => setQuestions(list))
      .catch((err) => setQuestionsError(err instanceof ApiError ? err.message : 'Unable to load checklist.'));
  }, [zone]);

  useEffect(() => {
    if (!zone || !subLineCode) return;
    setPeopleError(null);
    fiveSApi
      .resolvePeople(zone.code, shift, subLineCode)
      .then((res) => setPeople(res))
      .catch((err) => {
        setPeople(null);
        setPeopleError(err instanceof ApiError ? err.message : 'Unable to resolve zone assignments.');
      });
  }, [zone, subLineCode, shift]);

  const handleSelectOccurrence = (occIdStr: string) => {
    if (!occIdStr) {
      setSelectedOccId('');
      return;
    }
    const occId = Number(occIdStr);
    const found = myDueOccurrences.find((o) => o.id === occId);
    setSelectedOccId(occId);
    if (found) {
      setZoneCode(found.zone);
      setSubLineCode(found.sub_line);
      setShift(found.shift);
      setOverviewPhoto(null);
      setOverviewPreview(null);
    }
  };

  const handleZoneChange = (nextCode: ZoneCode) => {
    const nextZone = zones.find((z) => z.code === nextCode);
    setZoneCode(nextCode);
    setSubLineCode(nextZone?.sub_lines[0]?.code || '');
    setOverviewPhoto(null);
    setOverviewPreview(null);
    setGatePassed(null);
    setCriticalPhoto(null);
    setCriticalPreview(null);
    setCriticalNote('');
    setDrafts({});
    requestIdRef.current = createClientRequestId();
  };

  const updateDraft = (questionId: number, patch: Partial<QuestionDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: {
        score: null,
        uploadedPhoto: null,
        previewUrl: null,
        note: '',
        ...prev[questionId],
        ...patch,
      },
    }));
  };

  const preview = useMemo(() => {
    const missing: string[] = [];
    if (auditType === 'PLANNED') {
      if (!canSubmitPlanned) missing.push('Planned audits require the auditor role');
      if (!selectedOccId) missing.push('Select an open assigned schedule occurrence');
    }
    if (peopleError) missing.push(peopleError);
    if (!overviewPhoto) missing.push('Capture and upload mandatory overview photo');
    if (gatePassed === null) {
      missing.push('Answer the critical zero-tolerance gate');
    } else if (!gatePassed) {
      if (!criticalPhoto) missing.push('Upload critical failure photo');
      if (criticalNote.trim().length < 5) missing.push('Enter critical gate failure description');
    }

    let total = 0;
    let answered = 0;
    for (const q of questions) {
      const d = drafts[q.id];
      if (!d || d.score === null) {
        missing.push(`Score ${q.code}`);
      } else {
        total += d.score;
        answered += 1;
        if (d.score <= 3) {
          if (!d.uploadedPhoto) missing.push(`Upload before photo for ${q.code}`);
          if (d.note.trim().length < 5) missing.push(`Enter description for ${q.code}`);
        }
      }
    }
    const maxScore = questions.length * 5;
    const pct = maxScore > 0 && answered === questions.length ? Math.round((total / maxScore) * 100) : null;
    return { missing, isReady: missing.length === 0 && questions.length > 0, total, maxScore, answered, pct };
  }, [auditType, canSubmitPlanned, selectedOccId, peopleError, overviewPhoto, gatePassed, criticalPhoto, criticalNote, questions, drafts]);

  const handleSubmitAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zone || !preview.isReady || !overviewPhoto || gatePassed === null) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const items = questions.map((q) => {
        const d = drafts[q.id];
        return {
          question_id: q.id,
          score: d.score,
          note: d.note.trim(),
          ...(d.score !== null && d.score <= 3 && d.uploadedPhoto ? { before_photo_id: d.uploadedPhoto.id } : {}),
        };
      });

      const saved = await fiveSApi.submitAudit({
        zone: zone.code,
        sub_line: subLineCode,
        audit_type: auditType,
        shift,
        timing,
        ...(auditType === 'PLANNED' ? { schedule_occurrence_id: selectedOccId } : {}),
        overview_photo_id: overviewPhoto.id,
        critical_gate_passed: gatePassed,
        ...(gatePassed === false && criticalPhoto
          ? { critical_gate_photo_id: criticalPhoto.id, critical_gate_note: criticalNote.trim() }
          : {}),
        items,
        client_request_id: requestIdRef.current,
      });

      requestIdRef.current = createClientRequestId();
      onNotify(
        `Audit ${saved.code} submitted (${saved.effective_score_pct}% · ${saved.tickets.length} ticket(s)).`,
        saved.critical_gate_passed ? 'ok' : 'danger'
      );
      await onSubmitted();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit audit.';
      setSubmitError(msg);
      onNotify(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (!zone) {
    return (
      <Card className="p-6 text-center text-xs text-ink-muted">
        No active zones available in your scope.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <AuditHeaderCard
        user={user}
        zones={zones}
        zone={zone}
        entryMode={entryMode}
        auditType={auditType}
        canSubmitPlanned={canSubmitPlanned}
        selectedOccId={selectedOccId}
        myDueOccurrences={myDueOccurrences}
        zoneCode={zoneCode}
        subLineCode={subLineCode}
        shift={shift}
        allowedShifts={allowedShifts}
        timing={timing}
        people={people}
        peopleError={peopleError}
        onChangeEntryMode={setEntryMode}
        onChangeAuditType={setAuditType}
        onSelectOccurrence={handleSelectOccurrence}
        onChangeZone={handleZoneChange}
        onChangeSubLine={setSubLineCode}
        onChangeShift={setShift}
        onChangeTiming={setTiming}
      />

      {entryMode === 'QUICK_SPOT' ? (
        <QuickSpotForm
          zone={zone}
          subLineCode={subLineCode}
          shift={shift}
          auditorName={user.display_name}
          peopleError={peopleError}
          onCreated={onSubmitted}
          onNotify={onNotify}
          onInspectPhoto={onInspectPhoto}
        />
      ) : (
        <form onSubmit={handleSubmitAudit} className="space-y-4">
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-line bg-sunken/50">
              <h3 className="text-sm font-semibold text-ink">Step 1: Overview photo ({subLineCode})</h3>
            </div>
            <div className="p-3">
              <LiveCameraCapture
                zone={zone}
                shift={shift}
                auditorName={user.display_name}
                label={`${subLineCode}: ${zone.mandatory_overview_label}`}
                kind="overview"
                uploadedPhoto={overviewPhoto}
                previewUrl={overviewPreview}
                onUploaded={(photo, url) => {
                  setOverviewPhoto(photo);
                  setOverviewPreview(url);
                }}
                onInspectPhoto={onInspectPhoto}
              />
            </div>
          </Card>

          <AuditCriticalGate
            zone={zone}
            subLineCode={subLineCode}
            shift={shift}
            auditorName={user.display_name}
            gatePassed={gatePassed}
            criticalPhoto={criticalPhoto}
            criticalPreview={criticalPreview}
            criticalNote={criticalNote}
            onChangeGatePassed={setGatePassed}
            onUploadedPhoto={(photo, url) => {
              setCriticalPhoto(photo);
              setCriticalPreview(url);
            }}
            onChangeNote={setCriticalNote}
            onInspectPhoto={onInspectPhoto}
          />

          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Step 3: 5S checklist (11 compulsory questions)</h3>
              <span className="text-xs font-semibold tabular-nums text-brand-ink">
                {preview.answered}/{questions.length} answered
                {preview.pct !== null ? ` · Preview: ${preview.total}/${preview.maxScore} (${preview.pct}%, server finalized)` : ''}
              </span>
            </div>
            {questionsError ? (
              <div className="p-4">
                <Banner tone="danger">{questionsError}</Banner>
              </div>
            ) : (
              <AuditChecklistTable
                zone={zone}
                subLineCode={subLineCode}
                shift={shift}
                auditorName={user.display_name}
                questions={questions}
                drafts={drafts}
                onUpdateDraft={updateDraft}
                onInspectPhoto={onInspectPhoto}
              />
            )}
          </Card>

          {submitError && <Banner tone="danger">{submitError}</Banner>}

          <Card className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1">
              {preview.isReady ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-ok-ink">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                  <span>
                    Ready to submit · Preview score: {preview.total}/{preview.maxScore} ({preview.pct}%)
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-warn-ink">
                    <Lock className="w-4 h-4" strokeWidth={1.75} /> {preview.missing.length} requirement(s) remaining
                  </div>
                  <div className="text-xs text-ink-muted">
                    {preview.missing.slice(0, 3).join(' · ')}
                  </div>
                </div>
              )}
            </div>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={!preview.isReady || submitting}
            >
              {submitting ? 'Submitting...' : `Submit ${auditType.toLowerCase()} audit`}
            </Button>
          </Card>
        </form>
      )}
    </div>
  );
};
