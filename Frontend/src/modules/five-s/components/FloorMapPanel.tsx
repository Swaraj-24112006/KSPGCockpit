import React, { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { Button, Table, Td, Th, Tr } from '../../../ui';
import type { DashboardSummary, ZoneCode } from '../types';

interface FloorMapPanelProps {
  floorMap: DashboardSummary['floor_map'];
  overallScore: number;
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
}

function getBandFillVar(cell: DashboardSummary['floor_map'][number], useHeatBands: boolean): string {
  if (cell.combined_score === null) return 'var(--color-sunken)';
  if (!cell.critical_gate_passed || cell.combined_score < 75) return 'var(--color-danger-tint)';
  if (useHeatBands && cell.combined_score < 84) return 'var(--color-warn-tint)';
  if (cell.combined_score < 90) return 'var(--color-warn-tint)';
  return 'var(--color-ok-tint)';
}

function getBandStrokeVar(cell: DashboardSummary['floor_map'][number]): string {
  if (cell.combined_score === null) return 'var(--color-control)';
  if (!cell.critical_gate_passed || cell.combined_score < 75) return 'var(--color-danger)';
  if (cell.combined_score < 90) return 'var(--color-warn)';
  return 'var(--color-ok)';
}

function getScoreTextClass(score: number | null, gatePassed: boolean): string {
  if (score === null) return 'text-ink-muted';
  if (!gatePassed || score < 75) return 'text-danger-ink';
  if (score < 90) return 'text-warn-ink';
  return 'text-ok-ink';
}

export const FloorMapPanel: React.FC<FloorMapPanelProps> = ({
  floorMap,
  overallScore,
  onSelectSubLine,
}) => {
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [heatGradient, setHeatGradient] = useState(false);

  const rankedRows = useMemo(
    () => [...floorMap].sort((a, b) => (b.combined_score ?? -1) - (a.combined_score ?? -1)),
    [floorMap]
  );

  const hoveredRow = useMemo(
    () => (hoveredCode ? floorMap.find((r) => r.sub_line === hoveredCode) || null : null),
    [hoveredCode, floorMap]
  );

  const half = Math.ceil(rankedRows.length / 2);
  const leftRows = rankedRows.slice(0, half);
  const rightRows = rankedRows.slice(half);

  return (
    <div className="p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium text-ink-muted">
          Plant overall:{' '}
          <span className="font-semibold tabular-nums text-ok-ink">
            {overallScore.toFixed(1)}%
          </span>{' '}
          · Click any cell to start an audit
        </div>

        <Button
          variant={heatGradient ? 'primary' : 'secondary'}
          size="sm"
          icon={Flame}
          onClick={() => setHeatGradient((v) => !v)}
        >
          {heatGradient ? 'Heat bands: on' : 'Heat bands'}
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        <div className="xl:col-span-7">
          <div className="rounded-lg border border-line bg-surface overflow-x-auto">
            <svg
              viewBox="0 0 760 630"
              className="w-full h-auto min-w-[520px] block"
              role="img"
              aria-label="5S Central plant floor map"
            >
              <rect x="0" y="0" width="760" height="630" fill="var(--color-surface)" />
              <rect
                x="94"
                y="14"
                width="28"
                height="222"
                fill="var(--color-warn-tint)"
                stroke="var(--color-warn)"
                strokeWidth="1.2"
              />
              <text
                x="108"
                y="128"
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="var(--color-warn-ink)"
                transform="rotate(-90 108 128)"
              >
                Aisle West
              </text>
              <rect
                x="652"
                y="18"
                width="66"
                height="162"
                fill="var(--color-ok-tint)"
                stroke="var(--color-ok)"
                strokeWidth="1.2"
              />
              <text
                x="685"
                y="102"
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--color-ok-ink)"
              >
                FG Canopy
              </text>
              <rect
                x="100"
                y="566"
                width="248"
                height="24"
                fill="var(--color-ok-tint)"
                stroke="var(--color-ok)"
                strokeWidth="1.2"
              />
              <text
                x="224"
                y="581"
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--color-ok-ink)"
              >
                Plant ops standup zone
              </text>

              {floorMap.map((row) => {
                const { x, y, w, h } = row.map_rect;
                const fill = getBandFillVar(row, heatGradient);
                const stroke = getBandStrokeVar(row);
                const isHovered = hoveredCode === row.sub_line;
                const fontSize = w < 62 ? 8.5 : w < 90 ? 9.5 : 10.5;
                return (
                  <g
                    key={row.sub_line}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredCode(row.sub_line)}
                    onMouseLeave={() => setHoveredCode(null)}
                    onClick={() => onSelectSubLine(row.zone, row.sub_line)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx="3"
                      fill={fill}
                      stroke={isHovered ? 'var(--color-ink)' : stroke}
                      strokeWidth={isHovered ? '2.4' : '1.2'}
                    />
                    <text
                      x={x + w / 2}
                      y={y + h / 2 - (h > 42 ? 5 : 0)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={fontSize}
                      fontWeight="600"
                      fill="var(--color-ink)"
                    >
                      {row.sub_line}
                    </text>
                    {h > 42 && (
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 11}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fill="var(--color-ink)"
                      >
                        {row.combined_score !== null ? `${row.combined_score.toFixed(1)}%` : 'Pending'}
                      </text>
                    )}
                  </g>
                );
              })}

              <g transform="translate(506, 586)">
                <rect x="0" y="0" width="76" height="28" fill="var(--color-danger-tint)" stroke="var(--color-danger)" strokeWidth="1" />
                <text x="38" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-danger-ink)">&lt;75%</text>
                <rect x="76" y="0" width="76" height="28" fill="var(--color-warn-tint)" stroke="var(--color-warn)" strokeWidth="1" />
                <text x="114" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-warn-ink)">75-89%</text>
                <rect x="152" y="0" width="86" height="28" fill="var(--color-ok-tint)" stroke="var(--color-ok)" strokeWidth="1" />
                <text x="195" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-ok-ink)">90-100%</text>
              </g>
            </svg>

            <div className="px-3 py-2 border-t border-line bg-sunken/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              {hoveredRow ? (
                <>
                  <span className="font-semibold text-ink">
                    {hoveredRow.sub_line} ({hoveredRow.sub_line_name}) · Zone {hoveredRow.zone}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${getScoreTextClass(
                      hoveredRow.combined_score,
                      hoveredRow.critical_gate_passed
                    )}`}
                  >
                    Audit: {hoveredRow.audit_score ?? '--'}% · TAT: {hoveredRow.tat_mark ?? 100} · Combined:{' '}
                    {hoveredRow.combined_score !== null ? `${hoveredRow.combined_score.toFixed(1)}%` : 'Pending'}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-ink-muted">Hover a cell for breakdown · Click to open audit</span>
                  <span className="font-medium text-ink-muted">Grey = Pending audit</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            { rows: leftRows, offset: 0 },
            { rows: rightRows, offset: half },
          ].map((col, idx) => (
            <Table key={idx}>
              <thead>
                <tr>
                  <Th className="w-10 text-center">No.</Th>
                  <Th>Sub-line</Th>
                  <Th numeric>Score</Th>
                </tr>
              </thead>
              <tbody>
                {col.rows.map((r, rIdx) => (
                  <Tr
                    key={r.sub_line}
                    onMouseEnter={() => setHoveredCode(r.sub_line)}
                    onMouseLeave={() => setHoveredCode(null)}
                    onClick={() => onSelectSubLine(r.zone, r.sub_line)}
                    className="cursor-pointer"
                  >
                    <Td className="text-center font-medium tabular-nums text-ink-muted">
                      {col.offset + rIdx + 1}
                    </Td>
                    <Td className="font-semibold truncate max-w-[120px]" title={r.sub_line_name}>
                      {r.sub_line}
                    </Td>
                    <Td
                      numeric
                      className={`font-semibold ${getScoreTextClass(r.combined_score, r.critical_gate_passed)}`}
                    >
                      {r.combined_score !== null ? `${r.combined_score.toFixed(1)}%` : 'Pending'}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          ))}
        </div>
      </div>
    </div>
  );
};
