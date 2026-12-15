import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Card, EmptyState } from '../../ui';

interface SpecLimitTrendGraphProps {
  usl: number;
  lsl: number;
  measurements: number[];
  height?: number;
}

/**
 * SpecLimitTrendGraph — renders a process-quality specification-limit trend chart.
 */
export default function SpecLimitTrendGraph({
  usl,
  lsl,
  measurements,
  height = 280,
}: SpecLimitTrendGraphProps) {
  const centerLine = (usl + lsl) / 2;

  const chartData = useMemo(() => {
    return measurements.map((val, idx) => ({
      index: idx + 1,
      value: val,
      outOfSpec: val > usl || val < lsl,
    }));
  }, [measurements, usl, lsl]);

  const { yMin, yMax } = useMemo(() => {
    const allValues = [usl, lsl, ...measurements];
    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    const range = max - min || 1;
    return {
      yMin: Math.floor((min - range * 0.1) * 100) / 100,
      yMax: Math.ceil((max + range * 0.1) * 100) / 100,
    };
  }, [usl, lsl, measurements]);

  const renderDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null) return null;
    const isOOS = payload?.outOfSpec;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={isOOS ? 'var(--color-danger)' : 'var(--color-ok)'}
        stroke="var(--color-surface)"
        strokeWidth={2}
      />
    );
  };

  const renderLabel = (props: any) => {
    const { x, y, value, index: _i } = props;
    if (x == null || y == null || value == null) return null;
    const entry = chartData[_i];
    const isOOS = entry?.outOfSpec;
    return (
      <text
        x={x}
        y={y - 12}
        fill={isOOS ? 'var(--color-danger)' : 'var(--color-ink)'}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
      >
        {value}
      </text>
    );
  };

  if (measurements.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-line bg-surface"
        style={{ height }}
      >
        <EmptyState title="No measurements entered" body="Enter values above to generate the spec-limit trend graph." />
      </div>
    );
  }

  return (
    <Card className="p-3">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart
          data={chartData}
          margin={{ top: 24, right: 36, left: 10, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />

          <XAxis
            dataKey="index"
            stroke="var(--color-ink-muted)"
            fontSize={12}
            fontWeight={600}
            tickLine={false}
            label={{
              value: 'Measurement #',
              position: 'insideBottomRight',
              offset: -4,
              fontSize: 12,
              fill: 'var(--color-ink-muted)',
            }}
          />

          <YAxis
            domain={[yMin, yMax]}
            stroke="var(--color-ink-muted)"
            fontSize={12}
            fontWeight={600}
            tickLine={false}
            label={{
              value: 'Value',
              angle: -90,
              position: 'insideLeft',
              offset: 4,
              fontSize: 12,
              fill: 'var(--color-ink-muted)',
            }}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-line)',
              borderRadius: '6px',
              color: 'var(--color-ink)',
              fontSize: '12px',
            }}
            formatter={(val: any) => [`${val}`, 'Measurement']}
            labelFormatter={(label: any) => `Point #${label}`}
          />

          <Legend
            verticalAlign="top"
            height={28}
            wrapperStyle={{ fontSize: '12px', fontWeight: 600 }}
          />

          <ReferenceLine
            y={usl}
            stroke="var(--color-danger)"
            strokeDasharray="8 4"
            strokeWidth={2}
            label={{
              value: `USL = ${usl}`,
              position: 'right',
              fill: 'var(--color-danger)',
              fontSize: 12,
              fontWeight: 600,
            }}
          />

          <ReferenceLine
            y={lsl}
            stroke="var(--color-brand)"
            strokeDasharray="8 4"
            strokeWidth={2}
            label={{
              value: `LSL = ${lsl}`,
              position: 'right',
              fill: 'var(--color-brand)',
              fontSize: 12,
              fontWeight: 600,
            }}
          />

          <ReferenceLine
            y={centerLine}
            stroke="var(--color-ok)"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={{
              value: `CL = ${centerLine}`,
              position: 'right',
              fill: 'var(--color-ok)',
              fontSize: 12,
              fontWeight: 600,
            }}
          />

          <Line
            type="linear"
            dataKey="value"
            name="Measurement"
            stroke="var(--color-ok)"
            strokeWidth={2.5}
            dot={renderDot}
            activeDot={{ r: 7, fill: 'var(--color-brand)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
            label={renderLabel}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
