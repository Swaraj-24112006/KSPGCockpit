import React from 'react';
import { PpsrReport } from '../../../../types';
import { Eye, Compass, Plus } from 'lucide-react';
import { Badge, Button, Table, Th, Tr, Td, TableEmpty } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { formatIndianRupees } from '../../../../lib/format';
import { PpsrChartCard } from './PpsrChartCard';
import {
  cleanLeaderName,
  shortPlantName,
  getEffectiveOpeningDateStr,
  getEffectiveClosingDateStr,
  formatShortDateLabel,
  getReportSavings
} from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardLiveRegisterProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  selectedReport: PpsrReport | null;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
  onNavigateToTab?: (tab: 'dashboard' | 'initiate' | 'drafts' | 'meeting' | 'cft-awards' | 'register') => void;
}

export const PpsrDashboardLiveRegister: React.FC<PpsrDashboardLiveRegisterProps> = ({
  data,
  analytics,
  selectedReport,
  onSelectReport,
  onInspectReport,
  onPresentReport,
  onNavigateToTab
}) => {
  const { selectedYear } = data;
  const { filteredReports, isPre2026YearSelected } = analytics;

  return (
    <PpsrChartCard
      title="10. Live PPSR 8D register"
      badge={`${filteredReports.length} reports`}
      headerRight={
        onNavigateToTab && (
          <Button size="sm" variant="primary" icon={Plus} onClick={() => onNavigateToTab('initiate')}>
            Initiate 8D
          </Button>
        )
      }
    >
      {(isExpanded) => (
        <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
          <Table>
            <thead>
              <tr>
                <Th>PPSR ID</Th>
                <Th>Problem title &amp; component</Th>
                <Th>Project leader</Th>
                <Th>Plant / station</Th>
                <Th className="text-center">Defect % (before → after)</Th>
                <Th numeric>Annualized saved</Th>
                <Th className="text-center">Status</Th>
                <Th className="text-center">Opened / closed</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map(r => {
                const isCurrent = selectedReport?.id === r.id;
                const rowSavings = getReportSavings(r);
                const hasDefect = typeof r.pctBefore === 'number' || typeof r.pctAfter === 'number';
                const rowStatus =
                  r.status === 'Closed' ? 'ok' : r.status === 'In-Progress' ? undefined : 'warn';

                return (
                  <Tr
                    key={r.id}
                    status={rowStatus}
                    onClick={() => onSelectReport(r)}
                    className={cx('cursor-pointer', isCurrent && 'bg-brand-tint/60')}
                  >
                    <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">{r.ppsrNo}</Td>
                    <Td className="max-w-md font-medium truncate text-ink">
                      {r.title || 'Untitled PPSR'}
                    </Td>
                    <Td className="font-medium whitespace-nowrap text-ink">
                      {cleanLeaderName(r.projectLeader || r.leadOwner)}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className="font-medium text-ink">{shortPlantName(r.plant)}</span>
                      {r.lineStation && <span className="text-ink-muted"> · {r.lineStation}</span>}
                    </Td>
                    <Td className="text-center whitespace-nowrap tabular-nums">
                      {hasDefect ? (
                        <>
                          <span className="text-danger-ink font-medium">
                            {r.pctBefore !== undefined ? `${r.pctBefore}%` : '—'}
                          </span>
                          <span className="mx-1 text-ink-muted">→</span>
                          <span className="text-ok-ink font-semibold">
                            {r.pctAfter !== undefined ? `${r.pctAfter}%` : '—'}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-ink-muted">Pending audit</span>
                      )}
                    </Td>
                    <Td numeric className={cx('font-semibold whitespace-nowrap', rowSavings > 0 ? 'text-ok-ink' : 'text-ink-muted')}>
                      {rowSavings > 0 ? formatIndianRupees(rowSavings) : '₹0'}
                    </Td>
                    <Td className="text-center whitespace-nowrap">
                      <Badge
                        dot
                        tone={r.status === 'Closed' ? 'ok' : r.status === 'In-Progress' ? 'info' : 'warn'}
                      >
                        {r.status}
                      </Badge>
                    </Td>
                    <Td className="text-center whitespace-nowrap text-xs tabular-nums">
                      <div className="font-medium text-brand-ink">
                        O: {formatShortDateLabel(getEffectiveOpeningDateStr(r))}
                      </div>
                      <div className={r.status === 'Closed' ? 'font-medium text-ok-ink' : 'text-ink-muted'}>
                        {r.status === 'Closed'
                          ? `C: ${formatShortDateLabel(getEffectiveClosingDateStr(r))}`
                          : 'C: Pending'}
                      </div>
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {onInspectReport && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Eye}
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectReport(r);
                            }}
                          >
                            8D sheet
                          </Button>
                        )}
                        {onPresentReport && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={Compass}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPresentReport(r);
                            }}
                          >
                            Present
                          </Button>
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
              {filteredReports.length === 0 && (
                <TableEmpty colSpan={9}>
                  {isPre2026YearSelected
                    ? `Pre-2026 static year (${selectedYear}) selected. Switch to All or 2026 live to inspect live 8D reports.`
                    : 'No live 8D reports match the active filter combination.'}
                </TableEmpty>
              )}
            </tbody>
          </Table>
        </div>
      )}
    </PpsrChartCard>
  );
};
