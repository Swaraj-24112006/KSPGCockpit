import React from 'react';
import { ArrowRight, Bell, ChevronUp } from 'lucide-react';
import { UserRole, USER_ROLES } from '../../types';
import { RoleTaskItem } from './mondayReviewModels';

interface MondayReviewRoleRadarProps {
  currentRole: UserRole;
  currentRoleLabel: string;
  weekNo: number;
  roleTasks: RoleTaskItem[];
  onSelectRole?: (role: UserRole) => void;
  onClose: () => void;
}

export const MondayReviewRoleRadar: React.FC<MondayReviewRoleRadarProps> = ({
  currentRole,
  currentRoleLabel,
  weekNo,
  roleTasks,
  onSelectRole,
  onClose
}) => {
  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-lg p-3 border border-slate-700 shadow-md animate-in fade-in duration-200">
      {/* Radar Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <Bell className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-xs tracking-wide text-white uppercase">
                {currentRoleLabel} Attention Radar
              </h4>
              <span className="px-1.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/30 text-rose-300 border border-rose-400/40">
                {roleTasks.length} Urgent Action Items
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Immediate high-priority tasks requiring your review, execution, or sign-off for Week {weekNo}.
            </p>
          </div>
        </div>

        {/* Quick Role Switch Tabs & Collapse Button */}
        <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-md border border-slate-700 text-xs">
          <span className="text-slate-400 px-1 font-medium">Switch Role:</span>
          {USER_ROLES.map((r) => (
            <button
              key={r.id}
              onClick={() => onSelectRole && onSelectRole(r.id)}
              className={`px-2 py-0.5 rounded transition-all cursor-pointer font-medium ${
                currentRole === r.id
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {r.shortLabel}
            </button>
          ))}
          <button
            onClick={onClose}
            className="ml-1 p-1 text-slate-400 hover:text-white rounded hover:bg-slate-700/50 cursor-pointer"
            title="Collapse Notification Section"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3 Prominent Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2.5">
        {roleTasks.map((task) => {
          const TaskIcon = task.icon;
          return (
            <div
              key={task.id}
              className="bg-slate-800/90 hover:bg-slate-800 rounded-lg p-2.5 border border-slate-700 flex flex-col justify-between transition-all hover:border-slate-500 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-bold tracking-wider uppercase border ${
                      task.priorityColor === 'rose'
                        ? 'bg-rose-950/70 text-rose-300 border-rose-800'
                        : task.priorityColor === 'amber'
                        ? 'bg-amber-950/70 text-amber-300 border-amber-800'
                        : task.priorityColor === 'emerald'
                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800'
                        : task.priorityColor === 'purple'
                        ? 'bg-purple-950/70 text-purple-300 border-purple-800'
                        : 'bg-blue-950/70 text-blue-300 border-blue-800'
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-300">
                    {task.metric}
                  </span>
                </div>
                <h5 className="font-bold text-xs text-white flex items-center gap-1.5">
                  <TaskIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{task.title}</span>
                </h5>
                <p className="text-xs text-slate-300 mt-1 leading-snug">
                  {task.description}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-700/60 flex items-center justify-end">
                <button
                  onClick={task.onAction}
                  disabled={task.actionDisabled}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                    task.actionDisabled
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs active:scale-98'
                  }`}
                >
                  <span>{task.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
