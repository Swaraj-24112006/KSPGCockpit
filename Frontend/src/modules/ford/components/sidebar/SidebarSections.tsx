import React from 'react';
import { Globe, MapPin } from 'lucide-react';
import { COMPANY_INFO } from '../../constants/company';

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
  <div className="space-y-2 pt-2 border-t border-slate-800/80">
    {isExpanded && (
      <div className="px-3 flex items-center justify-between text-slate-400">
        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-slate-400" />
          <span>{isGerman ? 'Sprache / Language' : 'System Language'}</span>
        </span>
      </div>
    )}

    {isExpanded ? (
      <div className="grid grid-cols-2 gap-1.5 px-2 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
        <button
          onClick={() => setLanguage('en')}
          className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            language === 'en'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>🇬🇧</span>
          <span>English</span>
        </button>
        <button
          onClick={() => setLanguage('de')}
          className={`px-2.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            language === 'de'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
          title="Auf Deutsch umschalten (Speziell für Schwestergesellschaft)"
        >
          <span>🇩🇪</span>
          <span>Deutsch</span>
        </button>
      </div>
    ) : (
      <div className="flex flex-col items-center gap-1">
        <button
          onClick={() => setLanguage(language === 'en' ? 'de' : 'en')}
          title={`Current: ${language.toUpperCase()} - Click to switch`}
          className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center justify-center text-slate-200 border border-slate-700"
        >
          {language === 'en' ? '🇬🇧' : '🇩🇪'}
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
  <div className="pt-2 border-t border-slate-800/80 px-2 space-y-2">
    <div className="flex items-center justify-between text-xs uppercase font-bold text-slate-400 px-1">
      <span>{isGerman ? 'Status-Übersicht (Bestand)' : 'Inventory by Status'}</span>
      <span className="text-emerald-400 flex items-center gap-1 font-mono text-xs">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        Live
      </span>
    </div>

    <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 text-xs font-mono">
      <table className="w-full text-xs">
        <tbody>
          <tr className="border-b border-slate-800/60">
            <td className="text-slate-400 py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{isGerman ? '1. Im Werk-Lager' : '1. In Warehouse'}:</span>
            </td>
            <td className="text-right font-bold text-emerald-400">{packedReadyBoxes} bxs</td>
          </tr>
          <tr className="border-b border-slate-800/60">
            <td className="text-slate-400 py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>{isGerman ? '2. Intransit / Lager Schwester' : '2. Intransit / Sister Concern'}:</span>
            </td>
            <td className="text-right font-bold text-amber-400">{sisterConcernBoxes} bxs</td>
          </tr>
          <tr>
            <td className="text-slate-400 py-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>{isGerman ? '3. Ausgeliefert' : '3. Delivered'}:</span>
            </td>
            <td className="text-right font-bold text-blue-400">{dispatchedBoxes} bxs</td>
          </tr>
        </tbody>
      </table>
    </div>

    {/* Plant Location Pill */}
    <div className="bg-slate-950/40 border border-slate-800/80 rounded-lg p-2 text-xs text-slate-400 space-y-0.5">
      <div className="flex items-center gap-1 text-slate-300 font-semibold truncate">
        <MapPin className="w-3 h-3 text-blue-400 shrink-0" />
        <span className="truncate">{COMPANY_INFO.name}</span>
      </div>
      <p className="text-slate-500 truncate text-xs">
        Takwe, Pune • {COMPANY_INFO.countryCode}
      </p>
    </div>
  </div>
);
