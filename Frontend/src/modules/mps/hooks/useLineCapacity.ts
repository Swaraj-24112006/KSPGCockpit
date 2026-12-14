import { useState, useEffect, useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';
import {
  BOMItem,
  CapacityForecastResult,
  FGPlanFreezeItem,
  LineCapacityConfigState,
  LineCapacityMasterItem,
  LineCapacityWeekResult,
  MB51TransactionItem,
  MondayReviewActionItem,
  MonthlyPlanItem,
  StockReportItem,
  VendorBuyerItem,
  VendorDeliverySchedule,
  WeekDefinition,
} from '../types';
import lineCapacityService, {
  dtoToLineCapacityConfig,
  dtoToLineCapacityMaster,
} from '../services/lineCapacityService';
import fgHeaderService from '../services/fgHeaderService';
import {
  DEFAULT_LINE_CAPACITY_CONFIG,
  computeLineCapacitySummaries,
  normalizeCapacityLineName,
} from '../utils/lineCapacityEngine';
import { computeCapacityForecast } from '../utils/capacityForecastEngine';
import { computeMondayReviewCockpit } from '../utils/mondayReviewEngine';
import { ApiError } from '../services/api';

export interface UseLineCapacityParams {
  selectedMonth: string;
  selectedWeekId: string;
  weeks: WeekDefinition[];
  monthlyPlans: MonthlyPlanItem[];
  mb51List: MB51TransactionItem[];
  boms?: BOMItem[];
  vendorBuyers?: VendorBuyerItem[];
  stockList?: StockReportItem[];
  vendorDeliverySchedules?: VendorDeliverySchedule[];
  mondayReviewActions?: MondayReviewActionItem[];
  planFreezeList?: FGPlanFreezeItem[];
  openingStockDate?: string;
}

export interface UseLineCapacityReturn {
  capacityMasters: LineCapacityMasterItem[];
  setCapacityMasters: Dispatch<SetStateAction<LineCapacityMasterItem[]>>;
  capacityConfig: LineCapacityConfigState;
  setCapacityConfig: Dispatch<SetStateAction<LineCapacityConfigState>>;
  enrichedBoms: BOMItem[];
  capacityResult: LineCapacityWeekResult;
  capacityForecast: CapacityForecastResult;
  overThreeShiftsCount: number;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  togglingLine: string | null;
  toggleLineSunday: (lineName: string, enabled: boolean) => Promise<void>;
  refresh: () => Promise<void>;
}

export function useLineCapacity({
  selectedMonth,
  selectedWeekId,
  weeks,
  monthlyPlans,
  mb51List,
  boms = [],
  vendorBuyers = [],
  stockList = [],
  vendorDeliverySchedules = [],
  mondayReviewActions = [],
  planFreezeList = [],
  openingStockDate,
}: UseLineCapacityParams): UseLineCapacityReturn {
  const [capacityMasters, setCapacityMasters] = useState<LineCapacityMasterItem[]>([]);
  const [fgHeaders, setFgHeaders] = useState<
    Array<{ fgCode: string; fgDescription?: string; miniFactory?: string; line?: string }>
  >([]);
  const [capacityConfig, setCapacityConfig] = useState<LineCapacityConfigState>(
    DEFAULT_LINE_CAPACITY_CONFIG
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingLine, setTogglingLine] = useState<string | null>(null);

  const loadMasterAndHeaders = useCallback(async () => {
    try {
      const [masterDtos, headerDtos] = await Promise.all([
        lineCapacityService.listAll(),
        fgHeaderService.listAll(),
      ]);
      if (Array.isArray(masterDtos)) {
        setCapacityMasters(masterDtos.map(dtoToLineCapacityMaster));
      }
      if (Array.isArray(headerDtos)) {
        setFgHeaders(
          headerDtos.map((h) => ({
            fgCode: h.fg_code,
            fgDescription: h.fg_description,
            miniFactory: h.mini_factory || '',
            line: h.line || '',
          }))
        );
      }
    } catch {
      // Non-fatal fallback to empty state
    }
  }, []);

  const loadWeekConfig = useCallback(async (month: string, weekCode: string) => {
    try {
      const cfgDto = await lineCapacityService.getConfig({
        month,
        week_code: weekCode || undefined,
      });
      setCapacityConfig(dtoToLineCapacityConfig(cfgDto));
    } catch {
      // Keep current config defaults on transient failure
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([
        loadMasterAndHeaders(),
        loadWeekConfig(selectedMonth, selectedWeekId),
      ]);
    } finally {
      setLoading(false);
    }
  }, [loadMasterAndHeaders, loadWeekConfig, selectedMonth, selectedWeekId]);

  useEffect(() => {
    loadMasterAndHeaders();
  }, [loadMasterAndHeaders]);

  useEffect(() => {
    loadWeekConfig(selectedMonth, selectedWeekId);
  }, [loadWeekConfig, selectedMonth, selectedWeekId]);

  const toggleLineSunday = useCallback(
    async (lineName: string, enabled: boolean) => {
      const targetWeekId = selectedWeekId;
      if (!targetWeekId) {
        setError('Please select a week before toggling Sunday operation.');
        return;
      }

      const normLine = normalizeCapacityLineName(lineName);
      const prevToggles = capacityConfig.sundayToggles || {};

      setTogglingLine(normLine);
      setError(null);
      setCapacityConfig((prev) => ({
        ...prev,
        sundayToggles: {
          ...prev.sundayToggles,
          [normLine]: enabled,
        },
        sundayTogglesByWeek: {
          ...(prev.sundayTogglesByWeek || {}),
          [targetWeekId]: {
            ...((prev.sundayTogglesByWeek || {})[targetWeekId] || {}),
            [normLine]: enabled,
          },
        },
      }));

      try {
        await lineCapacityService.toggleSunday({
          line: normLine,
          week_code: targetWeekId,
          sunday_enabled: enabled,
          reason: `Sunday operation ${enabled ? 'enabled' : 'disabled'} for ${normLine} (${targetWeekId})`,
        });
        await loadWeekConfig(selectedMonth, targetWeekId);
      } catch (err: unknown) {
        const apiErr = err as ApiError;
        setCapacityConfig((prev) => ({
          ...prev,
          sundayToggles: prevToggles,
        }));
        setError(
          apiErr?.message ||
            `Failed to update Sunday toggle for ${normLine}. Production role is required.`
        );
      } finally {
        setTogglingLine(null);
      }
    },
    [selectedWeekId, selectedMonth, capacityConfig.sundayToggles, loadWeekConfig]
  );

  const enrichedBoms = useMemo(() => {
    if (boms.length === 0 || (fgHeaders.length === 0 && capacityMasters.length === 0)) return boms;
    const headerByFg = new Map<string, { fgCode: string; fgDescription?: string; miniFactory?: string; line?: string }>();
    fgHeaders.forEach((h) => headerByFg.set(h.fgCode, h));
    const capByFg = new Map<string, LineCapacityMasterItem>();
    capacityMasters.forEach((c) => capByFg.set(c.fgCode, c));
    return boms.map((b) => {
      const hdr = headerByFg.get(b.fgCode);
      const cap = capByFg.get(b.fgCode);
      if (!hdr && !cap) return b;
      return {
        ...b,
        line: cap?.line || hdr?.line || b.line || '',
        miniFactory: cap?.miniFactory || hdr?.miniFactory || b.miniFactory || '',
      };
    });
  }, [boms, fgHeaders, capacityMasters]);

  const cockpit = useMemo(() => {
    return computeMondayReviewCockpit(
      selectedMonth,
      selectedWeekId,
      monthlyPlans,
      weeks,
      enrichedBoms,
      vendorBuyers,
      mb51List,
      stockList,
      vendorDeliverySchedules,
      mondayReviewActions,
      planFreezeList,
      openingStockDate
    );
  }, [
    selectedMonth,
    selectedWeekId,
    monthlyPlans,
    weeks,
    enrichedBoms,
    vendorBuyers,
    mb51List,
    stockList,
    vendorDeliverySchedules,
    mondayReviewActions,
    planFreezeList,
    openingStockDate,
  ]);

  const capacityResult = useMemo(() => {
    return computeLineCapacitySummaries({
      selectedMonth,
      selectedWeekId,
      weeks,
      monthlyPlans,
      capacityMasters,
      fgHeaders,
      mb51List,
      cockpitItems: cockpit.cockpitItems,
      vendorDeliverySchedules,
      config: capacityConfig,
      includePriorBacklog: true,
    });
  }, [
    selectedMonth,
    selectedWeekId,
    weeks,
    monthlyPlans,
    capacityMasters,
    fgHeaders,
    mb51List,
    cockpit.cockpitItems,
    vendorDeliverySchedules,
    capacityConfig,
  ]);

  const capacityForecast = useMemo(() => {
    return computeCapacityForecast({
      selectedMonth,
      selectedWeekId,
      weeks,
      monthlyPlans,
      capacityMasters,
      fgHeaders,
      config: capacityConfig,
    });
  }, [
    selectedMonth,
    selectedWeekId,
    weeks,
    monthlyPlans,
    capacityMasters,
    fgHeaders,
    capacityConfig,
  ]);

  const overThreeShiftsCount = useMemo(() => {
    const threshold = capacityConfig.shiftsPerDay || 3;
    return capacityResult.lines.filter(
      (line) => line.requiredShiftsPerDay > threshold
    ).length;
  }, [capacityResult.lines, capacityConfig.shiftsPerDay]);

  return {
    capacityMasters,
    setCapacityMasters,
    capacityConfig,
    setCapacityConfig,
    enrichedBoms,
    capacityResult,
    capacityForecast,
    overThreeShiftsCount,
    loading,
    error,
    clearError: () => setError(null),
    togglingLine,
    toggleLineSunday,
    refresh,
  };
}

export default useLineCapacity;

