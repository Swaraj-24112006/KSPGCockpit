import { Award } from 'lucide-react';
import { formatIndianRupees } from '../../lib/format';
import { Badge, Button, EmptyState, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import type { CategoryConfig, CertificateData, SessionWinnerCategory } from './types';

interface CftWinnersTableProps {
  categories: CategoryConfig[];
  sessionWinners: SessionWinnerCategory[];
  selectedMonth: string;
  selectedYear: string;
  onOpenCertificate: (cert: CertificateData) => void;
}

export default function CftWinnersTable({
  categories,
  sessionWinners,
  selectedMonth,
  selectedYear,
  onOpenCertificate,
}: CftWinnersTableProps) {
  const rows = categories.flatMap((config) => {
    const serverCategory = sessionWinners.find((c) => c.category === config.key.toUpperCase());
    const winners = serverCategory?.winners || [];
    if (winners.length === 0) {
      return [{ config, winner: null as any, rankLabel: 'No entry', rankNum: 0 }];
    }
    return winners.map((w, idx) => {
      const rankLabel =
        config.winnerCount > 1
          ? idx === 0
            ? 'Winner #1 (Gold)'
            : 'Winner #2 (Silver)'
          : 'Winner (#1)';
      return { config, winner: w, rankLabel, rankNum: idx + 1 };
    });
  });

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-ink">
          Monthly award winners ({selectedMonth} {selectedYear})
        </h2>
        <p className="text-xs text-ink-muted">
          Calculated from present CFT committee cumulative ratings across each category.
        </p>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Category</Th>
            <Th>Rank</Th>
            <Th>Kaizen ID</Th>
            <Th>Winning Kaizen</Th>
            <Th>Winner initiator</Th>
            <Th numeric>Audited savings</Th>
            <Th numeric>Score</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <TableEmpty colSpan={8}>
              <EmptyState
                title="No award categories configured"
                body="Award categories will appear once configured in the CFT backend."
              />
            </TableEmpty>
          ) : (
            rows.map(({ config, winner, rankLabel, rankNum }, i) => {
              if (!winner) {
                return (
                  <Tr key={`${config.key}-empty`}>
                    <Td>
                      <div className="font-medium text-ink">{config.title}</div>
                      <div className="text-xs text-ink-muted">{config.subtitle}</div>
                    </Td>
                    <Td><Badge tone="neutral">No winner</Badge></Td>
                    <Td className="text-ink-muted">—</Td>
                    <Td className="text-ink-muted">No eligible Kaizens for {selectedMonth}</Td>
                    <Td className="text-ink-muted">—</Td>
                    <Td numeric className="text-ink-muted">—</Td>
                    <Td numeric className="text-ink-muted">—</Td>
                    <Td className="text-ink-muted">—</Td>
                  </Tr>
                );
              }

              const k = winner.kaizen;
              const srNo = k.srNo || k.sr_no || '—';
              const ideaBy = k.ideaBy || k.idea_by || k.created_by_name || 'Staff';
              const costSave = Number(k.costSave || k.cost_save || 0);
              const mf = k.minifactory || k.mini_factory || '';

              return (
                <Tr key={`${config.key}-${k.id || i}`}>
                  <Td>
                    <div className="font-medium text-ink">{config.title}</div>
                    <div className="text-xs text-ink-muted">{config.subtitle}</div>
                  </Td>
                  <Td className="whitespace-nowrap">
                    <Badge tone={rankNum === 1 ? 'ok' : 'info'} dot>{rankLabel}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap font-code text-xs text-ink">{srNo}</Td>
                  <Td className="font-medium text-ink max-w-xs">{k.title}</Td>
                  <Td className="whitespace-nowrap text-ink">{ideaBy}</Td>
                  <Td numeric className="whitespace-nowrap font-medium">
                    {costSave ? formatIndianRupees(costSave) : '—'}
                  </Td>
                  <Td numeric className="whitespace-nowrap font-semibold text-ink">{winner.score} pts</Td>
                  <Td className="whitespace-nowrap">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Award}
                      onClick={() =>
                        onOpenCertificate({
                          categoryTitle: config.title,
                          rankLabel,
                          kaizenTitle: k.title,
                          winnerName: ideaBy,
                          minifactory: `${mf} (${k.location || ''})`,
                          costSaveText: costSave ? `${formatIndianRupees(costSave)} / year` : 'Verified process improvement',
                          srNo,
                          totalScore: winner.score,
                          month: selectedMonth,
                          year: selectedYear,
                        })
                      }
                    >
                      Print certificate
                    </Button>
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>
    </div>
  );
}
