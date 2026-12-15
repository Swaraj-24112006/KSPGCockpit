import React from 'react';
import { RotateCcw, Smartphone, List, User, SlidersHorizontal } from 'lucide-react';
import { Button, Card, Select } from '../../../../ui';
import { Line, Station } from '../../types';

interface OperatorToolbarProps {
  lines: Line[];
  selectedLineId: string;
  onLineChange: (lineId: string) => void;
  stations: Station[];
  selectedStationId: string;
  onStationChange: (stationId: string) => void;
  operatorName: string;
  onOpenSetupModal: () => void;
  onClearAllInputs: () => void;
  viewMode: 'mobile_step' | 'guided_list' | 'table';
  onViewModeChange: (mode: 'mobile_step' | 'guided_list' | 'table') => void;
}

export const OperatorToolbar: React.FC<OperatorToolbarProps> = ({
  lines,
  selectedLineId,
  onLineChange,
  stations,
  selectedStationId,
  onStationChange,
  operatorName,
  onOpenSetupModal,
  onClearAllInputs,
  viewMode,
  onViewModeChange,
}) => {
  return (
    <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="operator-line-select" className="text-xs font-semibold text-ink-muted shrink-0">
            Line:
          </label>
          <Select
            id="operator-line-select"
            value={selectedLineId}
            onChange={(e) => onLineChange(e.target.value)}
            className="w-auto"
            title="Change production line"
          >
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="operator-station-select" className="text-xs font-semibold text-ink-muted shrink-0">
            Station:
          </label>
          <Select
            id="operator-station-select"
            value={selectedStationId}
            onChange={(e) => onStationChange(e.target.value)}
            className="w-auto"
            title="Change inspection station"
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                Station {s.number} — {s.name}
              </option>
            ))}
          </Select>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={onOpenSetupModal}
          title="Configure operator, shift and line setup"
        >
          <User className="w-4 h-4 text-ink-muted" />
          <span className="hidden md:inline">{operatorName}</span>
          <SlidersHorizontal className="w-3.5 h-3.5 text-ink-muted" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="md"
          icon={RotateCcw}
          onClick={onClearAllInputs}
          title="Reset all checklist inputs for this station"
        >
          <span className="hidden sm:inline">Clean inputs</span>
        </Button>

        <div className="flex bg-sunken p-1 rounded-lg border border-line gap-1">
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'mobile_step' ? 'primary' : 'ghost'}
            icon={Smartphone}
            onClick={() => onViewModeChange('mobile_step')}
          >
            Card
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'guided_list' ? 'primary' : 'ghost'}
            icon={List}
            onClick={() => onViewModeChange('guided_list')}
          >
            List
          </Button>
        </div>
      </div>
    </Card>
  );
};
