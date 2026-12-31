import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Banner, Button, Card, Select, Spinner, Tabs } from '../../../../ui';
import { fiveSApi } from '../../api/fiveSApi';
import { ApiError } from '../../api/client';
import type {
  AuditRecordItem,
  AuditType,
  DashboardAnalyticsData,
  ShiftCode,
  ZoneCode,
  ZoneItem,
} from '../../types';
import { getTodayIstDateStr } from '../../utils/assets';
import { CheckpointsAnalyticsTab } from './CheckpointsAnalyticsTab';
import { MonthlyAnalyticsTab } from './MonthlyAnalyticsTab';
import { WeeklyAnalyticsTab } from './WeeklyAnalyticsTab';

interface FiveSScoreAnalyticsCardProps {
  zones: ZoneItem[];
  shiftFilter: ShiftCode | 'ALL';
  audits: AuditRecordItem[];
}

type AnalyticsSubTab = 'WEEKLY' | 'MONTHLY' | 'CHECKPOINTS';

const MONTH_OPTIONS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export const FiveSScoreAnalyticsCard: React.FC<FiveSScoreAnalyticsCardProps> = ({
  zones,
  shiftFilter,
  audits,
}) => {
  const initialMonth = useMemo(() => getTodayIstDateStr().slice(0, 7), []);
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('WEEKLY');
  const [month, setMonth] = useState<string>(initialMonth);
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [auditTypeFilter, setAuditTypeFilter] = useState<AuditType | 'ALL'>('ALL');

  const [data, setData] = useState<DashboardAnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const reqSeqRef = useRef(0);

  const [selectedYear, selectedMon] = month.split('-');
  const currentYearNum = Number(initialMonth.slice(0, 4)) || 2026;
  const yearOptions = useMemo(() => {
    const years = [
      currentYearNum - 2,
      currentYearNum - 1,
      currentYearNum,
      currentYearNum + 1,
    ];
    const selNum = Number(selectedYear);
    if (Number.isFinite(selNum) && !years.includes(selNum)) {
      years.push(selNum);
      years.sort((a, b) => a - b);
    }
    return years.map((y) => String(y));
  }, [currentYearNum, selectedYear]);

  const loadAnalytics = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fiveSApi.getDashboardAnalytics({
        month,
        shift: shiftFilter,
        zone: zoneFilter,
        auditType: auditTypeFilter,
      });
      if (seq !== reqSeqRef.current) return;
      setData(res);
    } catch (err) {
      if (seq !== reqSeqRef.current) return;
      setError(err instanceof ApiError ? err.message : 'Unable to load 5S score analytics.');
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  }, [month, shiftFilter, zoneFilter, auditTypeFilter]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const subTabs = [
    { id: 'WEEKLY', label: 'Weekly' },
    { id: 'MONTHLY', label: 'Monthly' },
    { id: 'CHECKPOINTS', label: 'Checkpoints' },
  ];

  const activeTargets =
    data && (subTab === 'WEEKLY' ? data.targets.sub_line : subTab === 'MONTHLY' ? data.targets.zone : null);

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">5S score analytics</h3>
          <Badge tone="neutral">
            {shiftFilter === 'ALL' ? 'All shifts' : `Shift ${shiftFilter}`}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="analytics-month-select" className="text-xs font-medium text-ink-muted">
              Month
            </label>
            <Select
              id="analytics-month-select"
              value={selectedMon}
              onChange={(e) => setMonth(`${selectedYear}-${e.target.value}`)}
              className="w-auto min-w-[120px]"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Analytics year"
              value={selectedYear}
              onChange={(e) => setMonth(`${e.target.value}-${selectedMon}`)}
              className="w-auto min-w-[88px] tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="analytics-zone-select" className="text-xs font-medium text-ink-muted">
              Zone
            </label>
            <Select
              id="analytics-zone-select"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="w-auto min-w-[130px]"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.short_name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="analytics-type-select" className="text-xs font-medium text-ink-muted">
              Audit type
            </label>
            <Select
              id="analytics-type-select"
              value={auditTypeFilter}
              onChange={(e) => setAuditTypeFilter(e.target.value as AuditType | 'ALL')}
              className="w-auto min-w-[120px]"
            >
              <option value="ALL">All</option>
              <option value="PLANNED">Planned</option>
              <option value="RANDOM">Random</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="px-4 pt-2 border-b border-line flex flex-wrap items-center justify-between gap-2">
        <Tabs
          tabs={subTabs}
          value={subTab}
          onChange={(id) => setSubTab(id as AnalyticsSubTab)}
        />
        {activeTargets && (
          <div className="flex flex-wrap items-center gap-3 pb-2 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-danger inline-block" aria-hidden="true" />
              &lt; {activeTargets.zero_pct}%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-warn inline-block" aria-hidden="true" />
              {activeTargets.zero_pct}–{activeTargets.hundred_pct}%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-ok inline-block" aria-hidden="true" />
              {activeTargets.hundred_pct}–{activeTargets.two_hundred_pct}% (100%)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-ok-ink inline-block" aria-hidden="true" />
              &ge; {activeTargets.two_hundred_pct}% (200%)
            </span>
          </div>
        )}
      </div>

      <div className="p-4">
        {loading && !data ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-ink-muted">
            <Spinner size="md" />
            <span>Loading 5S score analytics...</span>
          </div>
        ) : error ? (
          <Banner
            tone="danger"
            title="Unable to load 5S score analytics"
            action={
              <Button type="button" size="sm" variant="secondary" onClick={() => void loadAnalytics()}>
                Retry
              </Button>
            }
          >
            {error}
          </Banner>
        ) : data ? (
          <div className="space-y-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <Spinner size="sm" />
                <span>Updating analytics...</span>
              </div>
            )}
            {subTab === 'WEEKLY' && <WeeklyAnalyticsTab data={data} zones={zones} />}
            {subTab === 'MONTHLY' && <MonthlyAnalyticsTab data={data} />}
            {subTab === 'CHECKPOINTS' && (
              <CheckpointsAnalyticsTab
                data={data}
                audits={audits}
                zoneFilter={zoneFilter}
                auditTypeFilter={auditTypeFilter}
              />
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
};

