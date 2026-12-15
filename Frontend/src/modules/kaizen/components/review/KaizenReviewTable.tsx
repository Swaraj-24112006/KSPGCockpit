import React from 'react';
import { CheckCircle2, Compass, FileText, Settings, ShieldCheck, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../lib/format';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

function rowStripe(k: Kaizen): 'ok' | 'danger' | 'warn' | undefined {
  if (k.status === 'Rejected') return 'danger';
  if (k.status === 'Pending') return 'warn';
  if (k.status === 'Approved' || k.status === 'Good Point' || k.status === 'Closed') return 'ok';
  return undefined;
}

export function KaizenReviewTable({
  filteredKaizens,
  onOpenReviewModal,
  onOpenImpactModal,
  onOpenA3Sheet,
  onOpenPresentation,
}: {
  filteredKaizens: Kaizen[];
  onOpenReviewModal: (k: Kaizen) => void;
  onOpenImpactModal: (k: Kaizen) => void;
  onOpenA3Sheet: (id: string) => void;
  onOpenPresentation: (k: Kaizen) => void;
}) {
  return (
    <Card padding="none" className="overflow-hidden">
      <Table stickyFirstColumn className="min-w-[1700px]">
        <thead>
          <tr>
            <Th className="w-[250px] text-center sticky left-0 z-10 bg-sunken">Committee review actions</Th>
            <Th className="w-[115px]">SR no &amp; month</Th>
            <Th className="w-[240px]">Kaizen title &amp; initiator</Th>
            <Th className="w-[180px]">Location &amp; station</Th>
            <Th className="w-[250px]">Problem / before status</Th>
            <Th className="w-[250px]">Countermeasure / after</Th>
            <Th className="w-[130px] text-center">PQCDSM benefits</Th>
            <Th numeric className="w-[125px]">Audited savings</Th>
            <Th className="w-[120px] text-center">Classification</Th>
            <Th className="w-[105px] text-center">Status</Th>
            <Th className="w-[160px] text-center">5M &amp; process impact</Th>
            <Th className="w-[150px]">Committee remark</Th>
          </tr>
        </thead>
        <tbody>
          {filteredKaizens.length === 0 ? (
            <TableEmpty colSpan={12}>
              No matching Kaizen entries found for the current filters.
            </TableEmpty>
          ) : (
            filteredKaizens.map((k) => (
              <Tr key={k.id} status={rowStripe(k)}>
                <Td className="sticky left-0 z-10 bg-surface">
                  <div className="flex items-center justify-center gap-1">
                    {k.status !== 'Pending' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled
                        icon={CheckCircle2}
                        title="Committee review is completed and decision is locked"
                      >
                        Reviewed
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        icon={UserCheck}
                        onClick={() => onOpenReviewModal(k)}
                        title="Audit PQCDSM, cost savings & decision"
                      >
                        Review
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Settings}
                      onClick={() => onOpenImpactModal(k)}
                      title="Evaluate 5M, safety, PFD & PFMEA impacts"
                    >
                      5M impact
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      icon={FileText}
                      onClick={() => onOpenA3Sheet(k.id)}
                      title="Open A3 sheet replica view"
                    />

                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Compass}
                      onClick={() => onOpenPresentation(k)}
                      title="Launch fullscreen slides"
                    />
                  </div>
                </Td>

                <Td>
                  <span className="font-code font-semibold text-ink block">{k.srNo}</span>
                  <span className="text-xs text-ink-muted block">{k.month || k.suggestionDate}</span>
                </Td>

                <Td>
                  <span className="font-semibold text-ink block line-clamp-2 leading-snug">{k.title}</span>
                  <span className="text-xs text-ink-muted block mt-0.5">Logged by: {k.ideaBy}</span>
                </Td>

                <Td className="text-xs">
                  <span className="font-semibold text-ink block">{k.minifactory}</span>
                  <span className="text-ink-muted block">{k.location}</span>
                  <span className="text-ink-subtle block font-code">{k.machine}</span>
                </Td>

                <Td>
                  <p className="line-clamp-2 text-ink-muted text-xs leading-snug">{k.problemBefore}</p>
                </Td>

                <Td>
                  <p className="line-clamp-2 text-ink-muted text-xs leading-snug">{k.counterMeasureAfter}</p>
                </Td>

                <Td className="text-center">
                  <div className="grid grid-cols-6 gap-0.5 max-w-[120px] mx-auto">
                    {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((key) => {
                      const active = k.benefits?.[key];
                      return (
                        <div
                          key={key}
                          className={`text-xs font-semibold font-code rounded py-0.5 ${
                            active ? 'bg-brand-tint text-brand-ink border border-brand' : 'bg-sunken text-ink-subtle border border-line'
                          }`}
                        >
                          {key.toUpperCase()}
                        </div>
                      );
                    })}
                  </div>
                </Td>

                <Td numeric className="font-code font-semibold text-ok-ink">
                  {formatIndianRupees(k.costSave)}
                </Td>

                <Td className="text-center">
                  <Badge tone={k.classification === 'Kaizen' ? 'ok' : k.classification === 'Good Point' ? 'warn' : 'neutral'}>
                    {k.classification || 'Pending'}
                  </Badge>
                </Td>

                <Td className="text-center">
                  <Badge tone={k.status === 'Approved' ? 'ok' : k.status === 'Rejected' ? 'danger' : 'warn'}>
                    {k.status}
                  </Badge>
                </Td>

                <Td className="text-center">
                  <Button
                    size="sm"
                    variant={k.impactAssessment?.overallClosureStatus === 'Fully Closed' ? 'secondary' : 'ghost'}
                    icon={ShieldCheck}
                    onClick={() => onOpenImpactModal(k)}
                  >
                    {k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                      ? 'Closed'
                      : k.impactAssessment?.overallClosureStatus || '5M impact'}
                  </Button>
                </Td>

                <Td className="text-ink-muted italic max-w-[150px] truncate">
                  {k.remark || '-'}
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </Card>
  );
}
