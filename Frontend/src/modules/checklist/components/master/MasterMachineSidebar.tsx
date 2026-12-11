import React from 'react';
import { Factory, Plus, ChevronRight } from 'lucide-react';
import { Button, Card, EmptyState, Field, Select } from '../../../../ui';
import { Minifactory, Line, Station } from '../../types';

interface MasterMachineSidebarProps {
  minifactories: Minifactory[];
  selectedMfId: string;
  onSelectMf: (mfId: string) => void;
  lines: Line[];
  selectedLineId: string;
  onSelectLine: (lineId: string) => void;
  stations: Station[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  onOpenAddMachine: () => void;
}

export const MasterMachineSidebar: React.FC<MasterMachineSidebarProps> = ({
  minifactories,
  selectedMfId,
  onSelectMf,
  lines,
  selectedLineId,
  onSelectLine,
  stations,
  selectedStationId,
  onSelectStation,
  onOpenAddMachine,
}) => {
  return (
    <div className="lg:col-span-4 space-y-4">
      <Card padding="md" className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-brand" />
            <h3 className="font-semibold text-ink text-base">Shopfloor machines</h3>
          </div>
          <Button type="button" variant="primary" size="sm" icon={Plus} onClick={onOpenAddMachine}>
            Add machine
          </Button>
        </div>

        <Field label="Minifactory">
          <div className="grid grid-cols-3 gap-1.5 bg-sunken p-1 rounded-lg border border-line">
            {minifactories.map((mf) => (
              <Button
                key={mf.id}
                type="button"
                size="sm"
                variant={selectedMfId === mf.id ? 'primary' : 'ghost'}
                onClick={() => onSelectMf(mf.id)}
                className="justify-center"
              >
                {mf.id}
              </Button>
            ))}
          </div>
        </Field>

        <Field label="Assembly / machining line">
          <Select value={selectedLineId} onChange={(e) => onSelectLine(e.target.value)}>
            {lines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-muted px-1">
            <span>Machines on line ({stations.length})</span>
            <span>Click to configure</span>
          </div>

          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {stations.length === 0 ? (
              <EmptyState
                title="No machines on this line"
                body='Click "Add machine" above to add a station.'
              />
            ) : (
              stations.map((st) => {
                const isSelected = selectedStationId === st.id;
                const totalChecks = (st.machineCheckpoints?.length || 0) + (st.pokayokeCheckpoints?.length || 0);

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStation(st.id)}
                    className={`w-full p-3 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-brand-tint border-brand'
                        : 'bg-surface border-line hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-md flex items-center justify-center font-code font-semibold text-sm shrink-0 ${
                          isSelected
                            ? 'bg-brand text-white'
                            : 'bg-sunken text-ink border border-line'
                        }`}
                      >
                        {st.number}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-ink text-sm truncate">{st.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-ink-muted">
                          <span className="tabular-nums">{totalChecks} checkpoints</span>
                          <span>·</span>
                          <span className="font-code text-ink-muted">{st.id}</span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-brand' : 'text-ink-faint'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
