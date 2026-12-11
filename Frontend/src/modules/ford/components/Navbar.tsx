import React from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import { useLanguage } from '../context/LanguageContext';
import { ActiveActor } from '../types';
import { Badge, Button } from '../../../ui';
import { cx } from '../../../lib/cx';
import {
  Package,
  Truck,
  Building2,
  ShieldAlert,
  Database,
  Barcode,
  Globe
} from 'lucide-react';

interface NavbarProps {
  onOpenMasterData: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMasterData }) => {
  const {
    activeActor,
    setActiveActor,
    boxes,
    containmentNotices
  } = useTraceability();

  const { language, setLanguage, t } = useLanguage();

  const packedReadyBoxes = boxes.filter((b) => b.status === 'PACKED_IN_STOCK').length;
  const sisterConcernBoxes = boxes.filter(
    (b) => b.status === 'IN_TRANSIT_SISTER_CONCERN' || b.status === 'AT_SISTER_CONCERN'
  ).length;

  const navItems: {
    id: ActiveActor;
    label: string;
    actorNum: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'actor1', label: t.actor1Label, actorNum: 'Actor 1', icon: <Package className="w-4 h-4" /> },
    {
      id: 'actor2',
      label: t.actor2Label,
      actorNum: 'Actor 2',
      icon: <Truck className="w-4 h-4" />,
      badge: packedReadyBoxes > 0 ? packedReadyBoxes : undefined
    },
    {
      id: 'actor3',
      label: t.actor3Label,
      actorNum: 'Actor 3',
      icon: <Building2 className="w-4 h-4" />,
      badge: sisterConcernBoxes > 0 ? sisterConcernBoxes : undefined
    },
    {
      id: 'actor4',
      label: t.actor4Label,
      actorNum: 'Actor 4',
      icon: <ShieldAlert className="w-4 h-4" />,
      badge: containmentNotices.length > 0 ? containmentNotices.length : undefined
    }
  ];

  return (
    <header className="bg-surface text-ink border-b border-line sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <Barcode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-ink truncate">{t.appTitle}</span>
                <Badge tone="info">{t.appBadge}</Badge>
              </div>
              <p className="text-xs text-ink-muted truncate">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-sunken p-0.5 rounded-md border border-line text-xs">
              <span className="text-ink-muted pl-2 pr-1.5 items-center gap-1 hidden sm:flex">
                <Globe className="w-3.5 h-3.5" />
                <span>{t.languageSelect}:</span>
              </span>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={cx(
                  'px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                  language === 'en' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('de')}
                className={cx(
                  'px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer',
                  language === 'de' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
                )}
              >
                DE
              </button>
            </div>

            <Button variant="secondary" size="sm" icon={Database} onClick={onOpenMasterData}>
              <span className="hidden md:inline">{t.masterDataBtn}</span>
              <span className="md:hidden">Master data</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-sunken border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1.5 overflow-x-auto py-2" aria-label="Actors">
            {navItems.map((item) => {
              const isActive = activeActor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveActor(item.id)}
                  className={cx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer',
                    isActive
                      ? 'bg-brand-tint text-brand-ink font-semibold'
                      : 'text-ink-muted hover:text-ink hover:bg-surface font-medium'
                  )}
                >
                  {item.icon}
                  <div className="text-left">
                    <span className="text-xs text-ink-muted block">{item.actorNum}</span>
                    <span>{item.label}</span>
                  </div>
                  {typeof item.badge === 'number' && (
                    <Badge tone={isActive ? 'info' : 'neutral'}>{item.badge}</Badge>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
