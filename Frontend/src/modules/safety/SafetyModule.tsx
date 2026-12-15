import React from 'react';
import { LogIn, ShieldAlert } from 'lucide-react';
import { isAuthenticated, getUser } from '../../lib/auth';
import { RoleCategory, getUserModuleRole } from '../../lib/rbac';
import { Button, Card, EmptyState } from '../../ui';
import SafetyIncidents, { SafetyViewType } from './components/SafetyIncidents';
import { SafetyIncident, SafetyRole, UserPersona } from './types';

interface SafetyModuleProps {
  incidents?: SafetyIncident[];
  onAddIncident?: (incidentData: Partial<SafetyIncident>) => void;
  onUpdateIncident?: (id: string, updatedFields: Partial<SafetyIncident>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
  persona?: UserPersona;
  setPersona?: (p: UserPersona) => void;
  userRole?: RoleCategory;
  activeView?: SafetyViewType;
  setActiveView?: (view: SafetyViewType) => void;
  onNavigateToModule?: (moduleKey: any, subAction?: string) => void;
}

export default function SafetyModule({
  incidents = [],
  onAddIncident = () => {},
  onUpdateIncident = () => {},
  initialAction,
  onClearInitialAction,
  isSidebarHidden,
  onToggleSidebar,
  persona,
  setPersona,
  userRole,
  activeView,
  setActiveView,
}: SafetyModuleProps) {
  if (!isAuthenticated()) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-6" stripe="warn">
          <EmptyState
            title="Authentication required"
            body="Safety observations, near-miss registers, and medical accident reports require an active plant session."
            action={
              <Button variant="primary" icon={LogIn} onClick={() => { window.location.href = '/'; }}>
                Sign in to continue
              </Button>
            }
          />
          <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
            <ShieldAlert className="w-3.5 h-3.5 text-warn" />
            <span>Restricted access</span>
          </div>
        </Card>
      </div>
    );
  }

  const currentUser = getUser();
  const effectiveModuleRole = userRole || getUserModuleRole(currentUser, 'safety');
  const isSuperadmin = Boolean(
    currentUser?.is_superadmin ||
      currentUser?.role_category === 'superadmin' ||
      (currentUser as any)?.isSuperadmin
  );

  const resolvedSafetyRole: SafetyRole = (() => {
    if (
      effectiveModuleRole === 'initiator' ||
      effectiveModuleRole === 'committee' ||
      effectiveModuleRole === 'coordinator' ||
      effectiveModuleRole === 'medical_officer'
    ) {
      return effectiveModuleRole;
    }
    if (isSuperadmin || effectiveModuleRole === 'superadmin' || effectiveModuleRole === 'admin') {
      return 'coordinator';
    }
    return 'initiator';
  })();

  const isModuleCoordinator = resolvedSafetyRole === 'coordinator';
  const effectivePersona: UserPersona = persona || resolvedSafetyRole;

  return (
    <SafetyIncidents
      incidents={incidents}
      onAddIncident={onAddIncident}
      onUpdateIncident={onUpdateIncident}
      initialAction={initialAction}
      onClearInitialAction={onClearInitialAction}
      isSidebarHidden={isSidebarHidden}
      onToggleSidebar={onToggleSidebar}
      persona={effectivePersona}
      setPersona={setPersona}
      safetyRole={resolvedSafetyRole}
      isSuperadmin={isSuperadmin}
      currentUsername={currentUser?.username || ''}
      isModuleCoordinator={isModuleCoordinator}
      activeView={activeView}
      setActiveView={setActiveView}
    />
  );
}

export type { SafetyViewType };
