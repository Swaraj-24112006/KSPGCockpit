import React from 'react';
import { Wrench } from 'lucide-react';
import { Badge, Banner, Card, Stat } from '../../../../ui';
import { Station, MachineCheckpoint, PokayokeCheckpoint } from '../../types';

interface MasterPortalBannerProps {
  activeStation?: Station;
  machineCheckpoints: MachineCheckpoint[];
  pokayokeCheckpoints: PokayokeCheckpoint[];
  saveStatus: 'idle' | 'success' | 'error';
  saveMessage: string;
}

export const MasterPortalBanner: React.FC<MasterPortalBannerProps> = ({
  activeStation,
  machineCheckpoints,
  pokayokeCheckpoints,
  saveStatus,
  saveMessage,
}) => {
  const referenceCount =
    machineCheckpoints.filter((c) => c.referencePhotoUrl).length +
    pokayokeCheckpoints.filter((c) => c.referencePhotoUrl).length;

  return (
    <>
      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Badge tone="info">
              <Wrench className="w-3.5 h-3.5" />
              <span>TPM shopfloor master portal</span>
            </Badge>
            <h2 className="text-xl font-semibold text-ink">
              Machine checklist configurator
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <Stat
              label="Active machine"
              value={activeStation ? `St. ${activeStation.number}` : 'None'}
            />
            <Stat
              label="MinIO reference standards"
              value={`${referenceCount} standards`}
              tone={referenceCount > 0 ? 'ok' : 'neutral'}
            />
          </div>
        </div>
      </Card>

      {saveStatus === 'success' && (
        <Banner tone="ok">{saveMessage}</Banner>
      )}
      {saveStatus === 'error' && (
        <Banner tone="danger">{saveMessage}</Banner>
      )}
    </>
  );
};
