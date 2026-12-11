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
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Factory className="w-4 h-4 text-blue-600" />
              Finished Goods Target vs Buildable Volume (Week {weekNo})
            </h3>
            <p className="text-xs text-slate-500">
              Gross Target (Plan + Prior Backlog) compared with actual buildable ceiling
            </p>
          </div>
        </div>

        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fgLossChartData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
              <XAxis dataKey="fgName" tick={{ fill: '#475569', fontSize: 11 }} />
              <YAxis tick={{ fill: '#475569', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '8px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                labelStyle={{ color: '#0f172a', fontWeight: 'bold' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="planned" name="Gross Target" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="buildable" name="Max Buildable" fill="#059669" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lost" name="Production Loss" fill="#e11d48" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-600" />
              Revenue Loss Exposure by Bottleneck Component (₹ Lakhs)
            </h3>
            <p className="text-xs text-slate-500">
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
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.8} />
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 11 }} unit=" L" />
              <YAxis dataKey="name" type="category" tick={{ fill: '#475569', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '8px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                labelStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                formatter={(val: number) => [`₹ ${val} Lakhs`, 'Revenue at Risk']}
              />
              <Bar dataKey="lossLakhs" name="Loss (₹ Lakhs)" fill="#d97706" radius={[0, 4, 4, 0]}>
                {compLossChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#dc2626' : '#d97706'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
