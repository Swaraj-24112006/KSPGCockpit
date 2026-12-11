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
import { Badge, Card, Input, Select, Table, Td, Th, Tr } from '../../../../ui';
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
    <Card id="section-stock-accuracy" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
        <div>
          <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
            <Boxes className="w-4 h-4 text-ok-ink shrink-0" />
            <span>Inventory record accuracy (IRA) and physical vs book stock</span>
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Physical cycle count audit vs SAP ERP MB52 unrestricted balances with tolerance analysis.
          </p>
        </div>
        <Badge tone="ok">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Plant IRA: {stockAccuracyData.overallIRAPct}%</span>
          </span>
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-sunken rounded-lg p-3 border border-line">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-ink">
              Stock accuracy % by material category
            </h4>
            <span className="text-xs text-ink-muted">Tolerance band: ±2%</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stockAccuracyData.categoryAccuracyChartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                />
                <YAxis
                  domain={[90, 100]}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-surface text-ink p-2.5 rounded-lg border border-line text-xs space-y-1">
                          <div className="font-semibold text-ink border-b border-line pb-1">
                            {data.category}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ok-ink">Audit accuracy:</span>
                            <span className="tabular-nums font-semibold text-ok-ink">{data.accuracy}%</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Target benchmark:</span>
                            <span className="tabular-nums font-semibold text-ink">{data.target}%</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={98}
                  stroke="var(--color-ok)"
                  strokeDasharray="3 3"
                  label={{ value: 'Target 98%', fill: 'var(--color-ok-ink)', fontSize: 12, position: 'right' }}
                />
                <Bar
                  dataKey="accuracy"
                  name="Stock accuracy %"
                  fill="var(--color-ok)"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-sunken rounded-lg p-3 border border-line flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-semibold text-ink">
                Audit result distribution
              </h4>
              <span className="text-xs text-ink-muted tabular-nums">{stockAccuracyData.totalItems} audited parts</span>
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
                          <div className="bg-surface text-ink p-2 rounded-lg border border-line text-xs">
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

          <div className="space-y-1 text-xs border-t border-line pt-2">
            {stockAccuracyData.auditDistributionChartData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-ink-muted">{d.name}</span>
                </div>
                <span className="font-semibold tabular-nums text-ink">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-2 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
              <Input
                type="text"
                placeholder="Search material or storage location..."
                value={accuracySearch}
                onChange={(e) => setAccuracySearch(e.target.value)}
                className="pl-8 w-64"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-ink-faint shrink-0" />
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-auto"
              >
                <option value="ALL">All material groups</option>
                <option value="Finished Goods">Finished Goods</option>
                <option value="Castings & Housings">Castings &amp; Housings</option>
                <option value="Precision Machined">Precision Machined</option>
                <option value="Seals & Elastomers">Seals &amp; Elastomers</option>
                <option value="Fasteners & Hardware">Fasteners &amp; Hardware</option>
                <option value="Packaging">Packaging</option>
              </Select>
            </div>
          </div>

          <div className="text-xs text-ink-muted tabular-nums">
            Showing {stockAccuracyData.filteredRecords.length} of {stockAccuracyData.totalItems} audited items
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>Part number</Th>
              <Th>Material description</Th>
              <Th>Category</Th>
              <Th>SLoc</Th>
              <Th numeric>SAP book stock</Th>
              <Th numeric>Physical audit</Th>
              <Th numeric>Variance</Th>
              <Th numeric>Accuracy %</Th>
              <Th className="text-center">Status</Th>
              <Th className="text-center">Audit date</Th>
            </tr>
          </thead>
          <tbody>
            {stockAccuracyData.filteredRecords.map((r) => (
              <Tr key={r.id} status={r.status === 'DISCREPANCY' ? 'danger' : undefined}>
                <Td className="font-code font-semibold text-ink">{r.partNumber}</Td>
                <Td className="font-medium text-ink">{r.materialDescription}</Td>
                <Td>
                  <Badge tone="neutral">{r.category}</Badge>
                </Td>
                <Td className="font-code text-ink-muted">{r.storageLocation}</Td>
                <Td numeric className="text-ink-muted">{r.bookStock.toLocaleString()}</Td>
                <Td numeric className="font-semibold text-ink">{r.physicalStock.toLocaleString()}</Td>
                <Td numeric className="font-semibold">
                  {r.varianceQty === 0 ? (
                    <span className="text-ink-faint">0</span>
                  ) : r.varianceQty > 0 ? (
                    <span className="text-ok-ink">+{r.varianceQty}</span>
                  ) : (
                    <span className="text-danger-ink">{r.varianceQty}</span>
                  )}
                </Td>
                <Td numeric className="font-semibold">
                  <span
                    className={
                      r.accuracyPct === 100
                        ? 'text-ok-ink'
                        : r.accuracyPct >= 98
                        ? 'text-brand-ink'
                        : 'text-danger-ink'
                    }
                  >
                    {r.accuracyPct}%
                  </span>
                </Td>
                <Td className="text-center">
                  {r.status === 'EXACT_MATCH' ? (
                    <Badge tone="ok">Exact</Badge>
                  ) : r.status === 'ACCEPTABLE' ? (
                    <Badge tone="info">Within ±2%</Badge>
                  ) : (
                    <Badge tone="danger">Discrepancy</Badge>
                  )}
                </Td>
                <Td className="text-center text-ink-muted tabular-nums">{r.auditDate}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Card>
  );
};
