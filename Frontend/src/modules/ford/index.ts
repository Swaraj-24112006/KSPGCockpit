/**
 * Ford Automotive FG Traceability & Dispatch Module — Monolith Public Entrypoint
 *
 * Mount `<FordTraceabilityModule embedded apiBaseUrl="http://localhost:8005/api/v1" />`
 * inside any host React monolith, or import individual stations/providers directly.
 */
export { FordTraceabilityModule, type FordTraceabilityModuleProps } from './FordTraceabilityModule';
export { default } from './FordTraceabilityModule';

// Station Views
export { Actor1Packaging } from './components/Actor1Packaging';
export { Actor2Dispatch } from './components/Actor2Dispatch';
export { Actor3SisterConcern } from './components/Actor3SisterConcern';
export { Actor4QA } from './components/Actor4QA';
export { Dashboard } from './components/Dashboard';

// Supporting Modals & Scanner UI
export { MasterDataModal } from './components/MasterDataModal';
export { MobileScannerTerminal } from './components/MobileScannerTerminal';
export { DatalogicGreenSpotIndicator } from './components/DatalogicGreenSpotIndicator';
export { DatalogicScannerDiagnosticsModal } from './components/DatalogicScannerDiagnosticsModal';
export { AuditTrail } from './components/AuditTrail';

// Context Providers & Hooks
export {
  TraceabilityProvider,
  useTraceability,
  type TraceabilityProviderProps
} from './context/TraceabilityContext';
export {
  LanguageProvider,
  useLanguage,
  type LanguageProviderProps
} from './context/LanguageContext';
export {
  DatalogicScannerProvider,
  useDatalogicScanner,
  useDatalogicScanHandler
} from './context/DatalogicScannerContext';

// API & Scanner Services
export {
  TraceabilityAPI,
  API_BASE_URL,
  getApiBaseUrl,
  configureTraceabilityApi
} from './services/api';
export { DatalogicGryphonScannerService } from './services/datalogicScannerService';
export { parseDatalogicBarcode } from './services/datalogicParser';

// Domain Types
export * from './types';
