import React from 'react';
import { Calendar, MapPin, User } from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '../../../../ui';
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
      <div className="flex items-center gap-1 bg-sunken p-1 rounded-lg border border-line w-fit">
        {['all', 'Open', 'In Progress', 'Resolved'].map((status) => (
          <Button
            key={status}
            type="button"
            size="sm"
            variant={filterStatus === status ? 'primary' : 'ghost'}
            onClick={() => onFilterChange(status)}
          >
            {status === 'all' ? 'All' : status}
          </Button>
        ))}
      </div>

      {visibleDeviations.map((dev) => (
        <Card
          key={dev.id}
          padding="md"
          stripe={dev.status === 'Open' ? 'danger' : dev.status === 'In Progress' ? 'warn' : 'ok'}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge
                  tone={dev.status === 'Open' ? 'danger' : dev.status === 'In Progress' ? 'warn' : 'ok'}
                  dot
                >
                  {dev.status}
                </Badge>
                <span className="text-xs text-ink-muted font-code">{dev.id}</span>
                {dev.checkpointName && (
                  <Badge tone="info">{dev.checkpointName}</Badge>
                )}
              </div>

              <p className="text-sm font-medium text-ink mb-1">{dev.problemDescription}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted mt-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {dev.location}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  {dev.date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {dev.owner}
                </span>
              </div>

              {dev.countermeasure && (
                <div className="mt-2 text-xs text-ink bg-sunken border border-line rounded-md p-2">
                  <strong className="font-semibold">Countermeasure:</strong> {dev.countermeasure}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              {dev.status === 'Open' && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => onDeviationUpdate(dev.id, 'In Progress')}
                >
                  Start WIP
                </Button>
              )}
              {(dev.status === 'Open' || dev.status === 'In Progress') && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => onDeviationUpdate(dev.id, 'Resolved')}
                >
                  Resolve
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}

      {visibleDeviations.length === 0 && (
        <Card padding="md">
          <EmptyState
            title="No deviations found"
            body={filterStatus !== 'all' ? `No ${filterStatus.toLowerCase()} deviations reported.` : 'All stations clear.'}
          />
        </Card>
      )}
    </div>
  );
};
