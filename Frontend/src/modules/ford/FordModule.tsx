import React from 'react';
import { ArrowLeft, LogOut, QrCode } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
import FordTraceabilityModule from './FordTraceabilityModule';

export interface FordModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

const FORD_API_URL =
  import.meta.env.VITE_TRACEABILITY_API_URL ||
  (typeof window !== 'undefined' && window.location?.hostname
    ? `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${window.location.hostname}:8005/api/v1`
    : 'http://localhost:8005/api/v1');

export default function FordModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: FordModuleProps) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Cockpit Integration Header */}
      <header className="h-14 border-b border-[#F2F2F2]/10 bg-[#191B40] px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0E1626] border border-[#F2F2F2]/15 text-xs font-mono font-bold text-[#F2F2F2] hover:bg-[#4C7FFF] hover:border-[#4C7FFF] transition cursor-pointer"
            title="Return to KSPG Cockpit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>BACK TO COCKPIT</span>
          </button>
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-sky-400 hidden sm:inline" />
            <h1 className="text-base font-black tracking-tight text-[#F2F2F2]">
              Ford FG Traceability &amp; Dispatch
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {currentUser?.is_superadmin && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-950/70 text-rose-300 border border-rose-500/40 hidden sm:inline">
              SuperAdmin Master
            </span>
          )}

          {onNavigateToSuperadmin && currentUser?.is_superadmin && (
            <button
              type="button"
              onClick={onNavigateToSuperadmin}
              className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-400/30 text-xs font-mono font-medium transition cursor-pointer"
              title="Return to SuperAdmin Control Center"
            >
              SuperAdmin
            </button>
          )}

          <span className="text-xs font-mono text-[#F2F2F2]/60 hidden sm:inline">
            {currentUser?.full_name || currentUser?.username}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="p-2 text-rose-300 hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Ford Traceability Module Workspace */}
      <div className="flex-1 flex flex-col min-h-0">
        <FordTraceabilityModule
          embedded={true}
          showSidebar={true}
          apiBaseUrl={FORD_API_URL}
          className="flex-1 !rounded-none !border-0"
        />
      </div>
    </div>
  );
}
