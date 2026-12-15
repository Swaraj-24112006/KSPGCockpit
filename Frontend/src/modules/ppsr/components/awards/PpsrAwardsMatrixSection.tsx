import React from 'react';
import { PpsrReport } from '../../../../types';
import { Search, Target, Star, Medal, Printer } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import {
  PPSR_CATEGORY_CONFIGS,
  PpsrCftMember,
  PpsrCertificateModalData,
  getPpsrAwardCategory
} from './ppsrAwardsTypes';

interface PpsrAwardsMatrixSectionProps {
  cftMembers: PpsrCftMember[];
  presentMemberIds: string[];
  filteredPpsrs: PpsrReport[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  ratings: Record<string, Record<string, number>>;
  handleRatePpsr: (memberId: string, ppsrId: string, ratingValue: number) => void;
  getCumulativeScore: (ppsrId: string) => { totalScore: number; votesCount: number };
  setInspectPpsr: (p: PpsrReport) => void;
  setShowCertificateModal: (data: PpsrCertificateModalData) => void;
  selectedMonth: string;
  selectedYear: string;
}

export function PpsrAwardsMatrixSection({
  cftMembers,
  presentMemberIds,
  filteredPpsrs,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  ratings,
  handleRatePpsr,
  getCumulativeScore,
  setInspectPpsr,
  setShowCertificateModal,
  selectedMonth,
  selectedYear,
}: PpsrAwardsMatrixSectionProps) {
  return (
    <>
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">
            PPSR CFT member scoring matrix ({filteredPpsrs.length} projects)
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-60">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                placeholder="Filter PPSR ID or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-44">
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                <option value="Closed">Closed</option>
                <option value="Pending Verification">Pending verification</option>
                <option value="Open">Open</option>
              </Select>
            </div>
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th className="min-w-[220px]">PPSR project &amp; initiator</Th>
              <Th>Minifactory / line</Th>
              <Th>Red X root cause</Th>
              <Th className="text-center">Status</Th>
              {cftMembers.filter(m => presentMemberIds.includes(m.id)).map(m => (
                <Th key={m.id} className="text-center min-w-[100px]">
                  <span className="block truncate text-ink" title={m.name}>{m.name.split(' ')[0]}</span>
                  <span className="block text-xs text-ink-muted font-normal truncate">({m.role.split(' ')[0]})</span>
                </Th>
              ))}
              <Th className="text-center">Total score</Th>
            </tr>
          </thead>
          <tbody>
            {filteredPpsrs.length === 0 ? (
              <TableEmpty colSpan={5 + presentMemberIds.length}>
                No PPSR projects match the active filter criteria.
              </TableEmpty>
            ) : (
              filteredPpsrs.map((p) => {
                const { totalScore, votesCount } = getCumulativeScore(p.id);
                const bigX = p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.find(c => c.isDefective)?.partName || 'Under investigation';
                const hasRootCause = bigX !== 'Under investigation';

                return (
                  <Tr key={p.id}>
                    <Td className="cursor-pointer" onClick={() => setInspectPpsr(p)}>
                      <div className="flex items-center gap-1.5">
                        <Badge tone="neutral">
                          <span className="font-code">{p.ppsrNo || p.id}</span>
                        </Badge>
                        <span className="hover:text-brand-ink hover:underline font-medium text-ink line-clamp-1">{p.title}</span>
                      </div>
                      <span className="text-xs text-ink-muted block mt-0.5">
                        Lead: <strong className="font-medium text-ink">{p.leadOwner || 'CFT member'}</strong>
                      </span>
                    </Td>

                    <Td className="text-xs">
                      <span className="font-medium text-ink block truncate">{p.lineStation || 'MF1'}</span>
                      <span className="text-ink-muted block truncate">{p.productComponent || 'Assembly'}</span>
                    </Td>

                    <Td>
                      <Badge tone={hasRootCause ? 'danger' : 'neutral'}>
                        <Target className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[160px]">{bigX}</span>
                      </Badge>
                    </Td>

                    <Td className="text-center">
                      <Badge dot tone={p.status === 'Closed' ? 'ok' : 'warn'}>{p.status}</Badge>
                    </Td>

                    {cftMembers.filter(m => presentMemberIds.includes(m.id)).map(m => {
                      const currentVal = ratings[m.id]?.[p.id] || 0;
                      return (
                        <Td key={m.id} className="text-center">
                          <div className="flex items-center justify-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((val) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() => handleRatePpsr(m.id, p.id, val)}
                                className="p-0.5 transition-colors cursor-pointer"
                                title={`Rate ${val}/5`}
                              >
                                <Star
                                  className={cx(
                                    'w-3.5 h-3.5',
                                    val <= currentVal ? 'text-warn fill-warn' : 'text-line'
                                  )}
                                />
                              </button>
                            ))}
                          </div>
                          <span className="text-xs text-ink-muted mt-0.5 block tabular-nums">
                            {currentVal > 0 ? `${currentVal}/5` : '—'}
                          </span>
                        </Td>
                      );
                    })}

                    <Td className="text-center bg-sunken/40 tabular-nums">
                      <span className="text-base font-semibold text-ink block">{totalScore}</span>
                      <span className="text-xs text-ink-muted block">({votesCount} votes)</span>
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center">
            <Medal className="w-4 h-4" />
          </div>
          <h3 className="text-base font-semibold text-ink">
            Monthly PPSR category winners &amp; certificates
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PPSR_CATEGORY_CONFIGS.map((config) => {
            let categoryPpsrs = [...filteredPpsrs];
            if (config.key === 'MF1') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF1');
            if (config.key === 'MF2') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF2');
            if (config.key === 'MF3') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF3');
            if (config.key === 'Machining') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'Machining');
            if (config.key === 'RedX') {
              categoryPpsrs = categoryPpsrs.filter(p => !!(p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.some(c => c.isDefective)));
            }

            const sorted = [...categoryPpsrs].sort((a, b) => {
              const scoreA = getCumulativeScore(a.id).totalScore;
              const scoreB = getCumulativeScore(b.id).totalScore;
              return scoreB - scoreA;
            });

            const winner = sorted[0];
            const winnerScore = winner ? getCumulativeScore(winner.id).totalScore : 0;
            const bigX = winner?.psqTreeData?.bigXTarget || winner?.psqTreeData?.swapData?.stage2?.childParts?.find(c => c.isDefective)?.partName || 'Verified root cause';

            return (
              <Card key={config.key} className="flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <Badge tone="info">{config.title}</Badge>
                  <p className="text-xs text-ink-muted mt-1">{config.subtitle}</p>
                </div>

                {winner ? (
                  <Card className="bg-sunken/40 space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="ok">1st rank winner</Badge>
                      <span className="text-xs font-semibold text-ink tabular-nums">
                        Score: {winnerScore} pts
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-ink line-clamp-1">
                      <span className="font-code text-brand-ink mr-1">[{winner.ppsrNo || winner.id}]</span>
                      {winner.title}
                    </h4>

                    <div className="text-xs text-ink-muted space-y-0.5">
                      <div>Lead: <strong className="font-medium text-ink">{winner.leadOwner || 'CFT leader'}</strong></div>
                      <div>Location: <strong className="font-medium text-ink">{winner.lineStation || 'MF1'}</strong></div>
                      <div className="text-danger-ink font-medium truncate">Red X: {bigX}</div>
                    </div>

                    <Button
                      size="sm"
                      variant="primary"
                      icon={Printer}
                      className="w-full"
                      onClick={() => setShowCertificateModal({
                        categoryTitle: config.title,
                        rankLabel: '1st Rank Excellence Award',
                        ppsrTitle: winner.title,
                        winnerName: winner.leadOwner || 'Project Leader & CFT Team',
                        departmentLocation: `${winner.lineStation || 'Plant Floor'} · ${winner.productComponent || 'Assembly'}`,
                        costSaveText: '100% FTQ Restoration',
                        ticketId: winner.ppsrNo || winner.id,
                        rootCause: bigX,
                        totalScore: winnerScore,
                        month: selectedMonth,
                        year: selectedYear
                      })}
                    >
                      Print PPSR certificate
                    </Button>
                  </Card>
                ) : (
                  <div className="bg-sunken/30 border border-dashed border-line rounded-lg p-4">
                    <EmptyState
                      title="No winner yet"
                      body="Evaluate matching PPSR projects above to generate a certificate."
                    />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
