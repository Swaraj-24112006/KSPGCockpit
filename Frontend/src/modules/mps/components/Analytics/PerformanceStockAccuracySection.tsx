import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { Boxes, Filter, Search, ShieldCheck } from 'lucide-react';
import { computeStockAccuracyData } from './performanceMetrics';

interface PerformanceStockAccuracySectionProps {
  stockAccuracyData: ReturnType<typeof computeStockAccuracyData>;
  accuracySearch: string;
  setAccuracySearch: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
}

export const PerformanceStockAccuracySection: React.FC<PerformanceStockAccuracySectionProps> = ({
  stockAccuracyData,
  accuracySearch,
  setAccuracySearch,
  categoryFilter,
  setCategoryFilter
}) => {
  return (
    <div id="section-stock-accuracy" className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Boxes className="w-4 h-4 text-emerald-600" />
            <span>Inventory Record Accuracy (IRA) & Physical vs Book Stock</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Physical cycle count audit vs SAP ERP MB52 unrestricted balances with tolerance analysis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Plant IRA: {stockAccuracyData.overallIRAPct}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              Stock Accuracy % by Material Category
            </h4>
            <span className="text-xs text-slate-500">Tolerance Band: ±2%</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stockAccuracyData.categoryAccuracyChartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  domain={[90, 100]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-xl text-xs border border-slate-700">
                          <div className="font-bold text-white mb-1 border-b border-slate-700 pb-1">
                            {data.category}
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-emerald-400">Audit Accuracy:</span>
                            <span className="font-mono font-bold text-emerald-300">{data.accuracy}%</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-slate-400">Target Benchmark:</span>
                            <span className="font-mono font-bold text-slate-300">{data.target}%</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={98} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Target 98%', fill: '#10b981', fontSize: 10, position: 'right' }} />
                <Bar
                  dataKey="accuracy"
                  name="Stock Accuracy %"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Audit Result Distribution
              </h4>
              <span className="text-xs text-slate-400">{stockAccuracyData.totalItems} Audited Parts</span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockAccuracyData.auditDistributionChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {stockAccuracyData.auditDistributionChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0];
                        return (
                          <div className="bg-slate-900 text-white p-2 rounded shadow-md text-xs">
                            <span className="font-semibold">{data.name}:</span> {data.value} items
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1 text-xs border-t border-slate-200 pt-2">
            {stockAccuracyData.auditDistributionChartData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-slate-600">{d.name}</span>
                </div>
                <span className="font-bold font-mono text-slate-800">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Search and Filter Bar */}
      <div className="pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search material or storage location..."
                value={accuracySearch}
                onChange={(e) => setAccuracySearch(e.target.value)}
                className="pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-64"
              />
            </div>

            <div className="flex items-center gap-1 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-2 py-1 text-xs focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Material Groups</option>
                <option value="Finished Goods">Finished Goods</option>
                <option value="Castings & Housings">Castings & Housings</option>
                <option value="Precision Machined">Precision Machined</option>
                <option value="Seals & Elastomers">Seals & Elastomers</option>
                <option value="Fasteners & Hardware">Fasteners & Hardware</option>
                <option value="Packaging">Packaging</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Showing {stockAccuracyData.filteredRecords.length} of {stockAccuracyData.totalItems} audited items
          </div>
        </div>

        {/* Reconciliation Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg shadow-2xs">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-2">Part Number</th>
                <th className="p-2">Material Description</th>
                <th className="p-2">Category</th>
                <th className="p-2">SLoc</th>
                <th className="p-2 text-right">SAP Book Stock</th>
                <th className="p-2 text-right">Physical Audit</th>
                <th className="p-2 text-right">Variance</th>
                <th className="p-2 text-right">Accuracy %</th>
                <th className="p-2 text-center">Status</th>
                <th className="p-2 text-center">Audit Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockAccuracyData.filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-2 font-mono font-bold text-slate-900">{r.partNumber}</td>
                  <td className="p-2 font-medium text-slate-800">{r.materialDescription}</td>
                  <td className="p-2 text-slate-600">
                    <span className="px-1.5 py-0.5 rounded text-xs bg-slate-100 font-medium">
                      {r.category}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-slate-600">{r.storageLocation}</td>
                  <td className="p-2 text-right font-mono text-slate-700">{r.bookStock.toLocaleString()}</td>
                  <td className="p-2 text-right font-mono font-bold text-slate-900">{r.physicalStock.toLocaleString()}</td>
                  <td className="p-2 text-right font-mono font-bold">
                    {r.varianceQty === 0 ? (
                      <span className="text-slate-400">0</span>
                    ) : r.varianceQty > 0 ? (
                      <span className="text-emerald-600">+{r.varianceQty}</span>
                    ) : (
                      <span className="text-rose-600">{r.varianceQty}</span>
                    )}
                  </td>
                  <td className="p-2 text-right font-mono font-bold">
                    <span
                      className={
                        r.accuracyPct === 100
                          ? 'text-emerald-600'
                          : r.accuracyPct >= 98
                          ? 'text-blue-600'
                          : 'text-rose-600'
                      }
                    >
                      {r.accuracyPct}%
                    </span>
                  </td>
                  <td className="p-2 text-center">
                    {r.status === 'EXACT_MATCH' ? (
                      <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">
                        Exact
                      </span>
                    ) : r.status === 'ACCEPTABLE' ? (
                      <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">
                        Within ±2%
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800">
                        Discrepancy
                      </span>
                    )}
                  </td>
                  <td className="p-2 text-center text-slate-500 font-mono text-xs">{r.auditDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
