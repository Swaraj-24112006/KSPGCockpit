import React from 'react';
import { Globe, MapPin } from 'lucide-react';
import { COMPANY_INFO } from '../../constants/company';
import { Badge, Card } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface SidebarLanguageSelectorProps {
  language: 'en' | 'de';
  setLanguage: (lang: 'en' | 'de') => void;
  isExpanded: boolean;
  isGerman: boolean;
}

export const SidebarLanguageSelector: React.FC<SidebarLanguageSelectorProps> = ({
  language,
  setLanguage,
  isExpanded,
  isGerman
}) => (
  <div className="space-y-2 pt-2 border-t border-line">
    {isExpanded && (
      <div className="px-2 flex items-center justify-between text-ink-muted">
        <span className="text-xs font-medium flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          <span>{isGerman ? 'Sprache / Language' : 'System language'}</span>
        </span>
      </div>
    )}

    {isExpanded ? (
      <div className="grid grid-cols-2 gap-1 bg-surface p-1 rounded-md border border-line">
        <button
          type="button"
          onClick={() => setLanguage('en')}
          className={cx(
            'px-2 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer',
            language === 'en' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
          )}
        >
          English
        </button>
        <button
          type="button"
          onClick={() => setLanguage('de')}
          className={cx(
            'px-2 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer',
            language === 'de' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
          )}
          title="Auf Deutsch umschalten (Speziell für Schwestergesellschaft)"
        >
          Deutsch
        </button>
      </div>
    ) : (
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => setLanguage(language === 'en' ? 'de' : 'en')}
          title={`Current: ${language.toUpperCase()} - Click to switch`}
          className="w-9 h-9 rounded-md bg-surface hover:bg-sunken text-xs font-semibold flex items-center justify-center text-ink border border-line cursor-pointer"
        >
          {language.toUpperCase()}
        </button>
      </div>
    )}
  </div>
);

interface SidebarInventorySummaryProps {
  isGerman: boolean;
  packedReadyBoxes: number;
  sisterConcernBoxes: number;
  dispatchedBoxes: number;
}

export const SidebarInventorySummary: React.FC<SidebarInventorySummaryProps> = ({
  isGerman,
  packedReadyBoxes,
  sisterConcernBoxes,
  dispatchedBoxes
}) => (
  <div className="pt-2 border-t border-line px-1 space-y-2">
    <div className="flex items-center justify-between text-xs font-medium text-ink-muted px-1">
      <span>{isGerman ? 'Status-Übersicht' : 'Inventory by status'}</span>
      <Badge tone="ok" dot>Live</Badge>
    </div>

    <Card padding="none" className="p-2.5 text-xs bg-surface">
      <table className="w-full text-xs">
        <tbody>
          <tr className="border-b border-line">
            <td className="text-ink-muted py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-ok shrink-0" aria-hidden="true" />
              <span>{isGerman ? '1. Im Werk-Lager' : '1. In warehouse'}:</span>
            </td>
            <td className="text-right font-semibold text-ok-ink tabular-nums">{packedReadyBoxes} bxs</td>
          </tr>
          <tr className="border-b border-line">
            <td className="text-ink-muted py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-warn shrink-0" aria-hidden="true" />
              <span>{isGerman ? '2. Intransit / Schwester' : '2. Intransit / Sister hub'}:</span>
            </td>
            <td className="text-right font-semibold text-warn-ink tabular-nums">{sisterConcernBoxes} bxs</td>
          </tr>
          <tr>
            <td className="text-ink-muted py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand shrink-0" aria-hidden="true" />
              <span>{isGerman ? '3. Ausgeliefert' : '3. Delivered'}:</span>
            </td>
            <td className="text-right font-semibold text-brand-ink tabular-nums">{dispatchedBoxes} bxs</td>
          </tr>
        </tbody>
      </table>
    </Card>

    <div className="bg-surface border border-line rounded-md p-2 text-xs text-ink-muted space-y-0.5">
      <div className="flex items-center gap-1 text-ink font-medium truncate">
        <MapPin className="w-3 h-3 text-brand shrink-0" />
        <span className="truncate">{COMPANY_INFO.name}</span>
      </div>
      <p className="text-ink-muted truncate text-xs">
        Takwe, Pune · {COMPANY_INFO.countryCode}
      </p>
    </div>
  </div>
);
