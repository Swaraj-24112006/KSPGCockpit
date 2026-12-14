import {
  CapacityCriticality,
  ExplodedBOMComponentSummary,
  LineCapacityConfigState,
  VendorDeliverySchedule,
  WeekDefinition
} from '../types';

export const DEFAULT_LINE_CAPACITY_CONFIG: LineCapacityConfigState = {
  defaultEfficiency: 0.8,
  defaultEfficiencyPct: 80,
  hoursPerShift: 7.5,
  shiftsPerDay: 3,
  hoursPerDay: 22.5,
  sundayToggles: {},
  sundayTogglesByWeek: {},
  knownLines: []
};

const LEGACY_LINE_ALIASES: Record<string, string> = {
  'A-PMP1': 'Line-1',
  'LINE A-PMP1': 'Line-1',
  'A-PMP2': 'Line-2',
  'LINE A-PMP2': 'Line-2',
  'A-OIL2': 'Line-3',
  'LINE A-OIL2': 'Line-3'
};

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export function normalizeCapacityLineName(rawLine?: string): string {
  const cleaned = (rawLine || '').trim();
  if (!cleaned) return 'Unassigned';
  return LEGACY_LINE_ALIASES[cleaned.toUpperCase()] || cleaned;
}

export function normalizeMiniFactoryName(rawMf?: string | null): string {
  const cleaned = (rawMf || '').trim().replace(/\s+/g, ' ');
  return cleaned || 'Unassigned';
}

export function canonicalMiniFactoryKey(rawMf?: string | null): string {
  const cleaned = normalizeMiniFactoryName(rawMf);
  if (cleaned.toLowerCase() === 'unassigned') return 'unassigned';
  return cleaned.toLowerCase().replace(/[\s_-]+/g, '');
}

export function formatMiniFactoryLabel(rawMf?: string | null): string {
  return normalizeMiniFactoryName(rawMf).replace(/_/g, ' ');
}

export function extractUniqueMiniFactories(
  rawValues: Array<string | undefined | null>
): Array<{ value: string; label: string; key: string }> {
  const byKey = new Map<string, { value: string; label: string; key: string }>();

  rawValues.forEach((raw) => {
    const normalized = normalizeMiniFactoryName(raw);
    const key = canonicalMiniFactoryKey(normalized);
    if (!key) return;
    if (!byKey.has(key)) {
      byKey.set(key, {
        value: normalized,
        label: formatMiniFactoryLabel(normalized),
        key
      });
    }
  });

  const allEntries = Array.from(byKey.values());
  const assignedEntries = allEntries.filter((e) => e.key !== 'unassigned');
  const unassignedEntry = allEntries.find((e) => e.key === 'unassigned');

  assignedEntries.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  // Only expose Unassigned as a filter category when there are both assigned/unassigned or unassigned-only data
  return unassignedEntry ? [...assignedEntries, unassignedEntry] : assignedEntries;
}

export function matchesMiniFactoryFilter(
  itemMiniFactory: string | undefined | null,
  selectedFilter: string
): boolean {
  if (!selectedFilter || selectedFilter === 'ALL') return true;
  return canonicalMiniFactoryKey(itemMiniFactory) === canonicalMiniFactoryKey(selectedFilter);
}

export function resolveEfficiencyRatio(
  itemEfficiency: number | null | undefined,
  configDefault: number = 0.8
): number {
  const fallback =
    configDefault > 0
      ? configDefault > 1
        ? configDefault / 100
        : configDefault
      : 0.8;

  if (itemEfficiency === null || itemEfficiency === undefined || itemEfficiency <= 0) {
    return fallback;
  }
  return itemEfficiency > 1 ? itemEfficiency / 100 : itemEfficiency;
}

