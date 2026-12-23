import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AuthUser } from '../../../lib/auth';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import {
  CategoryAgeingThresholdDto,
  CftDirectoryMemberDto,
  DashboardStatsDto,
  MaterialMasterItemDto,
  MinifactoryLineDto,
  NcmItemDto,
  NcmMeContext,
  NcmNotificationDto,
  PlantSiteDto,
  QuarantineLocationDto,
} from '../types';
import { soundManager } from '../utils/audioAlerts';

interface NcmApiContextValue {
  currentUser: AuthUser | null;
  ncmMe: NcmMeContext | null;
  meError: string | null;
  loading: boolean;
  refreshing: boolean;
  lastPolledAt: string | null;
  selectedLineId: string;
  setSelectedLineId: (lineId: string) => void;
  soundEnabled: boolean;
  toggleSound: () => void;

  plants: PlantSiteDto[];
  lines: MinifactoryLineDto[];
  materials: MaterialMasterItemDto[];
  locations: QuarantineLocationDto[];
  thresholds: CategoryAgeingThresholdDto[];
  items: NcmItemDto[];
  stats: DashboardStatsDto | null;
  notifications: NcmNotificationDto[];
  unreadCount: number;
  cftDirectory: CftDirectoryMemberDto[];

  refreshAll: () => Promise<void>;
  refreshItemsAndStats: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshMasterdata: () => Promise<void>;

  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const NcmApiContext = createContext<NcmApiContextValue | undefined>(undefined);

const POLL_INTERVAL_MS = 7000;

export const NcmApiProvider: React.FC<{
  currentUser: AuthUser | null;
  children: React.ReactNode;
}> = ({ currentUser, children }) => {
  const [ncmMe, setNcmMe] = useState<NcmMeContext | null>(null);
  const [meError, setMeError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastPolledAt, setLastPolledAt] = useState<string | null>(null);
  const [selectedLineId, setSelectedLineId] = useState('ALL');
  const [soundEnabled, setSoundEnabled] = useState(soundManager.isEnabled());

  const [plants, setPlants] = useState<PlantSiteDto[]>([]);
  const [lines, setLines] = useState<MinifactoryLineDto[]>([]);
  const [materials, setMaterials] = useState<MaterialMasterItemDto[]>([]);
  const [locations, setLocations] = useState<QuarantineLocationDto[]>([]);
  const [thresholds, setThresholds] = useState<CategoryAgeingThresholdDto[]>([]);
  const [items, setItems] = useState<NcmItemDto[]>([]);
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [notifications, setNotifications] = useState<NcmNotificationDto[]>([]);
  const [cftDirectory, setCftDirectory] = useState<CftDirectoryMemberDto[]>([]);

  const eventCursorRef = useRef<string | null>(null);
  const notifCursorRef = useRef<string | null>(null);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundManager.setSoundEnabled(next);
      return next;
    });
  }, []);

  const refreshItemsAndStats = useCallback(async () => {
    const [itemsPage, statsData] = await Promise.all([
      ncmClient.listItems({ page_size: 200, ordering: '-created_at' }),
      ncmClient.getDashboardStats(),
    ]);
    setItems(Array.isArray(itemsPage?.results) ? itemsPage.results : []);
    setStats(statsData && typeof statsData === 'object' ? statsData : null);
  }, []);

  const refreshMasterdata = useCallback(async () => {
    const [plantsRes, linesRes, materialsRes, locationsRes, thresholdsRes] =
      await Promise.all([
        ncmClient.listPlants(),
        ncmClient.listLines(),
        ncmClient.listMaterials(),
        ncmClient.listLocations(),
        ncmClient.listThresholds(),
      ]);
    setPlants(Array.isArray(plantsRes) ? plantsRes : []);
    setLines(Array.isArray(linesRes) ? linesRes : []);
    setMaterials(Array.isArray(materialsRes) ? materialsRes : []);
    setLocations(Array.isArray(locationsRes) ? locationsRes : []);
    setThresholds(Array.isArray(thresholdsRes) ? thresholdsRes : []);
  }, []);

  const refreshNotifications = useCallback(async () => {
    const page = await ncmClient.listNotifications();
    const safeResults = Array.isArray(page?.results) ? page.results : [];
    setNotifications(safeResults);
    if (page?.next_cursor) {
      notifCursorRef.current = page.next_cursor;
    } else if (safeResults.length > 0) {
      notifCursorRef.current = safeResults[0].created_at;
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const me = await ncmClient.getMe();
      setNcmMe(me);
      setMeError(null);

      await Promise.all([
        refreshMasterdata(),
        refreshItemsAndStats(),
        refreshNotifications(),
        me.ncm_role === 'ncm_coordinator'
          ? ncmClient.listCftDirectory().then(setCftDirectory)
          : Promise.resolve(setCftDirectory([])),
      ]);

      const ev = await ncmClient.listEvents();
      if (ev.next_cursor) {
        eventCursorRef.current = ev.next_cursor;
      }
      setLastPolledAt(new Date().toISOString());
    } catch (err) {
      if (err instanceof NcmApiError && (err.status === 401 || err.status === 403)) {
        setMeError(err.message);
      } else {
        setMeError(
          err instanceof Error
            ? err.message
            : 'Unable to reach NCM service on port 8007. Ensure the NCM backend is running and retry.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshItemsAndStats, refreshMasterdata, refreshNotifications]);

  useEffect(() => {
    setLoading(true);
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!ncmMe) return;

    const timer = window.setInterval(async () => {
      try {
        const [eventsRes, notifsRes] = await Promise.all([
          ncmClient.listEvents(eventCursorRef.current),
          ncmClient.listNotifications(notifCursorRef.current),
        ]);

        const safeEvents = Array.isArray(eventsRes?.events) ? eventsRes.events : [];
        if (eventsRes?.next_cursor) {
          eventCursorRef.current = eventsRes.next_cursor;
        }
        if (safeEvents.length > 0) {
          await refreshItemsAndStats();
        }

        const safeNotifs = Array.isArray(notifsRes?.results) ? notifsRes.results : [];
        if (notifsRes?.next_cursor) {
          notifCursorRef.current = notifsRes.next_cursor;
        }
        if (safeNotifs.length > 0) {
          setNotifications((prev) => {
            const safePrev = Array.isArray(prev) ? prev : [];
            const seen = new Set(safePrev.map((n) => n.id));
            const fresh = safeNotifs.filter((n) => !seen.has(n.id));
            if (fresh.length === 0) return safePrev;
            if (fresh.some((n) => n.severity === 'Critical')) {
              soundManager.playQcAlertChime();
            }
            return [...fresh, ...safePrev];
          });
        }
        setLastPolledAt(new Date().toISOString());
      } catch {
        // Silent background poll failure; next poll or manual sync recovers
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [ncmMe, refreshItemsAndStats]);

  const markNotificationRead = useCallback(async (id: number) => {
    await ncmClient.markNotificationRead(id);
    setNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      )
    );
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await ncmClient.markAllNotificationsRead();
    setNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((n) => ({ ...n, is_read: true }))
    );
  }, []);

  const unreadCount = useMemo(
    () => (Array.isArray(notifications) ? notifications : []).filter((n) => !n.is_read).length,
    [notifications]
  );

  const value: NcmApiContextValue = {
    currentUser,
    ncmMe,
    meError,
    loading,
    refreshing,
    lastPolledAt,
    selectedLineId,
    setSelectedLineId,
    soundEnabled,
    toggleSound,
    plants,
    lines,
    materials,
    locations,
    thresholds,
    items,
    stats,
    notifications,
    unreadCount,
    cftDirectory,
    refreshAll,
    refreshItemsAndStats,
    refreshNotifications,
    refreshMasterdata,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <NcmApiContext.Provider value={value}>{children}</NcmApiContext.Provider>;
};

export function useNcmApi(): NcmApiContextValue {
  const ctx = useContext(NcmApiContext);
  if (!ctx) {
    throw new Error('useNcmApi must be used within NcmApiProvider');
  }
  return ctx;
}
