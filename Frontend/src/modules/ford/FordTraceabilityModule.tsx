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
import { Badge, Button, PageHeader } from '../../ui';
import { cx } from '../../lib/cx';
import {
  ArrowRight,
  Info,
  Database,
  Menu,
  ChevronRight,
  Smartphone,
  LayoutDashboard,
  Scan
} from 'lucide-react';

export interface FordTraceabilityModuleProps {
  apiBaseUrl?: string;
  embedded?: boolean;
  showSidebar?: boolean;
  initialActor?: ActiveActor;
  onActorChange?: (actor: ActiveActor) => void;
  defaultLanguage?: 'en' | 'de';
  className?: string;
}

interface MainContentProps {
  showSidebar: boolean;
  embedded: boolean;
  onActorChange?: (actor: ActiveActor) => void;
  className?: string;
}

const MainContent: React.FC<MainContentProps> = ({
  showSidebar,
  embedded,
  onActorChange,
  className = ''
}) => {
  const { activeActor, setActiveActor } = useTraceability();
  const { t, language, setLanguage, isGerman } = useLanguage();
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

  const stepBtnClass = (isActive: boolean) =>
    cx(
      'flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
      isActive ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:bg-sunken hover:text-ink'
    );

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
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
        />
      )}

      <div className={cx('flex-1 flex flex-col min-w-0 overflow-x-hidden', embedded ? 'min-h-full' : 'min-h-screen')}>
        <header
          data-theme="control-room"
          className={cx('bg-canvas text-ink border-b border-line', embedded ? 'relative z-10' : 'sticky top-0 z-30')}
        >
          <div className="px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {showSidebar && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Menu}
                  onClick={() => setIsMobileOpen(true)}
                  className="lg:hidden"
                  aria-label="Open sidebar menu"
                />
              )}

              <div className="flex items-center gap-2 text-xs truncate">
                <span className="text-ink-muted font-medium hidden sm:inline">
                  {isGerman ? 'Automobil Rückverfolgbarkeit' : 'Traceability Hub'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-ink-faint hidden sm:inline" />
                <div className="flex items-center gap-2">
                  <Badge tone="info">{currentStation.step}</Badge>
                  <span className="font-semibold text-ink text-sm truncate">
                    {currentStation.name}
                  </span>
                  <span className="text-ink-muted text-xs hidden md:inline">
                    ({currentStation.role})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                icon={Scan}
                onClick={() => setIsDiagnosticsOpen(true)}
                title="Datalogic Gryphon GD4500 Handheld 2D Imager Integration & Test Bench"
              >
                <span className="font-code text-xs hidden sm:inline">GD4500</span>
                <Badge tone="ok" dot className="hidden md:inline-flex">
                  {isWebSerialConnected ? 'Serial' : 'Wedge'}
                </Badge>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                icon={Smartphone}
                onClick={() => setIsGlobalMobileScannerOpen(true)}
                title="Handheld mobile barcode/QR scanner terminal"
              >
                <span className="hidden sm:inline">Mobile / Tab mode</span>
                <span className="sm:hidden">Scan</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                icon={Database}
                onClick={() => setIsMasterDataOpen(true)}
                className="hidden sm:inline-flex"
                title={t.masterDataBtn}
              >
                {t.masterDataBtn}
              </Button>

              <div className="flex items-center bg-surface p-0.5 rounded-md border border-line text-xs">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={cx(
                    'px-2 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                    language === 'en' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('de')}
                  className={cx(
                    'px-2 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                    language === 'de' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
                  )}
                  title="Auf Deutsch umschalten (Speziell für Schwestergesellschaft)"
                >
                  DE
                </button>
              </div>
            </div>
          </div>

          {/* Workflow Pipeline Guidance & Navigation Strip */}
          <div className="bg-surface border-t border-line px-4 sm:px-6 lg:px-8 py-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-ink-muted">
                <Info className="w-3.5 h-3.5 text-brand shrink-0" />
                <span className="font-medium text-ink">{t.workflowTitle}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {!showSidebar && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveActor('dashboard')}
                      className={stepBtnClass(activeActor === 'dashboard')}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Dashboard</span>
                    </button>
                    <span className="text-line">|</span>
                  </>
                )}

                <button type="button" onClick={() => setActiveActor('actor1')} className={stepBtnClass(activeActor === 'actor1')}>
                  <span>1. {t.step1Short}</span>
                </button>
                <ArrowRight className="w-3 h-3 text-ink-faint" />
                <button type="button" onClick={() => setActiveActor('actor2')} className={stepBtnClass(activeActor === 'actor2')}>
                  <span>2. {t.step2Short}</span>
                </button>
                <ArrowRight className="w-3 h-3 text-ink-faint" />
                <button type="button" onClick={() => setActiveActor('actor3')} className={stepBtnClass(activeActor === 'actor3')}>
                  <span>3. {t.step3Short}</span>
                </button>
                <ArrowRight className="w-3 h-3 text-ink-faint" />
                <button type="button" onClick={() => setActiveActor('actor4')} className={stepBtnClass(activeActor === 'actor4')}>
                  <span>4. {t.step4Short}</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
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
            className={className}
          />
        </DatalogicScannerProvider>
      </TraceabilityProvider>
    </LanguageProvider>
  );
};

export default FordTraceabilityModule;
