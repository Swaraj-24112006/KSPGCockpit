import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ShieldAlert } from 'lucide-react';
import { Banner, Button, PageHeader } from '../../../ui';
import { SafetyIncident, SafetyRole, UserPersona } from '../types';
import { useSafetyData } from '../hooks/useSafetyData';
import PresentationModeView from './common/PresentationModeView';
import SafetyObservationSubmodule from './safety/SafetyObservationSubmodule';
import SafetyObservationForm from './safety/SafetyObservationForm';
import NearMissSubmodule from './safety/NearMissSubmodule';
import NearMissForm from './safety/NearMissForm';
import AccidentSubmodule from './safety/AccidentSubmodule';
import AccidentDoctorForm from './safety/AccidentDoctorForm';
import SafetyDashboardTab from './safety/SafetyDashboardTab';
import IncidentTimeline from './safety/IncidentTimeline';
import RiskAssessmentMatrix from './safety/RiskAssessmentMatrix';
import SafetyGovernanceCenter from './safety/SafetyGovernanceCenter';
import { buildSafetyPresentationSlides } from './safety/safetyPresentationSlides';

export type SafetyViewType =
  | 'dashboard'
  | 'governance'
  | 'observations'
  | 'raise-observation'
  | 'nearmiss'
  | 'raise-nearmiss'
  | 'accidents'
  | 'raise-accident'
  | 'presentation'
  | 'timeline'
  | 'risk-matrix';

interface SafetyIncidentsProps {
  incidents: SafetyIncident[];
  onAddIncident: (data: Partial<SafetyIncident>) => void;
  onUpdateIncident: (id: string, data: Partial<SafetyIncident>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
  persona?: UserPersona;
  setPersona?: (p: UserPersona) => void;
  safetyRole?: SafetyRole;
  isSuperadmin?: boolean;
  currentUsername?: string;
  isModuleCoordinator?: boolean;
  activeView?: SafetyViewType;
  setActiveView?: (view: SafetyViewType) => void;
}

export default function SafetyIncidents({
  incidents,
  onUpdateIncident,
  initialAction,
  onClearInitialAction,
  persona = 'coordinator',
  setPersona,
  safetyRole = 'coordinator',
  isSuperadmin = false,
  currentUsername = '',
  isModuleCoordinator = false,
  activeView: propActiveView,
  setActiveView: propSetActiveView,
}: SafetyIncidentsProps) {
  const [internalActiveView, setInternalActiveView] = useState<SafetyViewType>('dashboard');
  const activeView = propActiveView !== undefined ? propActiveView : internalActiveView;
  const setActiveView = propSetActiveView || setInternalActiveView;

  const normalizeToSafetyRole = (val?: string): SafetyRole => {
    if (val === 'initiator' || val === 'operator') return 'initiator';
    if (val === 'committee') return 'committee';
    if (val === 'medical_officer' || val === 'doctor') return 'medical_officer';
    return 'coordinator';
  };

  const [activeRole, setActiveRole] = useState<SafetyRole>(() => normalizeToSafetyRole(safetyRole || persona));

  useEffect(() => {
    setActiveRole(normalizeToSafetyRole(safetyRole || persona));
  }, [safetyRole, persona, isModuleCoordinator]);

  const data = useSafetyData(activeRole, currentUsername, (v) => setActiveView(v));

  useEffect(() => {
    if (!initialAction) return;
    if (initialAction === 'dashboard') setActiveView('dashboard');
    else if (initialAction === 'governance') setActiveView('governance');
    else if (initialAction === 'observations' || initialAction === 'report-hazard') setActiveView('observations');
    else if (initialAction === 'raise-observation') setActiveView('raise-observation');
    else if (initialAction === 'nearmiss') setActiveView('nearmiss');
    else if (initialAction === 'raise-nearmiss') setActiveView('raise-nearmiss');
    else if (initialAction === 'accidents' || initialAction === 'investigation') {
      setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents');
    } else if (initialAction === 'raise-accident') {
      setActiveView(activeRole === 'medical_officer' ? 'raise-accident' : activeRole === 'initiator' ? 'dashboard' : 'accidents');
    } else if (initialAction === 'presentation') setActiveView('presentation');
    else if (initialAction === 'timeline' || initialAction === 'incident-timeline') setActiveView('timeline');
    else if (initialAction === 'risk-matrix') setActiveView('risk-matrix');

    if (onClearInitialAction) onClearInitialAction();
  }, [initialAction, onClearInitialAction]);

  const presentationSlides = useMemo(
    () => buildSafetyPresentationSlides(data.observations, data.nearMisses, data.accidents),
    [data.observations, data.nearMisses, data.accidents]
  );

  const currentViewTitle = useMemo(() => {
    switch (activeView) {
      case 'dashboard':
        return 'Safety dashboard';
      case 'governance':
        return 'Review queue & drafts';
      case 'observations':
        return 'Safety observation register';
      case 'raise-observation':
        return 'Raise safety observation';
      case 'nearmiss':
        return 'Near-miss register';
      case 'raise-nearmiss':
        return 'Raise near-miss report';
      case 'accidents':
        return 'Accident reports register';
      case 'raise-accident':
        return 'Raise accident report (Medical Officer)';
      case 'presentation':
        return 'Presentation board';
      case 'timeline':
        return 'Incident timeline';
      case 'risk-matrix':
        return 'Risk assessment matrix';
      default:
        return 'Safety desk';
    }
  }, [activeView]);

  return (
    <div className="space-y-6 px-4 sm:px-6 lg:px-8 pt-4 pb-8">
      <PageHeader
        title={currentViewTitle}
        description="Safety observations, near-miss reports, accident records, and 5x5 risk matrix."
        actions={
          activeView === 'raise-observation' || activeView === 'raise-nearmiss' || activeView === 'raise-accident' ? (
            <Button
              size="sm"
              variant="secondary"
              icon={ChevronLeft}
              onClick={() => {
                if (activeView === 'raise-observation') setActiveView('observations');
                else if (activeView === 'raise-nearmiss') setActiveView('nearmiss');
                else if (activeView === 'raise-accident') setActiveView('accidents');
              }}
            >
              Back to register
            </Button>
          ) : undefined
        }
      />

      {activeView === 'dashboard' && (
        <SafetyDashboardTab
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          onNavigateSubmodule={(tab) => {
            if (tab === 'observations') setActiveView('observations');
            else if (tab === 'nearmiss') setActiveView('nearmiss');
            else if (tab === 'accidents' && activeRole !== 'initiator') setActiveView('accidents');
            else if (tab === 'timeline') setActiveView('timeline');
            else if (tab === 'risk-matrix') setActiveView('risk-matrix');
            else if (tab === 'dashboard') setActiveView('dashboard');
          }}
        />
      )}

      {activeView === 'governance' && (
        <SafetyGovernanceCenter
          safetyRole={activeRole}
          currentUsername={currentUsername}
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={data.accidents}
          policy={data.policy}
          notifications={data.notifications}
          auditLogs={data.auditLogs}
          onRefreshAll={data.fetchSafetySubmodules}
          onSubmitDraft={data.handleSubmitDraft}
          onDeleteDraft={data.handleDeleteDraft}
          onCastCommitteeDecision={data.handleCastCommitteeDecision}
          onUpdatePolicy={data.handleUpdatePolicy}
          onAssignReviewers={data.handleAssignReviewers}
          onRequestClarification={data.handleRequestClarification}
          onRespondClarification={data.handleRespondClarification}
          onReopenRecord={data.handleReopenRecord}
          onCloseRecord={data.handleCloseRecord}
          onMarkNotificationsRead={data.handleMarkNotificationsRead}
          onLoadAuditLogs={data.handleLoadAuditLogs}
          onRaiseAccident={activeRole === 'medical_officer' ? () => setActiveView('raise-accident') : undefined}
        />
      )}

      {activeView === 'observations' && (
        <SafetyObservationSubmodule
          observations={data.observations}
          onAddObservation={data.handleAddObservation}
          onUpdateObservation={data.handleUpdateObservation}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-observation')}
        />
      )}

      {activeView === 'raise-observation' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <SafetyObservationForm
            onAddObservation={data.handleAddObservation}
            onCancel={() => setActiveView('observations')}
            onSuccess={() => setActiveView('observations')}
            isCoordinatorRole={activeRole === 'coordinator'}
          />
        ) : (
          <Banner tone="warn" title="Restricted action">
            Only safety initiators and the safety coordinator can raise new safety observations.
          </Banner>
        )
      )}

