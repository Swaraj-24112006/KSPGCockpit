import React, { useState } from 'react';
import { ArrowLeft, LogOut, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { Banner, Button, Card, Spinner } from '../../ui';
import { NcmHeader } from './components/NcmHeader';
import { NcmSidebar } from './components/NcmSidebar';
import { NotificationDrawer } from './components/NotificationDrawer';
import { NcmApiProvider, useNcmApi } from './context/NcmApiContext';
import type { NcmModuleProps, NcmTabId } from './types';
import { CftWorkflowView } from './views/CftWorkflowView';
import { DashboardView } from './views/DashboardView';
import { DocumentationView } from './views/DocumentationView';
import { ExitGateScannerView } from './views/ExitGateScannerView';
import { InwardScannerView } from './views/InwardScannerView';
import { MaterialMasterView } from './views/MaterialMasterView';
import { QualitySignOffView } from './views/QualitySignOffView';

const VALID_NCM_TABS = new Set<NcmTabId>([
  'dashboard',
  'material_master',
  'inward_scanner',
  'cft_workflow',
  'qa_signoff',
  'exit_gate',
  'documentation',
]);

const NcmShell: React.FC<NcmModuleProps> = ({
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}) => {
  const { loading, meError, refreshAll } = useNcmApi();
  const { tab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();

  const activeTab: NcmTabId =
    tab && VALID_NCM_TABS.has(tab as NcmTabId)
      ? (tab as NcmTabId)
      : 'dashboard';

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedNcrNumber, setSelectedNcrNumber] = useState<string | null>(null);

  const setActiveTab = (nextTab: NcmTabId) => {
    navigate(nextTab === 'dashboard' ? '/ncm' : `/ncm/${nextTab}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3 p-6">
        <Spinner size="lg" />
        <span className="text-sm font-medium text-ink-muted">
          Connecting to KSPG NCM service...
        </span>
      </div>
    );
  }

  if (meError) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <Card stripe="danger" className="max-w-md w-full space-y-4">
          <Banner tone="danger" title="NCM access unavailable">
            {meError}
          </Banner>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              icon={RefreshCw}
              onClick={() => void refreshAll()}
            >
              Retry
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={ArrowLeft}
              onClick={onBackToLanding}
            >
              Go to cockpit
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={LogOut}
              onClick={onLogout}
            >
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleOpenNcrFromNotification = (ncrId: string) => {
    setSelectedNcrNumber(ncrId);
    setActiveTab('cft_workflow');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <NcmHeader
        onBackToLanding={onBackToLanding}
        onNavigateToSuperadmin={onNavigateToSuperadmin}
        onOpenNotifications={() => setDrawerOpen(true)}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
      />

      <div className="flex flex-1 min-h-0">
        <NcmSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          setMobileOpen={setMobileSidebarOpen}
          onLogout={onLogout}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-canvas text-ink">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <DashboardView
                onSelectNcr={setSelectedNcrNumber}
                onNavigateTab={setActiveTab}
              />
            )}
            {activeTab === 'material_master' && <MaterialMasterView />}
            {activeTab === 'inward_scanner' && (
              <InwardScannerView
                onOpenNcr={(ncr) => {
                  setSelectedNcrNumber(ncr);
                  setActiveTab('cft_workflow');
                }}
              />
            )}
            {activeTab === 'cft_workflow' && (
              <CftWorkflowView
                selectedNcrNumber={selectedNcrNumber}
                onSelectNcr={setSelectedNcrNumber}
                onProceedToSignoff={() => setActiveTab('qa_signoff')}
              />
            )}
            {activeTab === 'qa_signoff' && (
              <QualitySignOffView
                selectedNcrNumber={selectedNcrNumber}
                onSelectNcr={setSelectedNcrNumber}
              />
            )}
            {activeTab === 'exit_gate' && <ExitGateScannerView />}
            {activeTab === 'documentation' && (
              <DocumentationView
                selectedNcrNumber={selectedNcrNumber}
                onSelectNcr={setSelectedNcrNumber}
              />
            )}
          </div>
        </main>
      </div>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectNcr={handleOpenNcrFromNotification}
      />
    </div>
  );
};

export const NcmModule: React.FC<NcmModuleProps> = (props) => (
  <NcmApiProvider currentUser={props.currentUser}>
    <NcmShell {...props} />
  </NcmApiProvider>
);

export type { NcmModuleProps } from './types';
export default NcmModule;
