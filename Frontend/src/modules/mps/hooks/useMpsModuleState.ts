import { useState, useEffect, useMemo, useRef } from 'react';
import { AuthUser } from '../../../lib/auth';
import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  MonthlyPlanItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  MondayReviewActionItem,
  FGPlanFreezeItem,
  VendorDeliveryScheduleChangeLog,
  UserRole
} from '../types';
import {
  INITIAL_BOM_MASTER,
  INITIAL_VENDOR_BUYER_MASTER,
  INITIAL_WEEK_DEFINITIONS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_MB51_TRANSACTIONS,
  INITIAL_STOCK_REPORT,
  INITIAL_VENDOR_DELIVERY_SCHEDULES,
  INITIAL_MONDAY_REVIEW_ACTIONS,
  INITIAL_PLAN_FREEZE_ITEMS,
  INITIAL_DELIVERY_CHANGE_LOGS
} from '../data/sapInitialData';
import { SubViewTab } from '../components/Sidebar';
import bomService from '../services/bomService';
import vendorBuyerService from '../services/vendorBuyerService';
import { useLineCapacity } from './useLineCapacity';
import { weekService, dtoToFrontend } from '../services/weekService';
import { monthlyPlanService } from '../services/monthlyPlanService';
import { mb51Service } from '../services/mb51Service';
import { stockService } from '../services/stockService';
import { computeRMWeeklyRequirements } from '../utils/weeklyMrpEngine';
import { normalizeToISODate } from '../utils/mb52LockEngine';
import { todayISO, currentMonthISO, buildStandardMonthWeeks, pickDefaultWeek } from '../utils/dateContext';

