import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from 'react';
import {
  DatalogicScanEvent,
  DatalogicScannerSettings
} from '../types';
import {
  DatalogicGryphonScannerService,
  ScanHandler
} from '../services/datalogicScannerService';

interface DatalogicScannerContextType {
  scannerService: DatalogicGryphonScannerService;
  settings: DatalogicScannerSettings;
  updateSettings: (partial: Partial<DatalogicScannerSettings>) => void;
  lastScan: DatalogicScanEvent | null;
  scanHistory: DatalogicScanEvent[];
  isWebSerialSupported: boolean;
  isWebSerialConnected: boolean;
  connectWebSerial: () => Promise<boolean>;
  disconnectWebSerial: () => Promise<void>;
  simulateScan: (code: string) => DatalogicScanEvent;
  simulateHardwareKeyWedge: (code: string) => Promise<DatalogicScanEvent>;
  isDiagnosticsOpen: boolean;
  setIsDiagnosticsOpen: (open: boolean) => void;
}

const DatalogicScannerContext = createContext<DatalogicScannerContextType | undefined>(
  undefined
);

export const DatalogicScannerProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const service = DatalogicGryphonScannerService.getInstance();
  const [settings, setSettings] = useState<DatalogicScannerSettings>(
    service.getSettings()
  );
  const [lastScan, setLastScan] = useState<DatalogicScanEvent | null>(null);
  const [scanHistory, setScanHistory] = useState<DatalogicScanEvent[]>([]);
  const [isWebSerialConnected, setIsWebSerialConnected] = useState<boolean>(
    service.isWebSerialConnected()
  );
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState<boolean>(false);

  useEffect(() => {
    // Sync state on scanner events & status changes
    const unsubStatus = service.onStatusChange(() => {
      setSettings(service.getSettings());
      setIsWebSerialConnected(service.isWebSerialConnected());
      setScanHistory(service.getScanHistory());
      setLastScan(service.getLastScan());
    });

    const unsubGreenSpot = service.onGreenSpot((event) => {
      setLastScan(event);
      setScanHistory(service.getScanHistory());
    });

    return () => {
      unsubStatus();
      unsubGreenSpot();
    };
  }, [service]);

  const updateSettings = useCallback(
    (partial: Partial<DatalogicScannerSettings>) => {
      service.updateSettings(partial);
      setSettings(service.getSettings());
    },
    [service]
  );

  const connectWebSerial = useCallback(async () => {
    return await service.connectWebSerial();
  }, [service]);

  const disconnectWebSerial = useCallback(async () => {
    return await service.disconnectWebSerial();
  }, [service]);

  const simulateScan = useCallback(
    (code: string) => {
      return service.simulateScan(code);
    },
    [service]
  );

  const simulateHardwareKeyWedge = useCallback(
    (code: string) => {
      return service.simulateHardwareKeyWedge(code);
    },
    [service]
  );

  const isWebSerialSupported = service.isWebSerialSupported();

  return (
    <DatalogicScannerContext.Provider
      value={{
        scannerService: service,
        settings,
        updateSettings,
        lastScan,
        scanHistory,
        isWebSerialSupported,
        isWebSerialConnected,
        connectWebSerial,
        disconnectWebSerial,
        simulateScan,
        simulateHardwareKeyWedge,
        isDiagnosticsOpen,
        setIsDiagnosticsOpen
      }}
    >
      {children}
    </DatalogicScannerContext.Provider>
  );
};

export const useDatalogicScanner = () => {
  const context = useContext(DatalogicScannerContext);
  if (!context) {
    throw new Error(
      'useDatalogicScanner must be used within a DatalogicScannerProvider'
    );
  }
  return context;
};

/**
 * Custom hook to register a prioritized scan handler for a component or modal.
 * Automatically cleans up on unmount.
 */
export const useDatalogicScanHandler = (
  handler: ScanHandler,
  priority: number = 10,
  deps: any[] = []
) => {
  const { scannerService } = useDatalogicScanner();

  useEffect(() => {
    const unsubscribe = scannerService.subscribe(handler, priority);
    return () => {
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerService, priority, ...deps]);
};