export function getWeekWorkingDaysInfo(
  week: WeekDefinition,
  sundayEnabled: boolean = false
): {
  totalCalendarDays: number;
  sundaysCount: number;
  workingDaysCount: number;
  slots: Array<{ date: string; dayOfWeek: string; isSunday: boolean; isWorkingDay: boolean }>;
} {
  if (week.startDate && week.endDate) {
    const start = new Date(`${week.startDate}T00:00:00`);
    const end = new Date(`${week.endDate}T00:00:00`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
      const slots: Array<{ date: string; dayOfWeek: string; isSunday: boolean; isWorkingDay: boolean }> = [];
      let sundaysCount = 0;
      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= end && guard < 31) {
        guard++;
        const yyyy = cursor.getFullYear();
        const mm = String(cursor.getMonth() + 1).padStart(2, '0');
        const dd = String(cursor.getDate()).padStart(2, '0');
        const dayIdx = cursor.getDay();
        const isSunday = dayIdx === 0;
        if (isSunday) sundaysCount++;
        slots.push({
          date: `${yyyy}-${mm}-${dd}`,
          dayOfWeek: WEEKDAY_NAMES[dayIdx],
          isSunday,
          isWorkingDay: !isSunday || sundayEnabled
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      const workingDaysCount = slots.filter((s) => s.isWorkingDay).length;
      return {
        totalCalendarDays: slots.length,
        sundaysCount,
        workingDaysCount,
        slots
      };
    }
  }

  const totalCalendarDays = week.daysCount || 7;
  const nonSundayDays = week.workingDays || Math.max(1, totalCalendarDays - 1);
  const sundaysCount = Math.max(0, totalCalendarDays - nonSundayDays);
  const workingDaysCount = sundayEnabled ? totalCalendarDays : nonSundayDays;
  return {
    totalCalendarDays,
    sundaysCount,
    workingDaysCount,
    slots: []
  };
}

export function classifyCapacityCriticality(
  utilizationPct: number,
  hasMissingRate: boolean,
  hasDemand: boolean
): CapacityCriticality {
  if (hasDemand && hasMissingRate) return 'CRITICAL';
  if (utilizationPct > 100) return 'CRITICAL';
  if (utilizationPct >= 85) return 'MEDIUM';
  return 'LOW';
}

export function isDateWithinWeek(dateStr: string, week: WeekDefinition): boolean {
  if (!dateStr || !week.startDate || !week.endDate) return false;
  return dateStr >= week.startDate && dateStr <= week.endDate;
}

export interface MaterialDelayResult {
  lostDays: number;
  lostDates: Set<string>;
  bottleneckCode?: string;
  bottleneckDesc?: string;
  readyDate?: string;
}

export function computeFGMaterialDelay(
  explodedBOM: ExplodedBOMComponentSummary[],
  balanceQty: number,
  week: WeekDefinition,
  workingDates: string[],
  fallbackSchedules: VendorDeliverySchedule[]
): MaterialDelayResult {
  if (balanceQty <= 0 || explodedBOM.length === 0 || workingDates.length === 0) {
    return { lostDays: 0, lostDates: new Set<string>() };
  }

  let worst: MaterialDelayResult = { lostDays: 0, lostDates: new Set<string>() };

  explodedBOM.forEach((comp) => {
    const bomQty = Number(comp.bomQty || 0);
    if (bomQty <= 0) return;

    const requiredTotal = balanceQty * bomQty;
    const initialStock = Math.max(0, Number(comp.currentStock || 0));

    if (initialStock + 1e-6 >= requiredTotal) {
      return;
    }

    const rawSchedules =
      comp.deliverySchedules && comp.deliverySchedules.length > 0
        ? comp.deliverySchedules
        : fallbackSchedules.filter(
            (s) =>
              s.componentCode === comp.componentCode &&
              s.deliveryStatus !== 'CANCELLED' &&
              (s.weekId === week.id || isDateWithinWeek(s.expectedDeliveryDate, week))
          );

    const activeDeliveries = rawSchedules
      .filter((s) => s.deliveryStatus !== 'CANCELLED' && Number(s.promisedQty || 0) > 0)
      .slice()
      .sort((a, b) => a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate));

    const dailyBurn = requiredTotal / workingDates.length;
    let runningStock = initialStock;
    let deliveryIdx = 0;
    let lostDays = 0;
    const lostDates = new Set<string>();
    let readyDate: string | undefined;

    while (
      deliveryIdx < activeDeliveries.length &&
      activeDeliveries[deliveryIdx].expectedDeliveryDate < workingDates[0]
    ) {
      runningStock += Number(activeDeliveries[deliveryIdx].promisedQty || 0);
      deliveryIdx++;
    }

    workingDates.forEach((dayStr) => {
      while (
        deliveryIdx < activeDeliveries.length &&
        activeDeliveries[deliveryIdx].expectedDeliveryDate <= dayStr
      ) {
        runningStock += Number(activeDeliveries[deliveryIdx].promisedQty || 0);
        if (!readyDate && runningStock + 1e-6 >= dailyBurn) {
          readyDate = activeDeliveries[deliveryIdx].expectedDeliveryDate;
        }
        deliveryIdx++;
      }

      if (runningStock + 1e-6 >= dailyBurn) {
        runningStock -= dailyBurn;
      } else {
        lostDays += 1;
        lostDates.add(dayStr);
      }
    });

    if (lostDays > worst.lostDays) {
      worst = {
        lostDays,
        lostDates,
        bottleneckCode: comp.componentCode,
        bottleneckDesc: comp.componentDescription,
        readyDate: readyDate || activeDeliveries[0]?.expectedDeliveryDate
      };
    }
  });

  return worst;
}
