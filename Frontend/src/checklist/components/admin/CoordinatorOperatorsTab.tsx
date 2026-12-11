import React from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  UserCheck,
} from 'lucide-react';
import { OperatorAuditEntry, formatDate, formatDuration, formatTime } from './coordinatorTypes';

interface CoordinatorOperatorsTabProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filteredOperators: OperatorAuditEntry[];
  expandedOperator: string | null;
  onToggleExpand: (operatorId: string) => void;
}

export const CoordinatorOperatorsTab: React.FC<CoordinatorOperatorsTabProps> = ({
  searchQuery,
  onSearchChange,
  filteredOperators,
  expandedOperator,
  onToggleExpand,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by operator name or ID..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition-all"
          />
        </div>
      </div>

      {filteredOperators.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No operators found</p>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery ? 'Try a different search term' : 'Submissions will appear after operators complete checklists'}
          </p>
        </div>
      ) : (
        filteredOperators.map((op) => {
          const isExpanded = expandedOperator === op.operatorId;
          return (
            <div
              key={op.operatorId}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <button
                onClick={() => onToggleExpand(op.operatorId)}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                    {op.operatorName.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-slate-900">{op.operatorName}</p>
                    <p className="text-xs text-slate-500 font-mono">{op.operatorId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {op.totalOk} OK
                    </span>
                    <span className="flex items-center gap-1 text-rose-600 font-semibold">
                      <XCircle className="w-3.5 h-3.5" />
                      {op.totalDeviation} DEV
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        op.complianceRate >= 90
                          ? 'bg-emerald-100 text-emerald-700'
                          : op.complianceRate >= 70
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {op.complianceRate}%
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                  {op.submissions.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-4">No submissions recorded</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200">
                            <th className="text-left py-2 px-2 text-slate-500 font-medium">Station</th>
                            <th className="text-left py-2 px-2 text-slate-500 font-medium">Line</th>
                            <th className="text-center py-2 px-2 text-slate-500 font-medium">Status</th>
                            <th className="text-center py-2 px-2 text-slate-500 font-medium">Photos</th>
                            <th className="text-center py-2 px-2 text-slate-500 font-medium">Time</th>
                            <th className="text-left py-2 px-2 text-slate-500 font-medium">Submitted</th>
                            <th className="text-center py-2 px-2 text-slate-500 font-medium">Authentic</th>
                            <th className="text-left py-2 px-2 text-slate-500 font-medium">Hash</th>
                          </tr>
                        </thead>
                        <tbody>
                          {op.submissions.map((sub) => (
                            <tr
                              key={sub.id}
                              className="border-b border-slate-100 hover:bg-white transition-colors"
                            >
                              <td className="py-2 px-2 font-mono font-semibold text-slate-900">
                                St-{sub.stationNumber}
                              </td>
                              <td className="py-2 px-2 text-slate-600">{sub.lineName}</td>
                              <td className="py-2 px-2 text-center">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                                    sub.overallStatus === 'OK'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {sub.overallStatus === 'OK' ? (
                                    <CheckCircle2 className="w-3 h-3" />
                                  ) : (
                                    <AlertTriangle className="w-3 h-3" />
                                  )}
                                  {sub.overallStatus}
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center">
                                <span className="flex items-center justify-center gap-1 text-slate-600">
                                  <Camera className="w-3 h-3" />
                                  {sub.photoCount}
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center text-slate-500 font-mono">
                                {formatDuration(sub.timeTakenSeconds)}
                              </td>
                              <td className="py-2 px-2 text-slate-500">
                                {formatDate(sub.submittedAt)} {formatTime(sub.submittedAt)}
                              </td>
                              <td className="py-2 px-2 text-center">
                                {sub.isAuthentic ? (
                                  <UserCheck className="w-4 h-4 text-emerald-500 mx-auto" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-rose-500 mx-auto" />
                                )}
                              </td>
                              <td className="py-2 px-2 text-slate-400 font-mono text-xs max-w-[120px] truncate">
                                {sub.verificationHash || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};
