import React from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { Card, Stat } from '../../../ui';

export const Dashboard: React.FC = () => {
  const { boxes, dispatches, containmentNotices } = useTraceability();

  const throughputData = boxes.reduce((acc, box) => {
    const date = box.productionDate;
    if (!acc[date]) acc[date] = 0;
    acc[date]++;
    return acc;
  }, {} as Record<string, number>);

  const chartThroughput = Object.entries(throughputData)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, count]) => ({ date, boxes: count }));

  const activeRecalls = containmentNotices.filter((n) => n.status !== 'ACKNOWLEDGED').length;

  const totalProcessingTime = dispatches.reduce((acc, dispatch) => {
    let dispatchTime = 0;
    dispatch.boxIds.forEach((id) => {
      const box = boxes.find((b) => b.id === id);
      if (box && box.factoryDispatchDate) {
        const packed = new Date(box.packedAt).getTime();
        const dispatched = new Date(box.factoryDispatchDate).getTime();
        dispatchTime += (dispatched - packed) / (1000 * 60 * 60 * 24);
      }
    });
    return acc + dispatchTime;
  }, 0);

  const totalBoxDispatches = dispatches.reduce((acc, d) => acc + d.boxIds.length, 0);
  const avgProcessingTime = totalBoxDispatches > 0 ? (totalProcessingTime / totalBoxDispatches).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat label="Total boxes packed" value={boxes.length} />
        <Stat
          label="Active recalls"
          value={activeRecalls}
          tone={activeRecalls > 0 ? 'warn' : 'ok'}
        />
        <Stat label="Avg. dispatch time (days)" value={avgProcessingTime} tone="ok" />
      </div>

      <Card>
        <h3 className="text-sm font-semibold text-ink mb-4">
          Production throughput (last 7 days)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartThroughput}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="boxes" fill="var(--color-brand)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
