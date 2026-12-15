import React from 'react';
import { ChevronDown, ChevronUp, Eye, Maximize2, Trophy, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../lib/format';
import { Badge, Button, Card, EmptyState } from '../../../../ui';

function statusTone(status: string): 'ok' | 'danger' | 'warn' | 'neutral' {
  if (status === 'Approved' || status === 'Good Point') return 'ok';
  if (status === 'Rejected') return 'danger';
  return 'warn';
}

export function KaizenSpreadsheetMobileCards({
  filteredKaizens,
  expandedRowId,
  setExpandedRowId,
  getPQCDSMString,
  onSelectKaizen,
  onOpenPresentation,
  onOpenCommitteeReview,
  onOpenCftVote
}: {
  filteredKaizens: Kaizen[];
  expandedRowId: string | null;
  setExpandedRowId: (id: string | null) => void;
  getPQCDSMString: (benefits: Kaizen['benefits']) => string;
  onSelectKaizen: (k: Kaizen) => void;
  onOpenPresentation: (k: Kaizen) => void;
  onOpenCommitteeReview: (k: Kaizen) => void;
  onOpenCftVote: (k: Kaizen) => void;
}) {
  return (
    <div className="block md:hidden divide-y divide-line">
      {filteredKaizens.length === 0 ? (
        <EmptyState title="No matching records found" body="Adjust the filters to view matching Kaizen sheets." />
      ) : (
        filteredKaizens.map((k) => {
          const isExpanded = expandedRowId === k.id;
          return (
            <div key={k.id} className="p-4 space-y-3 bg-surface">
              <div className="flex items-center justify-between gap-2">
                <span className="font-code font-semibold text-xs text-ink">{k.srNo}</span>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={statusTone(k.status)}>{k.status}</Badge>
                  {k.classification !== 'Pending' && k.classification !== 'None' && (
                    <Badge tone="warn">{k.classification}</Badge>
                  )}
                </div>
              </div>

              <div onClick={() => onSelectKaizen(k)} className="cursor-pointer">
                <h4 className="text-sm font-semibold text-ink leading-snug">{k.title}</h4>
                <p className="text-xs text-ink-muted mt-1">Logged by: {k.ideaBy} · {k.minifactory}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Button size="sm" variant="secondary" icon={Eye} onClick={() => onSelectKaizen(k)}>
                  Blowup form
                </Button>
                <Button size="sm" variant="secondary" icon={Maximize2} onClick={() => onOpenPresentation(k)}>
                  Slides
                </Button>
                <Button size="sm" variant="primary" icon={UserCheck} onClick={() => onOpenCommitteeReview(k)}>
                  Review
                </Button>
                <Button size="sm" variant="secondary" icon={Trophy} onClick={() => onOpenCftVote(k)}>
                  Vote
                </Button>
              </div>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => setExpandedRowId(isExpanded ? null : k.id)}
                className="w-full"
              >
                <span>{isExpanded ? 'Hide details' : 'View details'}</span>
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </Button>

              {isExpanded && (
                <Card padding="md" className="bg-sunken text-xs space-y-2.5 divide-y divide-line">
                  <div className="pt-1 first:pt-0">
                    <span className="text-ink-muted block font-medium">Problem:</span>
                    <p className="text-ink whitespace-pre-wrap leading-normal mt-0.5">{k.problemBefore}</p>
                  </div>
                  <div className="pt-2">
                    <span className="text-ink-muted block font-medium">Countermeasure:</span>
                    <p className="text-ink whitespace-pre-wrap leading-normal mt-0.5">{k.counterMeasureAfter}</p>
                  </div>
                  <div className="pt-2 grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-ink-muted block">Station:</span>
                      <span className="text-ink font-medium">{k.machine || '-'}</span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Location:</span>
                      <span className="text-ink font-medium">{k.location || '-'}</span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Cost savings:</span>
                      <span className="text-ok-ink font-semibold font-code">{formatIndianRupees(k.costSave)}/yr</span>
                    </div>
                    <div>
                      <span className="text-ink-muted block">PQCDSM benefits:</span>
                      <span className="text-ink font-code">{getPQCDSMString(k.benefits)}</span>
                    </div>
                  </div>
                  {k.remark && (
                    <div className="pt-2">
                      <span className="text-warn-ink block font-semibold">Committee remark:</span>
                      <p className="text-ink italic">{k.remark}</p>
                    </div>
                  )}
                </Card>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
