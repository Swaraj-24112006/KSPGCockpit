import React from 'react';
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { DeviationEntry } from './coordinatorTypes';

interface CoordinatorDeviationsTabProps {
  deviations: DeviationEntry[];
  filterStatus: string;
  onFilterChange: (status: string) => void;
  onDeviationUpdate: (devId: string, newStatus: string) => void;
}

export const CoordinatorDeviationsTab: React.FC<CoordinatorDeviationsTabProps> = ({
  deviations,
  filterStatus,
  onFilterChange,
  onDeviationUpdate,
}) => {
  const visibleDeviations = deviations.filter(
    (d) => filterStatus === 'all' || d.status === filterStatus
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          {['all', 'Open', 'In Progress', 'Resolved'].map((status) => (
            <button
              key={status}
              onClick={() => onFilterChange(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                filterStatus === status
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {visibleDeviations.map((dev) => (
        <div
          key={dev.id}
          className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold uppercase ${
                    dev.status === 'Open'
                      ? 'bg-rose-100 text-rose-700'
                      : dev.status === 'In Progress'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {dev.status === 'Open' ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : dev.status === 'In Progress' ? (
                    <Clock className="w-3 h-3" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  {dev.status}
                </span>
                <span className="text-xs text-slate-400 font-mono">{dev.id}</span>
                {dev.checkpointName && (
                  <span className="text-xs text-sky-600 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                    {dev.checkpointName}
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-slate-900 mb-1">{dev.problemDescription}</p>

              <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
                <span>📍 {dev.location}</span>
                <span>📅 {dev.date}</span>
                <span>👤 {dev.owner}</span>
              </div>

              {dev.countermeasure && (
                <div className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2">
                  <strong>Countermeasure:</strong> {dev.countermeasure}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              {dev.status === 'Open' && (
                <button
                  onClick={() => onDeviationUpdate(dev.id, 'In Progress')}
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  Start WIP
                </button>
              )}
              {(dev.status === 'Open' || dev.status === 'In Progress') && (
                <button
                  onClick={() => onDeviationUpdate(dev.id, 'Resolved')}
                  className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                >
                  Resolve
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      {visibleDeviations.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No deviations found</p>
          <p className="text-xs text-slate-400 mt-1">
            {filterStatus !== 'all' ? `No ${filterStatus.toLowerCase()} deviations` : 'All clear!'}
          </p>
        </div>
      )}
    </div>
  );
};
