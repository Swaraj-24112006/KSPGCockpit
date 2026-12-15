import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';
import { DollarSign, Factory } from 'lucide-react';
import { Card } from '../../../../ui';

interface LossChartsGridProps {
  weekNo: number;
  fgLossChartData: { fgName: string; customer: string; planned: number; buildable: number; lost: number }[];
  compLossChartData: { name: string; desc: string; lossLakhs: number; lostUnits: number }[];
}

export const LossChartsGrid: React.FC<LossChartsGridProps> = ({
  weekNo,
  fgLossChartData,
  compLossChartData
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Factory className="w-4 h-4 text-brand" />
              Finished goods target vs buildable volume (Week {weekNo})
            </h3>
            <p className="text-xs text-ink-muted">
              Gross target (plan + prior backlog) compared with actual buildable ceiling
            </p>
          </div>
        </div>

        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fgLossChartData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" opacity={0.8} />
              <XAxis dataKey="fgName" tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-line)',
                  borderRadius: '8px',
                  color: 'var(--color-ink)',
                  boxShadow: 'var(--shadow-overlay)'
                }}
                labelStyle={{ color: 'var(--color-ink)', fontWeight: 600 }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar dataKey="planned" name="Gross target" fill="var(--color-brand)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="buildable" name="Max buildable" fill="var(--color-ok)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lost" name="Production loss" fill="var(--color-danger)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-warn-ink" />
              Revenue loss exposure by bottleneck component (₹ Lakhs)
            </h3>
            <p className="text-xs text-ink-muted">
              Financial impact on finished goods output driven by each raw material deficit
            </p>
          </div>
        </div>

        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={compLossChartData}
              layout="vertical"
              margin={{ top: 10, right: 20, left: 35, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" opacity={0.8} />
              <XAxis type="number" tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} unit=" L" />
              <YAxis dataKey="name" type="category" tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-line)',
                  borderRadius: '8px',
                  color: 'var(--color-ink)',
                  boxShadow: 'var(--shadow-overlay)'
                }}
                labelStyle={{ color: 'var(--color-ink)', fontWeight: 600 }}
                formatter={(val: number) => [`₹ ${val} Lakhs`, 'Revenue at risk']}
              />
              <Bar dataKey="lossLakhs" name="Loss (₹ Lakhs)" fill="var(--color-warn)" radius={[0, 4, 4, 0]}>
                {compLossChartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? 'var(--color-danger)' : 'var(--color-warn)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
