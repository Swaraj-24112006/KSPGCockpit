import React, { useState, useEffect } from 'react';
import { TraceabilityProvider, useTraceability } from './context/TraceabilityContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Sidebar } from './components/Sidebar';
import { Actor1Packaging } from './components/Actor1Packaging';
import { Actor2Dispatch } from './components/Actor2Dispatch';
import { Actor3SisterConcern } from './components/Actor3SisterConcern';
import { Actor4QA } from './components/Actor4QA';
import { Dashboard } from './components/Dashboard';
import { MasterDataModal } from './components/MasterDataModal';
import { MobileScannerTerminal } from './components/MobileScannerTerminal';
import { DatalogicScannerProvider, useDatalogicScanner } from './context/DatalogicScannerContext';
import { DatalogicGreenSpotIndicator } from './components/DatalogicGreenSpotIndicator';
import { DatalogicScannerDiagnosticsModal } from './components/DatalogicScannerDiagnosticsModal';
import { ActiveActor } from './types';
import { Button, PageHeader } from '../../ui';
import { cx } from '../../lib/cx';
import {
  Database,
  Menu,
  Smartphone,
} from 'lucide-react';

export interface FordTraceabilityModuleProps {
  apiBaseUrl?: string;
  embedded?: boolean;
  showSidebar?: boolean;
  initialActor?: ActiveActor;
  onActorChange?: (actor: ActiveActor) => void;
  defaultLanguage?: 'en' | 'de';
  onLogout?: () => void;
  className?: string;
}

interface MainContentProps {
  showSidebar: boolean;
  embedded: boolean;
  onActorChange?: (actor: ActiveActor) => void;
  onLogout?: () => void;
  className?: string;
}

const MainContent: React.FC<MainContentProps> = ({
  showSidebar,
  embedded,
  onActorChange,
  onLogout,
  className = ''
}) => {
  const { activeActor } = useTraceability();
  const { t } = useLanguage();
  const { setIsDiagnosticsOpen, isWebSerialConnected } = useDatalogicScanner();
  const [isMasterDataOpen, setIsMasterDataOpen] = useState(false);
  const [masterDataTab, setMasterDataTab] = useState<'products' | 'customers' | 'logs'>('products');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isGlobalMobileScannerOpen, setIsGlobalMobileScannerOpen] = useState(false);

  useEffect(() => {
    onActorChange?.(activeActor);
  }, [activeActor, onActorChange]);

  const handleOpenMasterData = (tab: 'products' | 'customers' | 'logs' = 'products') => {
    setMasterDataTab(tab);
    setIsMasterDataOpen(true);
  };

  const activeActorNames = {
    actor1: { name: t.actor1Label, role: t.actor1Role, step: '1' },
    actor2: { name: t.actor2Label, role: t.actor2Role, step: '2' },
    actor3: { name: t.actor3Label, role: t.actor3Role, step: '3' },
    actor4: { name: t.actor4Label, role: t.actor4Role, step: '4' },
    dashboard: { name: 'Dashboard', role: 'KPI Overview', step: '0' },
    master: { name: t.masterDataBtn, role: 'Configuration', step: 'M' }
  };

  const currentStation = activeActorNames[activeActor];

  return (
    <div
      className={cx(
        embedded ? 'min-h-full rounded-lg overflow-hidden border border-line' : 'min-h-screen',
        'bg-canvas text-ink flex antialiased',
        className
      )}
    >
      {showSidebar && (
        <Sidebar
          onOpenMasterData={handleOpenMasterData}
          onOpenMobileTerminal={() => setIsGlobalMobileScannerOpen(true)}
          onOpenDiagnostics={() => setIsDiagnosticsOpen(true)}
          isWebSerialConnected={isWebSerialConnected}
          onLogout={onLogout}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
        />
      )}

      <div className={cx('flex-1 flex flex-col min-w-0 overflow-x-hidden', embedded ? 'min-h-full' : 'min-h-screen')}>
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          {showSidebar && (
            <div className="lg:hidden">
              <Button
                variant="secondary"
                size="sm"
                icon={Menu}
                onClick={() => setIsMobileOpen(true)}
              >
                Menu
              </Button>
            </div>
          )}
          <PageHeader
            title={currentStation.name}
            description={currentStation.role}
            actions={
              <Button variant="secondary" size="sm" icon={Smartphone} onClick={() => setIsGlobalMobileScannerOpen(true)}>
                Open scanner terminal
              </Button>
            }
          />
          {activeActor === 'actor1' && <Actor1Packaging />}
          {activeActor === 'actor2' && <Actor2Dispatch />}
          {activeActor === 'actor3' && <Actor3SisterConcern />}
          {activeActor === 'actor4' && <Actor4QA />}
          {activeActor === 'dashboard' && <Dashboard />}
        </main>

        <footer className="bg-surface border-t border-line py-3 text-xs text-ink-muted mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ok" aria-hidden="true" />
              <span>{t.footerStandard}</span>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <Button variant="ghost" size="sm" icon={Database} onClick={() => setIsMasterDataOpen(true)}>
                {t.masterDataBtn}
              </Button>
              <span className="text-ink-muted">{t.footerStatus}</span>
            </div>
          </div>
        </footer>
      </div>

      <MasterDataModal
        key={masterDataTab}
        isOpen={isMasterDataOpen}
        onClose={() => setIsMasterDataOpen(false)}
        defaultTab={masterDataTab}
      />

      <MobileScannerTerminal
        isOpen={isGlobalMobileScannerOpen}
        onClose={() => setIsGlobalMobileScannerOpen(false)}
        defaultMode={
          activeActor === 'actor1'
            ? 'pack'
            : activeActor === 'actor2'
            ? 'dispatch'
            : activeActor === 'actor3'
            ? 'sister'
            : 'audit'
        }
      />

      <DatalogicGreenSpotIndicator />
      <DatalogicScannerDiagnosticsModal />
    </div>
  );
};

export const FordTraceabilityModule: React.FC<FordTraceabilityModuleProps> = ({
  apiBaseUrl,
  embedded = false,
  showSidebar,
  initialActor = 'actor1',
  onActorChange,
  defaultLanguage = 'en',
  onLogout,
  className
}) => {
  const effectiveShowSidebar = showSidebar !== undefined ? showSidebar : !embedded;

  return (
    <LanguageProvider defaultLanguage={defaultLanguage}>
      <TraceabilityProvider initialActor={initialActor} apiBaseUrl={apiBaseUrl}>
        <DatalogicScannerProvider>
          <MainContent
            showSidebar={effectiveShowSidebar}
            embedded={embedded}
            onActorChange={onActorChange}
            onLogout={onLogout}
            className={className}
          />
        </DatalogicScannerProvider>
      </TraceabilityProvider>
    </LanguageProvider>
  );
};

export default FordTraceabilityModule;
