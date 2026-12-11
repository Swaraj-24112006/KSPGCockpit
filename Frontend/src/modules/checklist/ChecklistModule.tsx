import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, LogOut, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
import { getUserChecklistRole, getChecklistRoleBadge, hasModuleAccess } from '../../lib/rbac';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { PageHeader } from '../../ui';
import { Minifactory, Station } from './types';
import { INITIAL_MINIFACTORIES } from './data/initialData';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { OperatorChecklist } from './components/OperatorChecklist';
import { CoordinatorAdmin } from './components/CoordinatorAdmin';
import { MasterPortal } from './components/MasterPortal';
import { requestCurrentLocation } from './utils/geolocation';

// ─── Props contract from MODULE_INTEGRATION_SPEC.md ───────────────
export interface ChecklistModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

// ─── Checklist Backend URL (port 8001) ────────────────────────────
const BACKEND_URL = import.meta.env.VITE_CHECKLIST_API_URL || '/api/v1/checklist';

export default function ChecklistModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: ChecklistModuleProps) {
  // Determine user's checklist role & restrictions
  const checklistRole = getUserChecklistRole(currentUser);
  if (!hasModuleAccess(currentUser, 'checklist') || checklistRole === 'none') {
    return (
      <AccessDeniedModal
        isOpen={true}
        moduleName="Checklist Daily Work Management"
        onClose={onBackToLanding}
        onBackToDashboard={onBackToLanding}
      />
    );
  }
  const roleBadge = getChecklistRoleBadge(checklistRole);
  // Operators are restricted exclusively to 'operator' (Fill Checklist) view unless they are superadmin
  const isOperator = checklistRole === 'operator' && !currentUser?.is_superadmin;

  // Load initial minifactories from localStorage or default
  const [minifactories, setMinifactories] = useState<Minifactory[]>(() => {
    try {
      const saved = localStorage.getItem('tpm_minifactories_data_v4');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse cached minifactories:', e);
    }
    return INITIAL_MINIFACTORIES;
  });

  const [currentView, setCurrentView] = useState<'dashboard' | 'operator' | 'admin' | 'master'>(
    () => (isOperator ? 'operator' : 'master')
  );
  const [selectedMinifactoryId, setSelectedMinifactoryId] = useState<string>('MF2');
  const [backendStatus, setBackendStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');

  // Guard: if current user is an operator, ensure they remain locked to operator view
  useEffect(() => {
    if (isOperator && currentView !== 'operator') {
      setCurrentView('operator');
    }
  }, [isOperator, currentView]);

  const [gpsStatus, setGpsStatus] = useState({
    latitude: 18.52043,
    longitude: 73.85674,
    isWithinGeofence: true,
  });

  const [toastMessage, setToastMessage] = useState<{
    title: string;
    description: string;
    type: 'success' | 'alert';
  } | null>(null);

  // Save minifactories to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('tpm_minifactories_data_v4', JSON.stringify(minifactories));
    } catch (e) {
      console.warn('Failed to save minifactories to localStorage:', e);
    }
  }, [minifactories]);

  // Request GPS position on load
  useEffect(() => {
    requestCurrentLocation().then((coords) => {
      setGpsStatus({
        latitude: coords.latitude,
        longitude: coords.longitude,
        isWithinGeofence: coords.isWithinGeofence,
      });
    });
  }, []);

  // ─── Backend Health & Plant Structure Check ──────────────────────
  const checkBackendHealth = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        setBackendStatus('connected');
      } else {
        setBackendStatus('disconnected');
      }
    } catch {
      setBackendStatus('disconnected');
    }
  }, []);

  // Fetch dynamic plant structure from backend once on initial load
  const loadPlantStructure = useCallback(async () => {
    try {
      const structRes = await fetch(`${BACKEND_URL}/master/structure`);
      if (structRes.ok) {
        const structData = await structRes.json();
        if (structData.minifactories && structData.minifactories.length > 0) {
          const hasStations = structData.minifactories.some((m: any) =>
            m.lines?.some((l: any) => l.stations && l.stations.length > 0)
          );
          if (hasStations) {
            setMinifactories(structData.minifactories);
          }
        }
      }
    } catch {
      // Keep local state
    }
  }, []);

  useEffect(() => {
    checkBackendHealth();
    loadPlantStructure();
    // Re-check backend health status every 30 seconds (ping only)
    const interval = setInterval(checkBackendHealth, 30000);
    return () => clearInterval(interval);
  }, [checkBackendHealth, loadPlantStructure]);

  // ─── Backend Sync on Submission ──────────────────────────────────
  const syncSubmissionToBackend = async (submission: any) => {
    if (backendStatus !== 'connected') return;

    try {
      const res = await fetch(`${BACKEND_URL}/checklists/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submission),
      });

      if (res.ok) {
        const result = await res.json();
        console.log(`✓ Synced to backend: ${result.submissionId} (${result.photosUploaded} photos uploaded)`);
      }
    } catch (err) {
      console.warn('Backend sync failed (will retry later):', err);
    }
  };

  // Update a station when an operator submits a checklist
  const handleStationSubmitSuccess = (updatedStation: Station, submissionHash: string) => {
    setMinifactories((prev) =>
      prev.map((mf) => {
        if (mf.id === updatedStation.minifactoryId) {
          return {
            ...mf,
            lines: mf.lines.map((l) => {
              if (l.id === updatedStation.lineId) {
                return {
                  ...l,
                  stations: l.stations.map((st) => (st.id === updatedStation.id ? updatedStation : st)),
                };
              }
              return l;
            }),
          };
        }
        return mf;
      })
    );

    // Sync submission to backend (non-blocking)
    const submissionPayload = {
      minifactoryId: updatedStation.minifactoryId,
      lineId: updatedStation.lineId,
      stationId: updatedStation.id,
      stationNumber: updatedStation.number,
      lineName: updatedStation.lineName,
      operatorName: updatedStation.operatorName || '',
      operatorId: updatedStation.operatorId || '',
      shift: updatedStation.shift,
      completedAt: updatedStation.lastSubmittedAt || new Date().toISOString(),
      timeTakenSeconds: 0,
      location: gpsStatus,
      machineCheckpoints: updatedStation.machineCheckpoints,
      pokayokeCheckpoints: updatedStation.pokayokeCheckpoints,
      deviations: updatedStation.deviations,
      overallStatus: updatedStation.status === 'DEVIATION_STOPPED' ? 'DEVIATION' : 'OK',
      verificationHash: submissionHash,
      isAuthentic: !updatedStation.isFlaggedForFalsification,
    };

    syncSubmissionToBackend(submissionPayload);

    // Show Toast
    setToastMessage({
      title: updatedStation.status === 'DEVIATION_STOPPED' ? 'Station Stopped (Deviation Logged)' : 'Checklist Verified & Submitted',
      description: `Station ${updatedStation.number} (${updatedStation.name}) recorded with cryptographic verification stamp ${submissionHash}.`,
      type: updatedStation.status === 'DEVIATION_STOPPED' ? 'alert' : 'success',
    });

    // Auto-switch to dashboard view after 2.5 seconds to see live update (only for non-operators)
    if (!isOperator) {
      setTimeout(() => {
        setCurrentView('dashboard');
      }, 2500);
    }
  };

  const [selectedStationNav, setSelectedStationNav] = useState<{
    lineId?: string;
    stationId?: string;
  }>({});

  const handleNavigateToChecklist = (minifactoryId: string, lineId: string, stationId: string) => {
    setSelectedMinifactoryId(minifactoryId);
    setSelectedStationNav({ lineId, stationId });
    setCurrentView('operator');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Cockpit Integration Header (dark, matches Landing Page) ── */}
      <header className="h-14 border-b border-[#F2F2F2]/10 bg-[#191B40] px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToLanding}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0E1626] border border-[#F2F2F2]/15 text-xs font-mono font-bold text-[#F2F2F2] hover:bg-[#4C7FFF] hover:border-[#4C7FFF] transition cursor-pointer"
            title="Return to Daily Work Management Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>BACK TO DWM DASHBOARD</span>
          </button>
          <h1 className="text-base font-black tracking-tight text-[#F2F2F2]">
            Daily Work Management — Checklist
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Checklist Role Badge */}
          {checklistRole !== 'none' && checklistRole !== 'superadmin' && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${checklistRole === 'coordinator'
                  ? 'bg-violet-950/70 text-violet-300 border-violet-500/40'
                  : 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                }`}
              title={roleBadge.description}
            >
              {roleBadge.label}
            </span>
          )}

          {/* Superadmin Indicator / Shortcut */}
          {currentUser?.is_superadmin && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-950/70 text-rose-300 border border-rose-500/40">
              SuperAdmin Master
            </span>
          )}

          {onNavigateToSuperadmin && currentUser?.is_superadmin && (
            <button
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
            onClick={onLogout}
            className="p-2 text-rose-300 hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Original Checklist UI (kept exactly as-is, light theme) ── */}
      <div className="flex-1 bg-slate-100 text-slate-900 font-sans antialiased selection:bg-sky-600 selection:text-white flex flex-col">
        {/* Navbar */}
        <Navbar
          currentView={currentView}
          onViewChange={setCurrentView}
          selectedMinifactoryId={selectedMinifactoryId}
          onMinifactoryChange={setSelectedMinifactoryId}
          minifactories={minifactories.map((m) => ({ id: m.id, name: m.name }))}
          gpsStatus={gpsStatus}
          backendStatus={backendStatus}
          userRole={checklistRole || undefined}
          isOperator={isOperator}
        />

        {/* Main Content Area */}
        <main className="flex-1 py-4 sm:py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
            <PageHeader
              title="Machine Checklists"
            />
          </div>
          {currentView === 'dashboard' ? (
            <Dashboard
              minifactories={minifactories}
              selectedMinifactoryId={selectedMinifactoryId}
              onMinifactoryChange={setSelectedMinifactoryId}
              onNavigateToChecklist={handleNavigateToChecklist}
            />
          ) : currentView === 'admin' ? (
            <CoordinatorAdmin
              minifactories={minifactories}
              selectedMinifactoryId={selectedMinifactoryId}
            />
          ) : currentView === 'master' ? (
            <MasterPortal
              minifactories={minifactories}
              onPlantUpdate={setMinifactories}
              selectedMinifactoryId={selectedMinifactoryId}
              onMinifactoryChange={setSelectedMinifactoryId}
            />
          ) : (
            <OperatorChecklist
              minifactories={minifactories}
              selectedMinifactoryId={selectedMinifactoryId}
              onMinifactoryChange={setSelectedMinifactoryId}
              onSubmitSuccess={handleStationSubmitSuccess}
              initialLineId={selectedStationNav.lineId}
              initialStationId={selectedStationNav.stationId}
            />
          )}
        </main>

        {/* Toast Notification Popup */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in slide-in-from-bottom-5 duration-300">
            <div
              className={`p-4 rounded-2xl shadow-xl border flex items-start justify-between gap-3 backdrop-blur-md ${toastMessage.type === 'alert'
                  ? 'bg-rose-50/95 border-rose-200 text-slate-900'
                  : 'bg-emerald-50/95 border-emerald-200 text-slate-900'
                }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${toastMessage.type === 'alert' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
                    }`}
                >
                  {toastMessage.type === 'alert' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{toastMessage.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{toastMessage.description}</p>
                </div>
              </div>
              <button
                onClick={() => setToastMessage(null)}
                className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
