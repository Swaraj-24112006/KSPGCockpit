import React from 'react';
import { ArrowRight, Bell, ChevronUp } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { USER_ROLES, UserRole } from '../../types';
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
  const priorityTone = (
    color: RoleTaskItem['priorityColor']
  ): 'danger' | 'warn' | 'ok' | 'info' => {
    if (color === 'rose') return 'danger';
    if (color === 'amber') return 'warn';
    if (color === 'emerald') return 'ok';
    return 'info';
  };

  return (
    <Card stripe="warn" className="bg-sunken p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-warn-tint flex items-center justify-center text-warn-ink shrink-0">
            <Bell className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-semibold text-xs text-ink">
                {currentRoleLabel} attention radar
              </h4>
              <Badge tone="danger">
                <span className="tabular-nums">{roleTasks.length} urgent action items</span>
              </Badge>
            </div>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              Immediate high-priority tasks requiring your review, execution, or sign-off for Week{' '}
              {weekNo}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-line text-xs">
          <span className="text-ink-muted px-1 font-medium">Switch role:</span>
          {USER_ROLES.map((r) => (
            <Button
              key={r.id}
              type="button"
              variant={currentRole === r.id ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => onSelectRole && onSelectRole(r.id)}
            >
              {r.shortLabel}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            title="Collapse notification section"
            aria-label="Collapse notification section"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {roleTasks.map((task) => {
          const TaskIcon = task.icon;
          const tone = priorityTone(task.priorityColor);
          return (
            <Card key={task.id} className="p-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <Badge tone={tone}>{task.priority}</Badge>
                  <span className="tabular-nums text-xs font-semibold text-brand-ink">
                    {task.metric}
                  </span>
                </div>
                <h5 className="font-semibold text-xs text-ink flex items-center gap-1.5">
                  <TaskIcon className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span>{task.title}</span>
                </h5>
                <p className="text-xs text-ink-muted mt-1 leading-snug">{task.description}</p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-line flex items-center justify-end">
                <Button
                  type="button"
                  variant={task.actionDisabled ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={task.onAction}
                  disabled={task.actionDisabled}
                >
                  <span>{task.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </Card>
  );
};
