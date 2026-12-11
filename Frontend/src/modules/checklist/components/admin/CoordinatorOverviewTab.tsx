import React from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { OperatorAuditEntry, formatDuration } from './coordinatorTypes';

interface CoordinatorOverviewTabProps {
  operators: OperatorAuditEntry[];
}

export const CoordinatorOverviewTab: React.FC<CoordinatorOverviewTabProps> = ({ operators }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-600" />
          Operator Compliance Matrix
        </h3>

        {operators.length === 0 ? (
          <p className="text-slate-400 text-sm py-8 text-center">
            No submissions recorded yet. Operator data will appear here after checklist submissions.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Operator</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">ID</th>
                  <th className="text-center py-2 px-3 text-slate-500 font-medium">Submissions</th>
                  <th className="text-center py-2 px-3 text-slate-500 font-medium">OK</th>
                  <th className="text-center py-2 px-3 text-slate-500 font-medium">Deviations</th>
                  <th className="text-center py-2 px-3 text-slate-500 font-medium">Compliance</th>
                  <th className="text-center py-2 px-3 text-slate-500 font-medium">Avg Time</th>
                </tr>
              </thead>
              <tbody>
                {operators.map((op) => {
                  const total = op.totalOk + op.totalDeviation;
                  return (
                    <tr key={op.operatorId} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-medium text-slate-900">{op.operatorName}</td>
                      <td className="py-3 px-3 text-slate-500 font-mono text-xs">{op.operatorId}</td>
                      <td className="py-3 px-3 text-center">{total}</td>
                      <td className="py-3 px-3 text-center text-emerald-600 font-semibold">{op.totalOk}</td>
                      <td className="py-3 px-3 text-center text-rose-600 font-semibold">{op.totalDeviation}</td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                            op.complianceRate >= 90
                              ? 'bg-emerald-100 text-emerald-700'
                              : op.complianceRate >= 70
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {op.complianceRate >= 90 ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {op.complianceRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center text-slate-500 font-mono text-xs">
                        {formatDuration(op.avgTime)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
