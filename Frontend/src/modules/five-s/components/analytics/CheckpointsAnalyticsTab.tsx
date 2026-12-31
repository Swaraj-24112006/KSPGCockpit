import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Banner, EmptyState, Select, Spinner, Table, Td, Th, Tr } from '../../../../ui';
import { ApiError } from '../../api/client';
import { fiveSApi } from '../../api/fiveSApi';
import type {
  AnalyticsCheckpointScoreItem,
  AnalyticsWeekKey,
  AuditRecordItem,
  AuditType,
  DashboardAnalyticsData,
  ZoneCode,
} from '../../types';
import { TargetBandBarChart } from './TargetBandBarChart';

interface CheckpointsAnalyticsTabProps {
  data: DashboardAnalyticsData;
  audits: AuditRecordItem[];
  zoneFilter: ZoneCode | 'ALL';
  auditTypeFilter: AuditType | 'ALL';
}

function questionSortOrder(code: string, fallbackIndex: number): number {
  const num = Number(code.replace(/^Q/i, ''));
  return Number.isFinite(num) && num > 0 ? num : 1000 + fallbackIndex;
}

export const CheckpointsAnalyticsTab: React.FC<CheckpointsAnalyticsTabProps> = ({
  data,
  audits,
  zoneFilter,
  auditTypeFilter,
}) => {
  const [cpPeriod, setCpPeriod] = useState<'MONTH' | AnalyticsWeekKey>('MONTH');
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [detailCache, setDetailCache] = useState<Record<number, AuditRecordItem>>({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // C8: Aggregate checkpoint percentage for selected month or week
  const c8Rows = useMemo(() => {
    const scoreRows: AnalyticsCheckpointScoreItem[] =
      cpPeriod === 'MONTH' ? data.checkpoints.month : data.checkpoints.weeks[cpPeriod] || [];
    const byCode = new Map<string, AnalyticsCheckpointScoreItem>(
      scoreRows.map((r) => [r.code, r])
    );
    return data.checkpoints.questions.map((q) => {
      const scoreInfo = byCode.get(q.code);
      return {
        ...q,
        pct: scoreInfo?.pct ?? null,
        count: scoreInfo?.count ?? 0,
      };
    });
  }, [data.checkpoints, cpPeriod]);

  const c8BarItems = useMemo(
    () =>
      c8Rows.map((row) => ({
        key: row.code,
        shortLabel: row.code,
        fullLabel: `${row.code} · ${row.text}`,
        subtitle: row.pillar.replace(/_/g, ' '),
        value: row.pct,
        count: row.count,
      })),
    [c8Rows]
  );

  // C9: Single audit vs maximum (5) using audits user can already open
  const filteredAudits = useMemo(() => {
    return audits.filter((a) => {
      if (zoneFilter !== 'ALL' && a.zone !== zoneFilter) return false;
      if (auditTypeFilter !== 'ALL' && a.audit_type !== auditTypeFilter) return false;
      return true;
    });
  }, [audits, zoneFilter, auditTypeFilter]);

  useEffect(() => {
    if (filteredAudits.length === 0) {
      setSelectedAuditId('');
      return;
    }
    const stillValid = filteredAudits.some((a) => String(a.id) === selectedAuditId);
    if (!stillValid) {
      setSelectedAuditId(String(filteredAudits[0].id));
    }
  }, [filteredAudits, selectedAuditId]);

  const selectedAuditFromList = useMemo(
    () => filteredAudits.find((a) => String(a.id) === selectedAuditId) || null,
    [filteredAudits, selectedAuditId]
  );

  const resolvedAudit: AuditRecordItem | null = useMemo(() => {
    if (!selectedAuditFromList) return null;
    if (selectedAuditFromList.items && selectedAuditFromList.items.length > 0) {
      return selectedAuditFromList;
    }
    return detailCache[selectedAuditFromList.id] || selectedAuditFromList;
  }, [selectedAuditFromList, detailCache]);

  useEffect(() => {
    if (!selectedAuditFromList) {
      setDetailError(null);
      return;
    }
    if (selectedAuditFromList.items && selectedAuditFromList.items.length > 0) {
      setDetailError(null);
      return;
    }
    if (detailCache[selectedAuditFromList.id]) {
      setDetailError(null);
      return;
    }

    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    fiveSApi
      .getAuditDetail(selectedAuditFromList.id)
      .then((detail) => {
        if (cancelled) return;
        setDetailCache((prev) => ({ ...prev, [detail.id]: detail }));
      })
      .catch((err) => {
        if (cancelled) return;
        setDetailError(err instanceof ApiError ? err.message : 'Unable to load audit items.');
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAuditFromList, detailCache]);

  const sortedAuditItems = useMemo(() => {
    const items = resolvedAudit?.items || [];
    return [...items].sort(
      (a, b) =>
        questionSortOrder(a.question_code, items.indexOf(a)) -
        questionSortOrder(b.question_code, items.indexOf(b))
    );
  }, [resolvedAudit]);

  const c9BarItems = useMemo(
    () =>
      sortedAuditItems.map((it) => ({
        key: it.question_code,
        shortLabel: it.question_code,
        fullLabel: `${it.question_code} · ${it.question_text_snapshot}`,
        subtitle: `Selected: ${it.option_label_snapshot}`,
        value: it.score,
      })),
    [sortedAuditItems]
  );

  return (
    <div className="space-y-5">
      {/* C8: Checkpoint score (%) */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C8 · Checkpoint score (Q1 to Q11)</h4>
            <p className="text-xs text-ink-muted">
              Question score percentage: sum of scores divided by maximum possible points.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="c8-period-select" className="text-xs font-medium text-ink-muted">
              Period
            </label>
            <Select
              id="c8-period-select"
              value={cpPeriod}
              onChange={(e) => setCpPeriod(e.target.value as 'MONTH' | AnalyticsWeekKey)}
              className="w-auto min-w-[140px]"
            >
              <option value="MONTH">Whole month</option>
              {data.weekly.weeks.map((wk) => (
                <option key={wk} value={wk}>
                  {wk}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <TargetBandBarChart
          items={c8BarItems}
          ariaLabel="Checkpoint percentage Q1 to Q11"
          emptyTitle="No checkpoint answers in this period"
          emptyBody={`No audit answers recorded for ${cpPeriod === 'MONTH' ? data.month : `${data.month} ${cpPeriod}`}.`}
        />

        {c8Rows.length > 0 && (
          <div className="overflow-x-auto max-h-[260px] overflow-y-auto rounded-md border border-line">
            <Table className="border-0 rounded-none">
              <thead>
                <tr>
                  <Th className="w-20">Code</Th>
                  <Th>Question</Th>
                  <Th numeric className="w-24">Answers</Th>
                  <Th numeric className="w-24">Score %</Th>
                </tr>
              </thead>
              <tbody>
                {c8Rows.map((row) => (
                  <Tr key={row.code}>
                    <Td className="font-semibold whitespace-nowrap">{row.code}</Td>
                    <Td className="text-xs">
                      <div className="text-ink">{row.text}</div>
                      <div className="text-ink-muted">{row.pillar.replace(/_/g, ' ')}</div>
                    </Td>
                    <Td numeric>{row.count}</Td>
                    <Td numeric className="font-semibold">
                      {row.pct !== null ? `${row.pct.toFixed(1)}%` : '--'}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </section>

      {/* C9: Single audit vs maximum */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C9 · Single audit vs maximum score (5)</h4>
            <p className="text-xs text-ink-muted">
              Question-by-question score out of 5 for one openable audit from the dashboard list.
            </p>
          </div>

          {filteredAudits.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="c9-audit-select" className="text-xs font-medium text-ink-muted">
                Audit
              </label>
              <Select
                id="c9-audit-select"
                value={selectedAuditId}
                onChange={(e) => setSelectedAuditId(e.target.value)}
                className="w-auto max-w-[340px]"
              >
                {filteredAudits.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.code} · {a.sub_line} ({a.date}, Sh {a.shift}, {a.effective_score_pct}%)
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {filteredAudits.length === 0 ? (
          <EmptyState
            title="No dashboard audits match these filters"
            body="Select another dashboard date at the top of the page or adjust the Zone / Audit type filters."
          />
        ) : detailLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-ink-muted">
            <Spinner size="sm" />
            <span>Loading audit checkpoint items...</span>
          </div>
        ) : detailError ? (
          <Banner tone="danger" title="Unable to load audit items">
            {detailError}
          </Banner>
        ) : (
          <>
            {resolvedAudit && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge tone="info">{resolvedAudit.code}</Badge>
                <span>{resolvedAudit.sub_line} ({resolvedAudit.zone})</span>
                <span>· {resolvedAudit.date}</span>
                <span>· Shift {resolvedAudit.shift}</span>
                <span>· {resolvedAudit.audit_type}</span>
                <span>· Effective score {resolvedAudit.effective_score_pct}%</span>
              </div>
            )}

            <TargetBandBarChart
              items={c9BarItems}
              maxValue={5}
              unit=""
              decimals={0}
              ticks={[0, 1, 2, 3, 4, 5]}
              maxLine={{ value: 5, label: 'Max score (5)' }}
              ariaLabel="Single audit scores vs max score 5"
              emptyTitle="No question scores found on this audit"
              emptyBody="Select another audit to inspect its checkpoint scores."
            />

            {sortedAuditItems.length > 0 && (
              <div className="overflow-x-auto max-h-[240px] overflow-y-auto rounded-md border border-line">
                <Table className="border-0 rounded-none">
                  <thead>
                    <tr>
                      <Th className="w-20">Code</Th>
                      <Th>Question &amp; selected rating</Th>
                      <Th numeric className="w-24">Score</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAuditItems.map((it) => (
                      <Tr key={it.id}>
                        <Td className="font-semibold whitespace-nowrap">{it.question_code}</Td>
                        <Td className="text-xs">
                          <div className="text-ink">{it.question_text_snapshot}</div>
                          <div className="text-ink-muted">{it.option_label_snapshot}</div>
                        </Td>
                        <Td numeric className="font-semibold tabular-nums">
                          {it.score} / 5
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
