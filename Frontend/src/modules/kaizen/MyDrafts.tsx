import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  FileEdit,
  MapPin,
  PlusCircle,
  Search,
  Trash2
} from 'lucide-react';
import { Kaizen } from '../../types';
import { Badge, Button, Card, EmptyState, Input } from '../../ui';
import { cx } from '../../lib/cx';

interface MyDraftsProps {
  drafts: Kaizen[];
  onContinueEditing: (draft: Kaizen) => void;
  onDeleteDraft: (id: string) => void;
  onStartNew: () => void;
}

export default function MyDrafts({
  drafts,
  onContinueEditing,
  onDeleteDraft,
  onStartNew
}: MyDraftsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredDrafts = drafts.filter((d) =>
    (d.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.srNo || d.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.area || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.minifactory || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDraftCompleteness = (draft: Kaizen) => {
    let score = 0;
    const total = 7;
    if (draft.title && draft.title.trim().length >= 5) score++;
    if (draft.problemBefore && draft.problemBefore.trim().length >= 10) score++;
    if (draft.counterMeasureAfter && draft.counterMeasureAfter.trim().length >= 10) score++;
    if (draft.area && draft.area.trim()) score++;
    if (draft.ideaBy && draft.ideaBy.trim()) score++;
    if (draft.benefits && Object.values(draft.benefits).some(Boolean)) score++;
    if (draft.photoBeforeUrl || draft.photoAfterUrl || draft.photoBefore || draft.photoAfter) score++;
    const percent = Math.round((score / total) * 100);
    return { score, total, percent };
  };

  const formatTimestamp = (timestamp?: string) => {
    if (!timestamp) return 'Recently saved';
    try {
      const d = new Date(timestamp);
      if (isNaN(d.getTime())) return timestamp;
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return timestamp;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="info">Initiator draft repository</Badge>
            <span className="text-xs font-code text-ink-muted">
              {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'} saved
            </span>
          </div>
          <h2 className="text-lg font-semibold text-ink">
            My saved Kaizen drafts
          </h2>
        </div>

        <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
          Create new Kaizen
        </Button>
      </Card>

      <Card padding="md" className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search drafts by title, SR#, area..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-xs text-ink-muted self-end sm:self-auto">
          Showing <span className="font-semibold text-ink">{filteredDrafts.length}</span> of {drafts.length} drafts
        </div>
      </Card>

      {filteredDrafts.length === 0 ? (
        <EmptyState
          title={searchTerm ? 'No drafts match your search' : 'No saved drafts found'}
          body={
            searchTerm
              ? 'Try searching with a different keyword or clear the search input.'
              : 'You have no incomplete drafts in progress. Start a new Kaizen sheet below.'
          }
          action={!searchTerm ? (
            <Button variant="primary" icon={PlusCircle} onClick={onStartNew}>
              Create new Kaizen
            </Button>
          ) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDrafts.map((draft) => {
            const completeness = getDraftCompleteness(draft);
            const isDeleting = deletingId === draft.id;

            return (
              <Card
                key={draft.id}
                padding="md"
                stripe={completeness.percent >= 80 ? 'ok' : completeness.percent >= 50 ? 'warn' : undefined}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="warn">
                      <span className="font-code">{draft.srNo || draft.id || 'DRAFT'}</span>
                    </Badge>
                    <span className="text-xs text-ink-muted font-code flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formatTimestamp((draft as any).updatedAt || (draft as any).updated_at)}</span>
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
                      {draft.title || <span className="text-ink-subtle italic">Untitled Kaizen draft</span>}
                    </h3>
                    <p className="text-xs text-ink-muted mt-1.5 line-clamp-2 leading-relaxed">
                      {draft.problemBefore || <span className="text-ink-subtle italic">No problem statement entered yet...</span>}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs text-ink-muted">
                    {draft.area && (
                      <Badge tone="neutral">
                        <MapPin className="w-3 h-3" />
                        <span className="truncate max-w-[120px]">{draft.area}</span>
                      </Badge>
                    )}
                    {draft.minifactory && (
                      <Badge tone="neutral">
                        <Building2 className="w-3 h-3" />
                        <span>{draft.minifactory}</span>
                      </Badge>
                    )}
                  </div>

                  <div className="pt-3 border-t border-line">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-ink-muted">Readiness</span>
                      <span className={cx(
                        'font-semibold tabular-nums',
                        completeness.percent >= 80 ? 'text-ok-ink' :
                        completeness.percent >= 50 ? 'text-warn-ink' : 'text-ink-muted'
                      )}>
                        {completeness.percent}% ({completeness.score}/{completeness.total})
                      </span>
                    </div>
                    <div className="w-full bg-sunken h-1.5 rounded-sm overflow-hidden">
                      <div
                        className={cx(
                          'h-full transition-all duration-300',
                          completeness.percent >= 80 ? 'bg-ok' :
                          completeness.percent >= 50 ? 'bg-warn' : 'bg-ink-subtle'
                        )}
                        style={{ width: `${completeness.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    disabled={isDeleting}
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete draft "${draft.title || draft.srNo}"?`)) {
                        setDeletingId(draft.id);
                        onDeleteDraft(draft.id);
                      }
                    }}
                    title="Delete draft"
                  />

                  <Button
                    size="sm"
                    variant="primary"
                    icon={FileEdit}
                    onClick={() => onContinueEditing(draft)}
                    className="flex-1"
                  >
                    <span>Continue editing</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
