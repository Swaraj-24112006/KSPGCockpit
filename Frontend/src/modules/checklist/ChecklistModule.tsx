import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Compass, CheckCircle2, AlertTriangle, Menu, ShieldAlert, X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { AuthUser } from '../../lib/auth';
import { getUserChecklistRole, getChecklistRoleBadge, hasModuleAccess } from '../../lib/rbac';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { Badge, Button, Card, PageHeader } from '../../ui';
import { Minifactory, Station } from './types';
import { INITIAL_MINIFACTORIES } from './data/initialData';
import { ChecklistSidebar } from './components/ChecklistSidebar';
import { Dashboard } from './components/Dashboard';
import { OperatorChecklist } from './components/OperatorChecklist';
import { CoordinatorAdmin } from './components/CoordinatorAdmin';
import { MasterPortal } from './components/MasterPortal';
import { requestCurrentLocation } from './utils/geolocation';

export interface ChecklistModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

const BACKEND_URL = import.meta.env.VITE_CHECKLIST_API_URL || '/api/v1/checklist';

export default function ChecklistModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: ChecklistModuleProps) {
  const navigate = useNavigate();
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
  const isOperator = checklistRole === 'operator' && !currentUser?.is_superadmin;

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedMinifactoryId, setSelectedMinifactoryId] = useState<string>('MF2');
  const [backendStatus, setBackendStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');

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

  useEffect(() => {
    try {
      localStorage.setItem('tpm_minifactories_data_v4', JSON.stringify(minifactories));
    } catch (e) {
      console.warn('Failed to save minifactories to localStorage:', e);
    }
  }, [minifactories]);

  useEffect(() => {
    requestCurrentLocation().then((coords) => {
      setGpsStatus({
        latitude: coords.latitude,
        longitude: coords.longitude,
        isWithinGeofence: coords.isWithinGeofence,
      });
    });
  }, []);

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
    const interval = setInterval(checkBackendHealth, 30000);
    return () => clearInterval(interval);
  }, [checkBackendHealth, loadPlantStructure]);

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
        console.log(`Synced to backend: ${result.submissionId} (${result.photosUploaded} photos uploaded)`);
      }
    } catch (err) {
      console.warn('Backend sync failed (will retry later):', err);
    }
  };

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

    setToastMessage({
      title: updatedStation.status === 'DEVIATION_STOPPED' ? 'Station stopped (deviation logged)' : 'Checklist verified and submitted',
      description: `Station ${updatedStation.number} (${updatedStation.name}) recorded with verification stamp ${submissionHash}.`,
      type: updatedStation.status === 'DEVIATION_STOPPED' ? 'alert' : 'success',
    });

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

  const isSuperadmin = Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <ChecklistSidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        selectedMinifactoryId={selectedMinifactoryId}
        onMinifactoryChange={setSelectedMinifactoryId}
        minifactories={minifactories.map((m) => ({ id: m.id, name: m.name }))}
        gpsStatus={gpsStatus}
        backendStatus={backendStatus}
        isOperator={isOperator}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onLogout={onLogout}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-canvas text-ink">
        <header
          data-theme="control-room"
          className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-40 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={Compass}
              onClick={() => navigate('/')}
            >
              Go to cockpit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={onBackToLanding}
            >
              DWM dashboard
            </Button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge tone="info" title={roleBadge.description}>
              {checklistRole === 'superadmin' ? 'Super Administrator' : roleBadge.label}
            </Badge>

            {onNavigateToSuperadmin && isSuperadmin && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={ShieldAlert}
                onClick={onNavigateToSuperadmin}
              >
                SuperAdmin
              </Button>
            )}
          </div>
        </header>

        <div className="md:hidden px-4 pt-2 print:hidden">
          <Button variant="secondary" size="sm" icon={Menu} onClick={() => setMobileOpen(true)}>
            Menu
          </Button>
        </div>

        <main className="flex-1 py-4 sm:py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
            <PageHeader
              title="Machine checklists"
              description="Operator verification checklists, Pokayoke controls, and shift deviation logs."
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

        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 max-w-md w-full px-4 sm:px-0">
            <Card
              padding="md"
              stripe={toastMessage.type === 'alert' ? 'danger' : 'ok'}
              className="shadow-overlay flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-md shrink-0 ${
                    toastMessage.type === 'alert'
                      ? 'bg-danger-tint text-danger-ink'
                      : 'bg-ok-tint text-ok-ink'
                  }`}
                >
                  {toastMessage.type === 'alert' ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-ink">{toastMessage.title}</h4>
                  <p className="text-xs text-ink-muted mt-1">{toastMessage.description}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={X}
                onClick={() => setToastMessage(null)}
                aria-label="Dismiss notification"
              />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