export function useMpsModuleState(currentUser: AuthUser | null) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sap_sidebar_collapsed');
    return saved !== null ? saved === 'true' : true;
  });

  const [activeSubView, setActiveSubView] = useState<SubViewTab>(() => {
    const saved = localStorage.getItem('sap_active_subview');
    if (saved === 'master_exploded_bom') return 'master_bom';
    return (saved as SubViewTab) || 'monday_review_cockpit';
  });

  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    const rolesList = currentUser?.module_roles || (currentUser as any)?.moduleRoles || [];
    const assignedMps = Array.isArray(rolesList) ? rolesList.find((r: any) => r.module_code === 'mps' || r.moduleCode === 'mps') : null;
    const mpsRoleName = assignedMps ? (assignedMps.role_name || assignedMps.roleName) : null;
    if (mpsRoleName && ['demand_planner', 'supply_planner', 'production', 'management'].includes(mpsRoleName)) {
      return mpsRoleName as UserRole;
    }
    const saved = localStorage.getItem('sap_current_role');
    return (saved as UserRole) || 'demand_planner';
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthISO());
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');

  useEffect(() => {
    const rolesList = currentUser?.module_roles || (currentUser as any)?.moduleRoles || [];
    const assignedMps = Array.isArray(rolesList) ? rolesList.find((r: any) => r.module_code === 'mps' || r.moduleCode === 'mps') : null;
    const mpsRoleName = assignedMps ? (assignedMps.role_name || assignedMps.roleName) : null;
    if (mpsRoleName && ['demand_planner', 'supply_planner', 'production', 'management'].includes(mpsRoleName)) {
      setCurrentRole(mpsRoleName as UserRole);
    }
  }, [currentUser]);

  if (typeof window !== 'undefined' && !localStorage.getItem('sap_cleared_dummy_data_v1')) {
    localStorage.removeItem('sap_boms');
    localStorage.removeItem('sap_vendor_buyers');
    localStorage.removeItem('sap_weeks');
    localStorage.removeItem('sap_monthly_plans');
    localStorage.removeItem('sap_mb51');
    localStorage.removeItem('sap_stock');
    localStorage.removeItem('sap_vendor_delivery_schedules');
    localStorage.removeItem('sap_monday_review_actions');
    localStorage.removeItem('sap_plan_freeze');
    localStorage.removeItem('sap_delivery_change_logs');
    localStorage.setItem('sap_cleared_dummy_data_v1', 'true');
  }

  const [boms, setBoms] = useState<BOMItem[]>(() => {
    const saved = localStorage.getItem('sap_boms');
    return saved ? JSON.parse(saved) : INITIAL_BOM_MASTER;
  });

  const [vendorBuyers, setVendorBuyers] = useState<VendorBuyerItem[]>(() => {
    const saved = localStorage.getItem('sap_vendor_buyers');
    return saved ? JSON.parse(saved) : INITIAL_VENDOR_BUYER_MASTER;
  });

  const [weeks, setWeeks] = useState<WeekDefinition[]>(() => {
    const saved = localStorage.getItem('sap_weeks');
    return saved ? JSON.parse(saved) : INITIAL_WEEK_DEFINITIONS;
  });

  const [monthlyPlans, setMonthlyPlans] = useState<MonthlyPlanItem[]>(() => {
    const saved = localStorage.getItem('sap_monthly_plans');
    return saved ? JSON.parse(saved) : INITIAL_MONTHLY_PLANS;
  });

  const [mb51List, setMb51List] = useState<MB51TransactionItem[]>(() => {
    const saved = localStorage.getItem('sap_mb51');
    return saved ? JSON.parse(saved) : INITIAL_MB51_TRANSACTIONS;
  });

  const [stockList, setStockList] = useState<StockReportItem[]>(() => {
    const saved = localStorage.getItem('sap_stock');
    return saved ? JSON.parse(saved) : INITIAL_STOCK_REPORT;
  });

  const [openingStockDate, setOpeningStockDate] = useState<string>(() => {
    return localStorage.getItem('sap_opening_stock_date') || todayISO();
  });

  const [vendorDeliverySchedules, setVendorDeliverySchedules] = useState<VendorDeliverySchedule[]>(() => {
    const saved = localStorage.getItem('sap_vendor_delivery_schedules');
    return saved ? JSON.parse(saved) : INITIAL_VENDOR_DELIVERY_SCHEDULES;
  });

  const [mondayReviewActions, setMondayReviewActions] = useState<MondayReviewActionItem[]>(() => {
    const saved = localStorage.getItem('sap_monday_review_actions');
    return saved ? JSON.parse(saved) : INITIAL_MONDAY_REVIEW_ACTIONS;
  });

  const [planFreezeList, setPlanFreezeList] = useState<FGPlanFreezeItem[]>(() => {
    const saved = localStorage.getItem('sap_plan_freeze');
    return saved ? JSON.parse(saved) : INITIAL_PLAN_FREEZE_ITEMS;
  });

  const [deliveryScheduleChangeLogs, setDeliveryScheduleChangeLogs] = useState<VendorDeliveryScheduleChangeLog[]>(() => {
    const saved = localStorage.getItem('sap_delivery_change_logs');
    return saved ? JSON.parse(saved) : INITIAL_DELIVERY_CHANGE_LOGS;
  });

  useEffect(() => { localStorage.setItem('sap_sidebar_collapsed', String(isSidebarCollapsed)); }, [isSidebarCollapsed]);
  useEffect(() => { localStorage.setItem('sap_active_subview', activeSubView); }, [activeSubView]);
  useEffect(() => { localStorage.setItem('sap_current_role', currentRole); }, [currentRole]);
  useEffect(() => { localStorage.setItem('sap_boms', JSON.stringify(boms)); }, [boms]);
  useEffect(() => { localStorage.setItem('sap_vendor_buyers', JSON.stringify(vendorBuyers)); }, [vendorBuyers]);
  useEffect(() => { localStorage.setItem('sap_weeks', JSON.stringify(weeks)); }, [weeks]);
  useEffect(() => { localStorage.setItem('sap_monthly_plans', JSON.stringify(monthlyPlans)); }, [monthlyPlans]);
  useEffect(() => { localStorage.setItem('sap_mb51', JSON.stringify(mb51List)); }, [mb51List]);
  useEffect(() => { localStorage.setItem('sap_stock', JSON.stringify(stockList)); }, [stockList]);
  useEffect(() => { localStorage.setItem('sap_opening_stock_date', openingStockDate); }, [openingStockDate]);
  useEffect(() => { localStorage.setItem('sap_vendor_delivery_schedules', JSON.stringify(vendorDeliverySchedules)); }, [vendorDeliverySchedules]);
  useEffect(() => { localStorage.setItem('sap_monday_review_actions', JSON.stringify(mondayReviewActions)); }, [mondayReviewActions]);
  useEffect(() => { localStorage.setItem('sap_plan_freeze', JSON.stringify(planFreezeList)); }, [planFreezeList]);
  useEffect(() => { localStorage.setItem('sap_delivery_change_logs', JSON.stringify(deliveryScheduleChangeLogs)); }, [deliveryScheduleChangeLogs]);

  useEffect(() => {
    bomService.listAll()
      .then((items) => {
        if (Array.isArray(items)) {
          setBoms(
            items.map((dto) => ({
              id: String(dto.id),
              fgCode: dto.fg_code,
              fgDescription: dto.fg_description,
              componentCode: dto.component_code,
              componentDescription: dto.component_description,
              qty: dto.qty,
              uom: dto.uom,
              category: dto.category as 'RM' | 'PM',
              miniFactory: dto.mini_factory || '',
              line: dto.line || ''
            }))
          );
        }
      })
      .catch(() => {});

    vendorBuyerService.listAll()
      .then((items) => {
        if (Array.isArray(items)) {
          setVendorBuyers(
            items.map((dto) => ({
              id: String(dto.id),
              vendorCode: dto.vendor_code,
              vendorName: dto.vendor_name,
              buyerName: dto.buyer_name,
              buyerEmail: dto.buyer_email || '',
              buyerPhone: dto.buyer_phone || '',
              category: dto.category || 'RM',
              suppliedComponents: dto.supplied_components || [],
              leadTimeDays: dto.lead_time_days || 7,
              city: dto.city || '',
              gstNo: dto.gst_no || ''
            }))
          );
        }
      })
      .catch(() => {});

    weekService.list()
      .then((items) => {
        if (Array.isArray(items)) {
          setWeeks(items.map(dtoToFrontend));
        }
      })
      .catch(() => {});

    monthlyPlanService.getMonthlyPlans()
      .then((plans) => {
        if (Array.isArray(plans)) {
          setMonthlyPlans(plans);
        }
      })
      .catch(() => {});

    mb51Service.getTransactions()
      .then((txs) => {
        if (Array.isArray(txs)) {
          setMb51List(txs);
        }
      })
      .catch(() => {});

    stockService.getStockReport()
      .then((items) => {
        if (Array.isArray(items)) {
          const normalized = items.map((item) => ({
            ...item,
            stockDate: item.stockDate ? normalizeToISODate(item.stockDate) : (item.lastUpdated ? normalizeToISODate(item.lastUpdated) : item.stockDate),
            uploadDate: item.uploadDate ? normalizeToISODate(item.uploadDate) : item.uploadDate
          }));
          setStockList(normalized);

          if (!localStorage.getItem('sap_opening_stock_date')) {
            const activeWithDate = normalized
              .filter((s) => !s.isPreviousUpload && s.stockDate)
              .sort((a, b) => (b.stockDate || '').localeCompare(a.stockDate || ''));
            if (activeWithDate.length > 0 && activeWithDate[0].stockDate) {
              setOpeningStockDate(activeWithDate[0].stockDate);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const weeksForUi = useMemo(() => {
    const has = weeks.some((w) => w.month === selectedMonth);
    return has ? weeks : [...weeks, ...buildStandardMonthWeeks(selectedMonth)];
  }, [weeks, selectedMonth]);

  const generatedMonthsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const has = weeks.some((w) => w.month === selectedMonth);
    if (!has && !generatedMonthsRef.current.has(selectedMonth)) {
      generatedMonthsRef.current.add(selectedMonth);
      weekService.autoGenerate({ month: selectedMonth, overwrite: false })
        .then((createdWeeks) => {
          if (Array.isArray(createdWeeks) && createdWeeks.length > 0) {
            const frontendWeeks = createdWeeks.map(dtoToFrontend);
            setWeeks((prev) => {
              const existingIds = new Set(prev.map((w) => w.id));
              const newWeeks = frontendWeeks.filter((w) => !existingIds.has(w.id));
              return [...prev, ...newWeeks];
            });
          }
        })
        .catch(() => {});
    }
  }, [selectedMonth, weeks]);

  const [selectedWeekId, setSelectedWeekId] = useState<string>('');
  useEffect(() => {
    const monthWeeks = weeksForUi.filter((w) => w.month === selectedMonth);
    if (monthWeeks.length > 0) {
      const exists = monthWeeks.some((w) => w.id === selectedWeekId);
      if (!exists) {
        const defWeek = pickDefaultWeek(monthWeeks, selectedMonth);
        setSelectedWeekId(defWeek ? defWeek.id : monthWeeks[0].id);
      }
    }
  }, [selectedMonth, weeksForUi, selectedWeekId]);

  const lineCapacity = useLineCapacity({
    selectedMonth,
    selectedWeekId,
    weeks: weeksForUi,
    monthlyPlans,
    mb51List,
    boms,
    vendorBuyers,
    stockList,
    vendorDeliverySchedules,
    mondayReviewActions,
    planFreezeList,
    openingStockDate
  });

  const handleSelectMonth = (m: string) => {
    if (!m) return;
    setSelectedMonth(m);
    const mWeeks = weeksForUi.filter((w) => w.month === m);
    const wk = pickDefaultWeek(mWeeks.length > 0 ? mWeeks : buildStandardMonthWeeks(m), m);
    setSelectedWeekId(wk?.id ?? '');
  };

  const goToToday = () => {
    const curM = currentMonthISO();
    setSelectedMonth(curM);
    const mWeeks = weeksForUi.filter((w) => w.month === curM);
    const wk = pickDefaultWeek(mWeeks.length > 0 ? mWeeks : buildStandardMonthWeeks(curM), curM);
    setSelectedWeekId(wk?.id ?? '');
  };

  const rmSummaries = computeRMWeeklyRequirements(
    selectedMonth,
    monthlyPlans,
    weeksForUi,
    boms,
    vendorBuyers,
    mb51List,
    stockList,
    openingStockDate
  );
  const criticalShortagesCount = rmSummaries.filter((s) => s.overallStatus === 'SHORTAGE').length;

  const handleResetData = () => {
    if (
      window.confirm(
        'Clear all Master Data, Monthly Plans, Week Definitions, MB51 Transactions, Stock balances, Delivery Schedules and Action items?'
      )
    ) {
      setBoms([]);
      setVendorBuyers([]);
      setWeeks([]);
      setMonthlyPlans([]);
      setMb51List([]);
      setStockList([]);
      setVendorDeliverySchedules([]);
      setMondayReviewActions([]);
      setPlanFreezeList([]);
      setDeliveryScheduleChangeLogs([]);
      localStorage.clear();
      localStorage.setItem('sap_cleared_dummy_data_v1', 'true');
      window.location.reload();
    }
  };

  const isSuperAdminOrAdmin = Boolean(
    currentUser?.is_superadmin ||
    currentUser?.role_name === 'superadmin' ||
    currentUser?.role_name === 'admin' ||
    (currentUser as any)?.roleCategory === 'admin'
  );

  const permissions = {
    canManageMonthlyPlan: isSuperAdminOrAdmin || currentRole === 'demand_planner',
    canManageWeekDefinitions: isSuperAdminOrAdmin || currentRole === 'demand_planner',
    canManageMB51: isSuperAdminOrAdmin || currentRole === 'demand_planner' || currentRole === 'supply_planner',
    canManageStock: isSuperAdminOrAdmin || currentRole === 'demand_planner' || currentRole === 'supply_planner',
    canManageVendorSchedule: isSuperAdminOrAdmin || currentRole === 'supply_planner',
    canManageBOM: isSuperAdminOrAdmin || currentRole === 'demand_planner' || currentRole === 'supply_planner',
    canManageVendorBuyer: isSuperAdminOrAdmin || currentRole === 'supply_planner',
    canManageLineCapacity: currentRole === 'production'
  };

  return {
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    activeSubView,
    setActiveSubView,
    currentRole,
    setCurrentRole,
    selectedMonth,
    selectedWeekId,
    setSelectedWeekId,
    globalSearchTerm,
    setGlobalSearchTerm,
    boms,
    setBoms,
    vendorBuyers,
    setVendorBuyers,
    weeksForUi,
    setWeeks,
    monthlyPlans,
    setMonthlyPlans,
    mb51List,
    setMb51List,
    stockList,
    setStockList,
    openingStockDate,
    setOpeningStockDate,
    vendorDeliverySchedules,
    setVendorDeliverySchedules,
    mondayReviewActions,
    setMondayReviewActions,
    planFreezeList,
    setPlanFreezeList,
    deliveryScheduleChangeLogs,
    setDeliveryScheduleChangeLogs,
    lineCapacity,
    handleSelectMonth,
    goToToday,
    criticalShortagesCount,
    handleResetData,
    permissions
  };
}

export function getMpsViewTitle(activeSubView: SubViewTab): string {
  switch (activeSubView) {
    case 'supply_chain_one_pager':
      return 'Critical Material Shortages One-Pager (Weekly Supply Chain Stoppage Risk)';
    case 'monday_review_cockpit':
      return 'Monday Review & Seamless Production Cockpit';
    case 'management_loss_report':
      return 'Executive Management Report: Critical Items & Weekly Production Loss Matrix';
    case 'performance_dashboard':
      return 'Performance Dashboard: Monthly Fulfillment, RM Trends & Stock Accuracy';
    case 'update_delivery_schedule':
      return 'Vendor Delivery Schedule Updation & Consolidated RM Matrix (Supply/Buyer)';
    case 'operational_line_capacity':
      return 'Operational Line Capacity & Shift Heatmap';
    case 'weekly_rm_matrix':
      return 'Weekly RM/PM MRP & Shortage Matrix';
    case 'weekly_fg_matrix':
      return 'Weekly FG Supply & Dispatch Matrix';
    case 'monthly_define_weeks':
      return 'Monthly Calendar: Define Week No.';
    case 'monthly_plan_upload':
      return 'Monthly Upload: FG Plan & Prorating';
    case 'monday_mb51_report':
      return 'Monday Upload: SAP MB51 Movement Report';
    case 'monday_stock_report':
      return 'Monday Upload: Stock Report (MB52)';
    case 'master_bom':
      return 'Master Data: BOM Master';
    case 'master_vendor_buyer':
      return 'Master Data: Vendor & Buyer Relationship';
    case 'master_line_capacity':
      return 'Master Data: Line Capacity & Efficiency';
    case 'audit_log':
      return 'System Audit Log';
    default:
      return 'Weekly MRP & Supply Operations';
  }
}
