import React from 'react';
import { CheckCircle2, AlertTriangle, Cpu, Camera, Wrench } from 'lucide-react';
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
  return (
    <>
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-32 -bottom-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold tracking-wide">
              <Wrench className="w-3.5 h-3.5 text-indigo-400" />
              <span>TPM SHOPFLOOR MASTER PORTAL</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Machine Checklist Configurator
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-2xl p-3 px-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400 uppercase font-semibold">Active Machine</div>
                <div className="text-sm font-bold text-white font-mono">
                  {activeStation ? `St. ${activeStation.number}` : 'None'}
                </div>
              </div>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-2xl p-3 px-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-400 uppercase font-semibold">MinIO Evidence</div>
                <div className="text-sm font-bold text-white font-mono">
                  {machineCheckpoints.filter((c) => c.referencePhotoUrl).length +
                    pokayokeCheckpoints.filter((c) => c.referencePhotoUrl).length}{' '}
                  Standards
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {saveStatus === 'success' && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 flex items-center gap-3 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-medium">{saveMessage}</span>
        </div>
      )}
      {saveStatus === 'error' && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-800 flex items-center gap-3 animate-in slide-in-from-top-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="text-sm font-medium">{saveMessage}</span>
        </div>
      )}
    </>
  );
};
