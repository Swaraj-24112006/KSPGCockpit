import React from 'react';
import { Kaizen } from '../../../types';
import { Eye } from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { Badge, Button, Card, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { cx } from '../../../lib/cx';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';
import { cleanEmployeeName, isClosedKaizen } from './dashboardHelpers';

interface DashboardMatrixAndRegisterProps {
  darkTheme: boolean;
  activeDecompDept: string;
  activeDecompArea: string;
  decompMachines: Kaizen[];
  totalSavings: number;
  deptDonutData: any[];
  setDecompDept: (v: string | null) => void;
  setDecompArea: (v: string | null) => void;
  decompAreas: any[];
  onSelectKaizen: (k: Kaizen) => void;
  deptMatrixRows: any[];
  maxDeptSavings: number;
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  filteredKaizens: Kaizen[];
}

export function DashboardMatrixAndRegister(props: DashboardMatrixAndRegisterProps) {
  const {
    darkTheme,
    activeDecompDept,
    activeDecompArea,
    decompMachines,
    totalSavings,
    deptDonutData,
    setDecompDept,
    setDecompArea,
    decompAreas,
    onSelectKaizen,
    deptMatrixRows,
    maxDeptSavings,
    selectedDept,
    setSelectedDept,
    filteredKaizens,
  } = props;

  // In the main dashboard register at the end (and station sheets list), only show closed/implemented Kaizen forms
  const closedDecompMachines = decompMachines.filter(isClosedKaizen);
  const closedRegisterKaizens = filteredKaizens.filter(isClosedKaizen);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="7. Value and root-cause decomposition tree"
          badge="Decomposition"
          accentColor="indigo"
          insightText={`Tracing ${activeDecompDept} to ${activeDecompArea || 'all areas'} (${decompMachines.length} sheets).`}
          insightHighlight={formatIndianRupeesCompact(totalSavings)}
        >
          {(isExpanded) => (
            <div
              className={cx(
                'grid grid-cols-1 sm:grid-cols-3 text-xs',
                isExpanded ? 'gap-5 flex-1 min-h-0 h-full' : 'gap-3'
              )}
            >
              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-brand-ink border-b border-line pb-1">
                  1. Minifactory / zone
                </div>
                <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
                  {deptDonutData.map((d) => {
                    const active = activeDecompDept === d.name;
                    return (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => {
                          setDecompDept(d.name);
                          setDecompArea(null);
                        }}
                        className={cx(
                          'w-full text-left p-2 rounded-md border transition-colors cursor-pointer',
                          active
                            ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                            : 'bg-canvas text-ink border-line hover:bg-sunken'
                        )}
                      >
                        <div className="flex justify-between items-center tabular-nums">
                          <span>{d.name}</span>
                          <span className="font-semibold">{d.value}</span>
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums mt-0.5">
                          {formatIndianRupeesCompact(d.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-brand-ink border-b border-line pb-1">
                  2. Production line ({activeDecompDept})
                </div>
                <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
                  {decompAreas.map((a) => {
                    const active = activeDecompArea === a.name;
                    return (
                      <button
                        key={a.name}
                        type="button"
                        onClick={() => setDecompArea(a.name)}
                        className={cx(
                          'w-full text-left p-2 rounded-md border transition-colors cursor-pointer',
                          active
                            ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                            : 'bg-canvas text-ink border-line hover:bg-sunken'
                        )}
                      >
                        <div className="flex justify-between items-center tabular-nums">
                          <span className="truncate">{a.name}</span>
                          <span className="font-semibold">{a.count}</span>
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums mt-0.5">
                          {formatIndianRupeesCompact(a.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-ok-ink border-b border-line pb-1">
                  3. Station sheets
                </div>
                <div
                  className={cx(
                    'space-y-1.5 pr-1',
                    isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-56 overflow-y-auto'
                  )}
                >
                  {closedDecompMachines.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => onSelectKaizen(k)}
                      className="w-full text-left p-2 rounded-md border border-line bg-surface hover:bg-sunken text-ink transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                        <span className="font-code text-brand-ink">{k.srNo}</span>
                        <span className="text-ok-ink">{formatIndianRupeesCompact(k.costSave || 0)}</span>
                      </div>
                      <div className="text-xs font-medium truncate mt-0.5">{k.machine}</div>
                      <div className="text-xs text-ink-muted truncate">
                        By {cleanEmployeeName(k.ideaBy)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </PowerBiVisualCard>

        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="8. Department × PQCDSM impact matrix"
          badge="Cross-tab"
          accentColor="emerald"
          insightText="Highlights benefit pillar concentration by manufacturing unit."
          insightHighlight="6 PQCDSM pillars"
        >
          {(isExpanded) => (
            <Card padding="none" className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto'}>
              <Table>
                <thead>
                  <tr className="border-b border-line">
                    <Th>Dept</Th>
                    <Th className="text-right">Sheets</Th>
                    <Th className="text-center">P</Th>
                    <Th className="text-center">Q</Th>
                    <Th className="text-center">C</Th>
                    <Th className="text-center">D</Th>
                    <Th className="text-center">S</Th>
                    <Th className="text-center">M</Th>
                    <Th className="text-right">Savings</Th>
                  </tr>
                </thead>
                <tbody>
                  {deptMatrixRows.length === 0 ? (
                    <TableEmpty colSpan={9}>No department records match the active filter.</TableEmpty>
                  ) : (
                    deptMatrixRows.map((row) => {
                      const isSelected = selectedDept === row.dept;
                      const barWidth = Math.max(8, Math.round((row.savings / maxDeptSavings) * 100));
                      return (
                        <Tr
                          key={row.dept}
                          onClick={() => setSelectedDept((prev) => (prev === row.dept ? 'ALL' : row.dept))}
                          className={cx('cursor-pointer', isSelected && 'bg-brand-tint')}
                        >
                          <Td className="font-semibold text-ink">{row.dept}</Td>
                          <Td numeric className="font-semibold text-brand-ink">
                            {row.total}
                          </Td>
                          {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((k) => (
                            <Td key={k} className="text-center tabular-nums">
                              <span
                                className={cx(
                                  'inline-block min-w-6 px-1.5 py-0.5 rounded-sm text-xs font-medium',
                                  row[k] >= 3
                                    ? 'bg-brand-tint text-brand-ink font-semibold'
                                    : row[k] >= 1
                                      ? 'bg-sunken text-ink'
                                      : 'text-ink-muted'
                                )}
                              >
                                {row[k]}
                              </span>
                            </Td>
                          ))}
                          <Td numeric className="min-w-[140px]">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 h-2 bg-sunken rounded-sm overflow-hidden">
                                <div className="h-full bg-ok" style={{ width: `${barWidth}%` }} />
                              </div>
                              <span className="font-semibold text-ok-ink tabular-nums">
                                {formatIndianRupeesCompact(row.savings)}
                              </span>
                            </div>
                          </Td>
                        </Tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </Card>
          )}
        </PowerBiVisualCard>
      </div>

      <PowerBiVisualCard
        darkTheme={darkTheme}
        title="9. Live 2026 Kaizen drill-through register (closed forms)"
        badge={`${closedRegisterKaizens.length} closed sheets`}
        accentColor="indigo"
      >
        {(isExpanded) => (
          <Card padding="none" className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
            <Table>
              <thead>
                <tr className="border-b border-line">
                  <Th>Kaizen ID</Th>
                  <Th>Summary</Th>
                  <Th>Initiator</Th>
                  <Th>Zone / line</Th>
                  <Th>PQCDSM</Th>
                  <Th className="text-right">Savings</Th>
                  <Th className="text-center">Status</Th>
                  <Th className="text-center">Sheet</Th>
                </tr>
              </thead>
              <tbody>
                {closedRegisterKaizens.length === 0 ? (
                  <TableEmpty colSpan={8}>No closed Kaizen sheets match the current filter.</TableEmpty>
                ) : (
                  closedRegisterKaizens.map((k) => {
                    return (
                      <Tr
                        key={k.id}
                        status="ok"
                        onClick={() => onSelectKaizen(k)}
                        className="cursor-pointer"
                      >
                        <Td className="font-code font-semibold text-brand-ink whitespace-nowrap">
                          {k.srNo}
                        </Td>
                        <Td className="max-w-md font-medium truncate">{k.title}</Td>
                        <Td className="whitespace-nowrap">{cleanEmployeeName(k.ideaBy)}</Td>
                        <Td className="whitespace-nowrap">
                          <span className="font-medium">{k.minifactory}</span>
                          <span className="text-ink-muted"> · {k.area}</span>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-1">
                            {(['p', 'q', 'c', 'd', 's', 'm'] as const).map((pKey) =>
                              k.benefits?.[pKey] ? (
                                <Badge key={pKey} tone="info">
                                  {pKey.toUpperCase()}
                                </Badge>
                              ) : null
                            )}
                          </div>
                        </Td>
                        <Td numeric className="font-semibold text-ok-ink whitespace-nowrap">
                          {formatIndianRupees(k.costSave || 0)}
                        </Td>
                        <Td className="text-center whitespace-nowrap">
                          <Badge tone="ok">
                            {k.statusDisplay || k.status}
                          </Badge>
                        </Td>
                        <Td className="text-center">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Eye}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectKaizen(k);
                            }}
                          >
                            Inspect
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </Card>
        )}
      </PowerBiVisualCard>
    </>
  );
}
