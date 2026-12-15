import React, { useState } from 'react';
import {
  Factory,
  AlertTriangle,
  Camera,
  Eye,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Badge, Button, Card, Select, Stat, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { Minifactory, Station, DeviationLog } from '../types';
import { AuditDetailModal } from './AuditDetailModal';
import { getCurrentShift } from '../utils/geolocation';

interface DashboardProps {
  minifactories: Minifactory[];
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
  onNavigateToChecklist: (minifactoryId: string, lineId: string, stationId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  minifactories,
  selectedMinifactoryId,
  onMinifactoryChange,
  onNavigateToChecklist,
}) => {
  const currentMf = minifactories.find((m) => m.id === selectedMinifactoryId) || minifactories[1] || minifactories[0];
  const lines = currentMf.lines || [];

  const [selectedLineId, setSelectedLineId] = useState<string>(lines[0]?.id || 'MF2-LINE2');
  const [selectedShift, setSelectedShift] = useState<string>('All Shifts');
  const [activeAuditStation, setActiveAuditStation] = useState<Station | null>(null);

  const currentLine = lines.find((l) => l.id === selectedLineId) || lines[0];
  const stations = currentLine?.stations || [];

  const totalStations = stations.length;
  const completedStations = stations.filter((s) => s.status === 'COMPLETED').length;
  const stoppedStations = stations.filter((s) => s.status === 'DEVIATION_STOPPED').length;
  const completionPercentage = totalStations > 0 ? Math.round((completedStations / totalStations) * 100) : 0;

  const totalPhotos = stations.reduce(
    (acc, s) =>
      acc +
      s.machineCheckpoints.reduce((m, c) => m + c.photos.length, 0) +
      s.pokayokeCheckpoints.reduce((p, k) => p + k.photos.length, 0),
    0
  );

  const allDeviations: DeviationLog[] = minifactories.flatMap((m) =>
    m.lines.flatMap((l) => l.stations.flatMap((s) => s.deviations || []))
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Shift completion"
          value={`${completedStations} / ${totalStations} stations`}
          tone={completionPercentage >= 90 ? 'ok' : 'neutral'}
          hint={`${completionPercentage}% verified on time`}
        />
        <Stat
          label="Deviations and station stops"
          value={`${stoppedStations} active stops`}
          tone={stoppedStations > 0 ? 'danger' : 'ok'}
          hint={stoppedStations > 0 ? 'Station action required' : 'All lines operating normally'}
        />
        <Stat
          label="Authentic camera evidence"
          value={`${totalPhotos} photos`}
          tone="neutral"
          hint="Watermarked and geotagged"
        />
        <Stat
          label="Active manufacturing shift"
          value={getCurrentShift().split(' ')[0]}
          tone="neutral"
          hint="3-shift rotational monitoring active"
        />
      </div>

      <Card padding="md" className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {minifactories.map((mf) => (
            <Button
              key={mf.id}
              type="button"
              size="sm"
              variant={selectedMinifactoryId === mf.id ? 'primary' : 'secondary'}
              icon={Factory}
              onClick={() => {
                onMinifactoryChange(mf.id);
                if (mf.lines[0]) setSelectedLineId(mf.lines[0].id);
              }}
            >
              {mf.name}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex-1 md:w-56">
            <Select
              value={selectedLineId}
              onChange={(e) => setSelectedLineId(e.target.value)}
              aria-label="Select production line"
            >
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-44">
            <Select
              value={selectedShift}
              onChange={(e) => setSelectedShift(e.target.value)}
              aria-label="Select shift"
            >
              <option value="All Shifts">All shifts</option>
              <option value="Shift 1">Shift 1 (06:00-14:00)</option>
              <option value="Shift 2">Shift 2 (14:00-22:00)</option>
              <option value="Shift 3">Shift 3 (22:00-06:00)</option>
            </Select>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <h3 className="font-semibold text-ink text-base flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand" />
          <span>Station status matrix — {currentLine.name}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map((st) => {
            const photoCount =
              st.machineCheckpoints.reduce((m, c) => m + c.photos.length, 0) +
              st.pokayokeCheckpoints.reduce((p, k) => p + k.photos.length, 0);
            const cardStripe =
              st.status === 'DEVIATION_STOPPED'
                ? 'danger'
                : st.status === 'COMPLETED'
                  ? 'ok'
                  : 'warn';

            return (
              <Card
                key={st.id}
                padding="md"
                stripe={cardStripe}
                className="flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-9 h-9 rounded-md bg-sunken border border-line flex items-center justify-center font-semibold text-ink text-sm font-code shrink-0">
                        {st.number}
                      </span>
                      <div>
                        <h4 className="font-semibold text-ink text-sm">{st.name}</h4>
                        <p className="text-xs text-ink-muted">{st.lineName}</p>
                      </div>
                    </div>

                    <Badge
                      tone={
                        st.status === 'COMPLETED'
                          ? 'ok'
                          : st.status === 'DEVIATION_STOPPED'
                            ? 'danger'
                            : 'warn'
                      }
                      dot
                    >
                      {st.status === 'COMPLETED'
                        ? 'Completed'
                        : st.status === 'DEVIATION_STOPPED'
                          ? 'Station stopped'
                          : 'In progress'}
                    </Badge>
                  </div>

                  <div className="bg-sunken p-2.5 rounded-md border border-line text-xs space-y-1.5 mt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">Operator:</span>
                      <span className="font-medium text-ink">{st.operatorName || 'Pending'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">Last verified at:</span>
                      <span className="text-brand-ink font-medium tabular-nums">{st.lastSubmittedAt || 'Awaiting entry'}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ink-muted">Direct photos:</span>
                      <span className="text-ink font-medium flex items-center gap-1 tabular-nums">
                        <Camera className="w-3 h-3 text-ink-muted" /> {photoCount} captured
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-line">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Eye}
                    onClick={() => setActiveAuditStation(st)}
                    className="flex-1 justify-center"
                  >
                    View audit sheet
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => onNavigateToChecklist(st.minifactoryId, st.lineId, st.id)}
                  >
                    <span>Fill</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <h3 className="font-semibold text-ink text-base flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger" />
            <span>Reaction plan and countermeasure log (plant-wide)</span>
          </h3>
          <Badge tone="danger" className="tabular-nums">
            {allDeviations.length} deviations recorded
          </Badge>
        </div>

        <Table>
          <thead>
            <tr>
              <Th className="w-12 text-center">S/N</Th>
              <Th className="w-28">Date</Th>
              <Th className="w-48">Location</Th>
              <Th>Problem description</Th>
              <Th className="w-36">Owner</Th>
              <Th>Countermeasure</Th>
              <Th className="w-28">Target date</Th>
              <Th className="text-center w-28">Action status</Th>
            </tr>
          </thead>
          <tbody>
            {allDeviations.length === 0 ? (
              <TableEmpty colSpan={8}>
                No active station deviations reported.
              </TableEmpty>
            ) : (
              allDeviations.map((dev, idx) => (
                <Tr
                  key={dev.id}
                  status={dev.status === 'Open' ? 'danger' : dev.status === 'In Progress' ? 'warn' : 'ok'}
                >
                  <Td className="text-center font-medium text-ink-muted tabular-nums">{idx + 1}</Td>
                  <Td className="text-ink-muted tabular-nums whitespace-nowrap">{dev.date}</Td>
                  <Td className="font-semibold text-brand-ink">{dev.location}</Td>
                  <Td className="font-medium text-ink">{dev.problemDescription}</Td>
                  <Td className="text-ink">{dev.owner}</Td>
                  <Td className="text-ink-muted">{dev.countermeasure}</Td>
                  <Td className="text-ink-muted tabular-nums whitespace-nowrap">{dev.targetDate}</Td>
                  <Td className="text-center">
                    <Badge
                      tone={
                        dev.status === 'Open'
                          ? 'danger'
                          : dev.status === 'In Progress'
                            ? 'warn'
                            : 'ok'
                      }
                    >
                      {dev.status}
                    </Badge>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>

      {activeAuditStation && (
        <AuditDetailModal
          isOpen={true}
          onClose={() => setActiveAuditStation(null)}
          station={activeAuditStation}
        />
      )}
    </div>
  );
};