      {activeView === 'nearmiss' && (
        <NearMissSubmodule
          nearMisses={data.nearMisses}
          onAddNearMiss={data.handleAddNearMiss}
          onUpdateNearMiss={data.handleUpdateNearMiss}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-nearmiss')}
        />
      )}

      {activeView === 'raise-nearmiss' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <NearMissForm
            onAddNearMiss={data.handleAddNearMiss}
            onCancel={() => setActiveView('nearmiss')}
            onSuccess={() => setActiveView('nearmiss')}
            isCoordinatorRole={activeRole === 'coordinator'}
          />
        ) : (
          <Banner tone="warn" title="Restricted action">
            Only safety initiators and the safety coordinator can log new near-miss reports.
          </Banner>
        )
      )}

      {activeView === 'accidents' && (
        activeRole === 'initiator' ? (
          <Banner tone="warn" title="Confidential medical records restricted">
            Accident and medical records are accessible only to the Medical Officer, Review Committee, and Safety Coordinator.
          </Banner>
        ) : (
          <AccidentSubmodule
            accidents={data.accidents}
            onAddAccident={data.handleAddAccident}
            onUpdateAccident={data.handleUpdateAccident}
            isCoordinatorRole={activeRole === 'coordinator'}
            isDoctorRole={activeRole === 'medical_officer'}
            onNavigateRaise={() => {
              if (activeRole === 'medical_officer') setActiveView('raise-accident');
            }}
          />
        )
      )}

      {activeView === 'raise-accident' && (
        activeRole === 'medical_officer' ? (
          <AccidentDoctorForm
            onAddAccident={data.handleAddAccident}
            onCancel={() => setActiveView('accidents')}
            onSuccess={() => setActiveView('accidents')}
          />
        ) : (
          <Banner tone="warn" title="Restricted to Medical Officer">
            <div className="space-y-3">
              <p>Only the Medical Officer (OHC) can create and submit accident and medical reports.</p>
              <Button size="sm" variant="secondary" onClick={() => setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents')}>
                Return to register
              </Button>
            </div>
          </Banner>
        )
      )}

      {activeView === 'presentation' && (
        <PresentationModeView
          moduleName="EHS Safety Executive Board"
          moduleIcon={<ShieldAlert className="w-5 h-5 text-warn" />}
          slides={presentationSlides}
          onExit={() => setActiveView('dashboard')}
        />
      )}

      {activeView === 'timeline' && (
        <IncidentTimeline
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          incidents={incidents}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}

      {activeView === 'risk-matrix' && (
        <RiskAssessmentMatrix
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          incidents={incidents}
          onUpdateObservation={data.handleUpdateObservation}
          onUpdateNearMiss={data.handleUpdateNearMiss}
          onUpdateAccident={data.handleUpdateAccident}
          onUpdateIncident={onUpdateIncident}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}
    </div>
  );
}
