import React, { useState } from 'react';
import { PpsrReport } from '../../types';
import { Search, FileEdit, Trash2, Clock, ArrowRight, PlusCircle } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '../../ui';
import { cx } from '../../lib/cx';

interface PpsrMyDraftsProps {
  drafts: PpsrReport[];
  onContinueEditing: (draft: PpsrReport) => void;
  onDeleteDraft: (id: string) => void;
  onStartNew: () => void;
}

export default function PpsrMyDrafts({
  drafts,
  onContinueEditing,
  onDeleteDraft,
  onStartNew,
}: PpsrMyDraftsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredDrafts = drafts.filter(d =>
    (d.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.ppsrNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.leadOwner || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.plant || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDraftCompleteness = (draft: PpsrReport) => {
    let score = 0;
    const total = 10;
    if (draft.title && draft.title.trim().length >= 3) score++;
    if (draft.problemStatement && draft.problemStatement.trim().length >= 5) score++;
    if (draft.leadOwner && draft.leadOwner.trim()) score++;
    if (draft.plant && draft.plant.trim()) score++;
    if (draft.factsAnalysis && draft.factsAnalysis.whatIs) score++;
    if (draft.ishikawa && Object.values(draft.ishikawa as Record<string, string[]>).some(arr => arr && arr.length > 0)) score++;
    if (draft.fiveWhysList && draft.fiveWhysList.length > 0 && draft.fiveWhysList[0].heading) score++;
    if (draft.containmentActionsList && draft.containmentActionsList.length > 0) score++;
    if (draft.correctiveActionsList && draft.correctiveActionsList.length > 0) score++;
    if (draft.effectivenessEvidence) score++;
    return Math.round((score / total) * 100);
  };

  const formatTimestamp = (ts?: string) => {
    if (!ts) return 'Unknown';
    try {
      return new Date(ts).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return ts;
    }
  };

  const stepLabels: Record<number, string> = {
    1: 'General parameters',
    2: 'Facts analysis (IS / IS NOT)',
    3: 'Root cause & Ishikawa',
    4: 'Actions & standardization',
    5: 'Effectiveness & evidence',
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge tone="warn">Draft repository</Badge>
              <Badge tone="neutral">
                {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'} saved
              </Badge>
            </div>
            <h2 className="text-lg font-semibold text-ink">
              My saved PPSR drafts
            </h2>
          </div>
          <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
            Start new PPSR
          </Button>
        </div>

        {drafts.length > 0 && (
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-muted pointer-events-none" />
            <Input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search drafts by title, PPSR#, plant, owner..."
              className="pl-9"
            />
          </div>
        )}

        {drafts.length > 0 && (
          <p className="text-xs text-ink-muted">
            Showing <strong className="font-semibold text-ink">{filteredDrafts.length}</strong> of {drafts.length} drafts
          </p>
        )}
      </Card>

      {filteredDrafts.length === 0 ? (
        <Card>
          <EmptyState
            title={searchTerm ? 'No drafts match your search' : 'No saved drafts found'}
            body={
              searchTerm
                ? 'Try clearing or adjusting your search query.'
                : 'You have no incomplete drafts. Start drafting a new PPSR 8D report below.'
            }
            action={
              !searchTerm ? (
                <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
                  Start new PPSR
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredDrafts.map((draft) => {
            const completeness = getDraftCompleteness(draft);
            const isDeleting = deletingId === draft.id;
            const step = draft.lastSavedStep || 1;
            return (
              <Card key={draft.id} className="hover:bg-sunken/30 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <Badge tone="warn">
                        <span className="font-code">{draft.ppsrNo || 'DRAFT'}</span>
                      </Badge>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTimestamp(draft.updatedAt || draft.createdAt)}</span>
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-ink truncate">
                      {draft.title || <span className="text-ink-muted font-normal">Untitled PPSR draft</span>}
                    </h3>

                    <p className="text-xs text-ink-muted line-clamp-2">
                      {draft.problemStatement || 'No problem statement entered yet.'}
                    </p>

                    <div className="flex items-center flex-wrap gap-1.5 text-xs">
                      {draft.plant && <Badge tone="neutral">{draft.plant}</Badge>}
                      {draft.leadOwner && <Badge tone="info">{draft.leadOwner}</Badge>}
                      <Badge tone="neutral">
                        Step {step}/5: {stepLabels[step] || 'Unknown'}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-sunken rounded-full h-1.5 overflow-hidden max-w-[200px]">
                        <div
                          className={cx(
                            'h-full rounded-full transition-all',
                            completeness >= 80 ? 'bg-ok' :
                            completeness >= 40 ? 'bg-warn' : 'bg-brand'
                          )}
                          style={{ width: `${completeness}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">{completeness}%</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      aria-label="Delete draft"
                      disabled={isDeleting}
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete draft "${draft.title || draft.ppsrNo}"?`)) {
                          setDeletingId(draft.id);
                          onDeleteDraft(draft.id);
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      icon={FileEdit}
                      onClick={() => onContinueEditing(draft)}
                    >
                      <span>Continue editing</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
