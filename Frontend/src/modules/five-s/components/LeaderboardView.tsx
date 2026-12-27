import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { Banner, Button, Card, Select, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { LeaderboardData, ShiftCode, ZoneCode, ZoneItem } from '../types';
import { getTodayIstDateStr } from '../utils/assets';

interface LeaderboardViewProps {
  zones: ZoneItem[];
  onStartAuditForZone: (zone: ZoneCode) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ zones, onStartAuditForZone }) => {
  const [monthOffset, setMonthOffset] = useState(0);
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [shiftFilter, setShiftFilter] = useState<ShiftCode | 'ALL'>('ALL');
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthKey = React.useMemo(() => {
    const [y, m] = getTodayIstDateStr().split('-').map(Number);
    const dt = new Date(y, m - 1 + monthOffset, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }, [monthOffset]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fiveSApi
      .getLeaderboard(monthKey, zoneFilter, shiftFilter)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to load leaderboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [monthKey, zoneFilter, shiftFilter]);

  return (
    <div className="space-y-4">
      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">
            Monthly 5S &amp; turnaround leaderboard (70% audit + 30% TAT)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-control bg-surface h-8">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={ChevronLeft}
                onClick={() => setMonthOffset((m) => m - 1)}
                aria-label="Previous month"
              />
              <span className="px-2 text-xs font-semibold tabular-nums text-ink">{monthKey}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={ChevronRight}
                onClick={() => setMonthOffset((m) => m + 1)}
                aria-label="Next month"
              />
            </div>
            <Select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="w-auto min-w-[120px]"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.code}
                </option>
              ))}
            </Select>
            <Select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as ShiftCode | 'ALL')}
              className="w-auto min-w-[120px]"
            >
              <option value="ALL">All shifts</option>
              <option value="A">Shift A</option>
              <option value="B">Shift B</option>
              <option value="C">Shift C</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-ink-muted">Loading leaderboard...</div>
        ) : error ? (
          <div className="p-4">
            <Banner tone="danger">{error}</Banner>
          </div>
        ) : data ? (
          <Table className="border-0 rounded-none">
            <thead>
              <tr>
                <Th className="w-16 text-center">Rank</Th>
                <Th>Zone</Th>
                <Th className="text-center">Audits (Plan/Rnd)</Th>
                <Th numeric>Avg audit %</Th>
                <Th className="text-center">Tickets closed / total</Th>
                <Th numeric>Turnaround score</Th>
                <Th numeric>Composite score</Th>
              </tr>
            </thead>
            <tbody>
              {data.zones.map((row) => (
                <Tr
                  key={row.zone}
                  onClick={() => onStartAuditForZone(row.zone)}
                  className="cursor-pointer"
                >
                  <Td className="text-center font-semibold tabular-nums">
                    {row.rank !== null ? (
                      <span className="inline-flex items-center gap-1">
                        {row.rank === 1 && <Trophy className="w-3.5 h-3.5 text-warn" strokeWidth={1.75} />}
                        #{row.rank}
                      </span>
                    ) : (
                      '--'
                    )}
                  </Td>
                  <Td className="font-semibold">{row.name}</Td>
                  <Td className="text-center tabular-nums">
                    {row.audit_count} ({row.planned_audits}/{row.random_audits})
                  </Td>
                  <Td numeric>
                    {row.avg_audit_pct !== null ? `${row.avg_audit_pct.toFixed(1)}%` : '--'}
                  </Td>
                  <Td className="text-center tabular-nums">
                    {row.closed_tickets} / {row.ticket_count}
                  </Td>
                  <Td numeric>
                    {row.avg_tat_score !== null ? `${row.avg_tat_score.toFixed(1)}` : '--'}
                  </Td>
                  <Td numeric className="font-semibold text-brand-ink">
                    {row.composite_score !== null ? row.composite_score.toFixed(2) : 'No audits'}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        ) : null}
      </Card>

      {data && (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-line bg-sunken/50">
            <h3 className="text-sm font-semibold text-ink">Team leader monthly ranking</h3>
          </div>
          <Table className="border-0 rounded-none">
            <thead>
              <tr>
                <Th className="w-16 text-center">Rank</Th>
                <Th>Team leader</Th>
                <Th>Zone / Shift</Th>
                <Th numeric>Audits</Th>
                <Th numeric>Avg audit %</Th>
                <Th className="text-center">Tickets closed / total</Th>
                <Th numeric>Turnaround score</Th>
                <Th numeric>Composite</Th>
              </tr>
            </thead>
            <tbody>
              {data.team_leaders.length === 0 ? (
                <TableEmpty colSpan={8}>
                  <span className="text-xs text-ink-muted">No team leader records for this month.</span>
                </TableEmpty>
              ) : (
                data.team_leaders.map((tl) => (
                  <Tr key={`${tl.zone}-${tl.shift}-${tl.username}`}>
                    <Td className="text-center font-semibold tabular-nums">
                      {tl.rank !== null ? `#${tl.rank}` : '--'}
                    </Td>
                    <Td className="font-semibold">{tl.display_name}</Td>
                    <Td>
                      {tl.zone} · Shift {tl.shift}
                    </Td>
                    <Td numeric>{tl.audit_count}</Td>
                    <Td numeric>
                      {tl.avg_audit_pct !== null ? `${tl.avg_audit_pct.toFixed(1)}%` : '--'}
                    </Td>
                    <Td className="text-center tabular-nums">
                      {tl.closed_tickets} / {tl.ticket_count}
                    </Td>
                    <Td numeric>
                      {tl.avg_tat_score !== null ? tl.avg_tat_score.toFixed(1) : '--'}
                    </Td>
                    <Td numeric className="font-semibold">
                      {tl.composite_score !== null ? tl.composite_score.toFixed(2) : 'No audits'}
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
};
