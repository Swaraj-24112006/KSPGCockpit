/**
 * rbac.ts — Role-Based Access Control configuration & utilities
 * ===============================================================
 * Roles:
 *   - 'initiator'   : Can view global SFMS dashboard, Kaizen overview dashboard,
 *                     Log New Kaizen, Monthly Best Awards, End-to-End Flowchart,
 *                     and non-kaizen modules (5S, Red Flag, Safety, PPSR).
 *   - 'committee'   : Can view global SFMS dashboard, Kaizen overview dashboard,
 *                     Committee Review, Impact Point & Closure, Spreadsheet Register,
 *                     Monthly Best Awards, End-to-End Flowchart,
 *                     and non-kaizen modules. (CANNOT log new kaizen).
 *   - 'coordinator' : Kaizen Admin — full access to all kaizen tabs & all modules.
 *   - 'admin'       : Super Administrator — full access to everything.
 */

export type RoleCategory =
  | 'initiator'
  | 'coordinator'
  | 'committee'
  | 'medical_officer'
  | 'action_owner'
  | 'quality_reviewer'
  | 'admin'
  | 'superadmin'
  | 'none';

export type AppModule = 
  | 'global-dashboard' 
  | 'kaizen' 
  | 'redflag' 
  | 'fives' 
  | 'safety' 
  | 'ppsr' 
  | 'cft-awards';

export type KaizenSubTab = 
  | 'dashboard' 
  | 'form' 
  | 'drafts'
  | 'submitted'
  | 'committee' 
  | 'list' 
  | 'cft-awards' 
  | 'impact-tracker' 
  | 'process-flowchart';

export type PpsrSubTab =
  | 'dashboard'
  | 'initiate'
  | 'drafts'
  | 'submitted'
  | 'meeting'
  | 'closure'
  | 'cft-awards'
  | 'register';

/**
 * Access mapping for Kaizen subtabs per role category
 */
export const KAIZEN_TAB_PERMISSIONS: Record<KaizenSubTab, RoleCategory[]> = {
  // Kaizen Overview Dashboard is visible to ALL roles
  'dashboard': ['initiator', 'coordinator', 'committee', 'admin'],

  // Log New Kaizen: Initiator, Coordinator, Admin (Forbidden for Committee)
  'form': ['initiator', 'coordinator', 'admin'],

  // My Drafts: Initiator, Coordinator, Admin
  'drafts': ['initiator', 'coordinator', 'admin'],

  // Submitted Forms (own submitted Kaizens): Initiator, Coordinator, Admin
  'submitted': ['initiator', 'coordinator', 'admin'],

  // Committee Review: Committee, Coordinator, Admin (Forbidden for Initiator)
  'committee': ['committee', 'coordinator', 'admin'],

  // Monthly Best Awards: Kaizen Coordinator & Super Admin ONLY (Forbidden for Initiator and Committee)
  'cft-awards': ['coordinator', 'admin', 'superadmin'],

  // Impact Point & Closure: Committee, Coordinator, Admin (Forbidden for Initiator)
  'impact-tracker': ['committee', 'coordinator', 'admin'],

  // End-to-End Flowchart: ALL roles
  'process-flowchart': ['initiator', 'coordinator', 'committee', 'admin'],

  // Spreadsheet Register: Committee, Coordinator, Admin (Forbidden for Initiator)
  'list': ['committee', 'coordinator', 'admin'],
};

/**
 * Access mapping for PPSR subtabs per role category
 * Rules:
 * - Dashboard: Accessible to all roles with PPSR module access
 * - Initiator: Dashboard + initiating forms & drafts
 * - Committee: Dashboard + committee review ('meeting')
 * - Coordinator / Admin / Superadmin: Full access to all tabs
 */
export const PPSR_TAB_PERMISSIONS: Record<PpsrSubTab, RoleCategory[]> = {
  'dashboard': ['initiator', 'coordinator', 'committee', 'admin', 'superadmin'],
  'initiate': ['initiator', 'coordinator', 'admin', 'superadmin'],
  'drafts': ['initiator', 'coordinator', 'admin', 'superadmin'],
  'submitted': ['initiator', 'coordinator', 'admin', 'superadmin'],
  'meeting': ['committee', 'coordinator', 'admin', 'superadmin'],
  'closure': ['coordinator', 'admin', 'superadmin'],
  'cft-awards': ['coordinator', 'admin', 'superadmin'],
  'register': ['coordinator', 'admin', 'superadmin'],
};

/**
 * Access mapping for top-level modules
 */
export const MODULE_PERMISSIONS: Record<AppModule, RoleCategory[]> = {
  'global-dashboard': ['initiator', 'coordinator', 'committee', 'admin'],
  'kaizen': ['initiator', 'coordinator', 'committee', 'admin'],
  // Monthly Best Awards Module: Kaizen Coordinator & Super Admin ONLY
  'cft-awards': ['coordinator', 'admin', 'superadmin'],
  'redflag': ['initiator', 'coordinator', 'committee', 'admin'],
  'fives': ['initiator', 'coordinator', 'committee', 'admin'],
  'safety': ['initiator', 'coordinator', 'committee', 'admin'],
  'ppsr': ['initiator', 'coordinator', 'committee', 'admin'],
};

/**
 * Check if a role can access a specific PPSR sub-tab
 */
export function canAccessPpsrTab(
  role: RoleCategory = 'initiator',
  tab: PpsrSubTab
): boolean {
  if (role === 'admin' || role === 'coordinator' || role === 'superadmin') {
    return true;
  }
  const tabRoles = PPSR_TAB_PERMISSIONS[tab];
  return tabRoles ? tabRoles.includes(role) : false;
}

/**
 * Check if a role can access a specific module and optional subtab
 */
export function canAccessTab(
  role: RoleCategory = 'initiator',
  module: AppModule | string,
  tab?: KaizenSubTab | PpsrSubTab | string
): boolean {
  if (role === 'admin' || role === 'coordinator' || role === 'superadmin') {
    return true;
  }

  // Check top-level module access
  const moduleRoles = MODULE_PERMISSIONS[module as AppModule];
  if (moduleRoles && !moduleRoles.includes(role)) {
    return false;
  }

  // Check Kaizen sub-tab access
  if (module === 'kaizen' && tab) {
    const tabRoles = KAIZEN_TAB_PERMISSIONS[tab as KaizenSubTab];
    if (tabRoles && !tabRoles.includes(role)) {
      return false;
    }
  }

  // Check PPSR sub-tab access
  if (module === 'ppsr' && tab) {
    const tabRoles = PPSR_TAB_PERMISSIONS[tab as PpsrSubTab];
    if (tabRoles && !tabRoles.includes(role)) {
      return false;
    }
  }

  return true;
}

import type { AuthUser } from './auth';

/**
 * Resolve the user's role specifically for a target module.
 * - If user is superadmin -> 'superadmin'.
 * - If user has an assigned role for moduleCode in user.module_roles -> returns that role.
 * - Otherwise falls back to user.role_category (if assigned) or least-privilege 'initiator'.
 */
export function getUserModuleRole(
  user: AuthUser | null | undefined,
  moduleCode: string
): RoleCategory {
  if (!user) return 'none' as RoleCategory;
  if (
    user.is_superadmin ||
    user.role_category === 'superadmin' ||
    (user as any).isSuperadmin ||
    (user as any).roleCategory === 'superadmin'
  ) {
    return 'superadmin';
  }

  // Normalise module code (e.g. 'cft-awards' maps to 'kaizen', 'safety' maps to 'safety_desk')
  let targetCode = moduleCode;
  if (moduleCode === 'cft-awards') targetCode = 'kaizen';
  if (moduleCode === 'safety') targetCode = 'safety_desk';

  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList) && rolesList.length > 0) {
    const found = rolesList.find((r: any) => {
      const code = (r.module_code || r.moduleCode || '').toLowerCase();
      if (code === targetCode) return true;
      if (code === 'safety_desk' && moduleCode === 'safety') return true;
      if (code === 'kaizen' && moduleCode === 'cft-awards') return true;
      return false;
    });
    if (found) {
      const rName = found.role_name || found.roleName;
      if (rName) {
        return rName as RoleCategory;
      }
    }
    // Explicit module_roles list configured on user, but no role for this module -> No Access
    return 'none' as RoleCategory;
  }

  // Fallback for legacy users with no module_roles array:
  if (targetCode === 'kaizen') {
    return user.role_category || 'initiator';
  }
  return 'none' as RoleCategory;
}

/**
 * Human readable label for role category
 */
export function getRoleBadge(
  role: RoleCategory = 'initiator',
  moduleName?: string
): {
  label: string;
  icon: string;
  colorClass: string;
  description: string;
} {
  const prefix = moduleName ? `${moduleName} ` : '';
  switch (role) {
    case 'initiator':
      return {
        label: moduleName ? `${prefix}Initiator` : 'Kaizen Initiator',
        icon: '👷',
        colorClass: 'bg-ok-tint text-ok-ink border border-ok/30',
        description: 'Can log ideas & view dashboards and flowcharts',
      };
    case 'committee':
      return {
        label: moduleName ? `${prefix}Committee` : 'Committee Reviewer',
        icon: '👥',
        colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
        description: 'Can review items, track impact & manage register',
      };
    case 'coordinator':
      return {
        label: moduleName ? `${prefix}Coordinator` : 'Kaizen Coordinator',
        icon: '⚙️',
        colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
        description: 'Module Coordinator with full administrative control',
      };
    case 'admin':
      return {
        label: moduleName ? `${prefix}Admin` : 'System Admin',
        icon: '🛡️',
        colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
        description: 'Full master access across all modules and settings',
      };
    case 'action_owner':
      return {
        label: moduleName ? `${prefix}Action Owner` : 'Red Flag Action Owner',
        icon: '🛠️',
        colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
        description: 'Handles Stage 2 containment & Stage 3 root cause for assigned Red Flags',
      };
    case 'quality_reviewer':
      return {
        label: moduleName ? `${prefix}Quality Reviewer` : 'Red Flag Quality Reviewer',
        icon: '🔬',
        colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
        description: 'Verifies Stage 2/3 & performs Stage 4 Quality verification',
      };
    case 'superadmin':
      return {
        label: 'Super Administrator',
        icon: '👑',
        colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
        description: 'Global master access across all modules and settings',
      };
    default:
      return {
        label: moduleName ? `${prefix}Initiator` : 'Kaizen Initiator',
        icon: '👷',
        colorClass: 'bg-ok-tint text-ok-ink border border-ok/30',
        description: 'Standard access',
      };
  }
}

// ─── MPS (Supply Chain / Weekly MRP) Role Definitions ────────────────────────
export type MpsRole = 'demand_planner' | 'supply_planner' | 'production' | 'management';

export interface MpsRoleDefinition {
  id: MpsRole;
  label: string;
  shortLabel: string;
  description: string;
  colorClass: string;
  badgeBg: string;
  icon: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
}

export const MPS_ROLE_DEFINITIONS: MpsRoleDefinition[] = [
  {
    id: 'demand_planner',
    label: 'Demand Planner',
    shortLabel: 'Demand',
    description: 'Configure monthly week calendars, upload monthly customer FG plans & review weekly prorated requirements.',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: 'calendar_month',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(56, 189, 248, 0.15)',
    border: 'rgba(56, 189, 248, 0.35)',
    text: 'var(--color-brand)',
  },
  {
    id: 'supply_planner',
    label: 'Supply / Buyer',
    shortLabel: 'Buyer',
    description: 'Maintain vendor-buyer mappings, review RM/PM gross requirements against stock, and track MB51 inward receipts.',
    colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
    badgeBg: 'bg-warn-tint text-warn-ink border border-warn/30',
    icon: 'shopping_cart',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(129, 140, 248, 0.15)',
    border: 'rgba(129, 140, 248, 0.35)',
    text: 'var(--color-brand)',
  },
  {
    id: 'production',
    label: 'Production & Shop Floor',
    shortLabel: 'Production',
    description: 'Monitor weekly FG plan vs actual 101 production receipts and track finished goods dispatches.',
    colorClass: 'bg-ok-tint text-ok-ink border border-ok/30',
    badgeBg: 'bg-ok-tint text-ok-ink border border-ok/30',
    icon: 'precision_manufacturing',
    color: 'var(--color-ok)',
    hexColor: 'var(--color-ok)',
    bg: 'rgba(52, 211, 153, 0.15)',
    border: 'rgba(52, 211, 153, 0.35)',
    text: 'var(--color-ok)',
  },
  {
    id: 'management',
    label: 'Plant Management',
    shortLabel: 'Management',
    description: 'Executive visibility into FG fulfillment, RM shortages by Buyer, and end-to-end supply chain health.',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: 'monitoring',
    color: 'var(--color-warn)',
    hexColor: 'var(--color-warn)',
    bg: 'rgba(251, 191, 36, 0.15)',
    border: 'rgba(251, 191, 36, 0.35)',
    text: 'var(--color-warn)',
  },
];

export function getMpsRoleBadge(role?: string | null): {
  label: string;
  icon: string;
  colorClass: string;
  description: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
} {
  const match = MPS_ROLE_DEFINITIONS.find((r) => r.id === role);
  if (match) {
    return {
      label: match.label,
      icon: match.icon,
      colorClass: match.badgeBg,
      description: match.description,
      color: match.color,
      hexColor: match.hexColor,
      bg: match.bg,
      border: match.border,
      text: match.text,
    };
  }
  if (role === 'superadmin') {
    return {
      label: 'Super Administrator',
      icon: 'admin_panel_settings',
      colorClass: 'bg-danger-tint text-danger-ink border border-danger/30',
      description: 'Global master access across all modules, plans and MPS',
      color: 'var(--color-danger)',
      hexColor: 'var(--color-danger)',
      bg: 'rgba(239, 68, 68, 0.2)',
      border: 'rgba(239, 68, 68, 0.4)',
      text: 'var(--color-danger)',
    };
  }
  return {
    label: 'No Access Assigned',
    icon: 'block',
    colorClass: 'bg-sunken text-ink-muted border border-line',
    description: 'No role assigned for MPS module',
    color: 'var(--color-ink-muted)',
    hexColor: 'var(--color-ink-muted)',
    bg: 'rgba(255, 255, 255, 0.05)',
    border: 'rgba(255, 255, 255, 0.1)',
    text: 'var(--color-ink-muted)',
  };
}

export function getUserMpsRole(user: AuthUser | null | undefined): MpsRole | 'superadmin' | 'none' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => r.module_code === 'mps' || r.moduleCode === 'mps');
    if (found) {
      return (found.role_name || found.roleName) as MpsRole;
    }
  }
  return 'none';
}

// ─── Checklist Daily Work Management RBAC ─────────────────────────────
export type ChecklistRole = 'coordinator' | 'operator';

export interface ChecklistRoleDefinition {
  id: ChecklistRole;
  label: string;
  shortLabel: string;
  description: string;
  colorClass: string;
  badgeBg: string;
  icon: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
}

export const CHECKLIST_ROLE_DEFINITIONS: ChecklistRoleDefinition[] = [
  {
    id: 'coordinator',
    label: 'Coordinator',
    shortLabel: 'Coordinator',
    description: 'Full operational access to all Checklist tabs: Master Plant Portal, Plant Dashboard, Fill Checklist execution & Coordinator Administration.',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: 'user_check',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(168, 85, 247, 0.15)',
    border: 'rgba(168, 85, 247, 0.35)',
    text: 'var(--color-brand-ink)',
  },
  {
    id: 'operator',
    label: 'Operator',
    shortLabel: 'Operator',
    description: 'Restricted execution access: authorized only to perform the Fill Checklist station verification and submit digital checkpoints.',
    colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
    badgeBg: 'bg-warn-tint text-warn-ink border border-warn/30',
    icon: 'smartphone',
    color: 'var(--color-warn)',
    hexColor: 'var(--color-warn)',
    bg: 'rgba(245, 158, 11, 0.15)',
    border: 'rgba(245, 158, 11, 0.35)',
    text: 'var(--color-warn)',
  },
];

export function getChecklistRoleBadge(role?: string | null): {
  label: string;
  icon: string;
  colorClass: string;
  description: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
} {
  const match = CHECKLIST_ROLE_DEFINITIONS.find((r) => r.id === role);
  if (match) {
    return {
      label: match.label,
      icon: match.icon,
      colorClass: match.badgeBg,
      description: match.description,
      color: match.color,
      hexColor: match.hexColor,
      bg: match.bg,
      border: match.border,
      text: match.text,
    };
  }
  if (role === 'superadmin') {
    return {
      label: 'Super Administrator',
      icon: 'admin_panel_settings',
      colorClass: 'bg-danger-tint text-danger-ink border border-danger/30',
      description: 'Global master root access across all Checklist tabs and platform',
      color: 'var(--color-danger)',
      hexColor: 'var(--color-danger)',
      bg: 'rgba(239, 68, 68, 0.2)',
      border: 'rgba(239, 68, 68, 0.4)',
      text: 'var(--color-danger)',
    };
  }
  return {
    label: 'No Access Assigned',
    icon: 'block',
    colorClass: 'bg-sunken text-ink-muted border border-line',
    description: 'No role assigned for Checklist module',
    color: 'var(--color-ink-muted)',
    hexColor: 'var(--color-ink-muted)',
    bg: 'rgba(255, 255, 255, 0.05)',
    border: 'rgba(255, 255, 255, 0.1)',
    text: 'var(--color-ink-muted)',
  };
}

export function getUserChecklistRole(user: AuthUser | null | undefined): ChecklistRole | 'superadmin' | 'none' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList) && rolesList.length > 0) {
    const found = rolesList.find((r: any) => r.module_code === 'checklist' || r.moduleCode === 'checklist');
    if (found) {
      const rName = found.role_name || found.roleName;
      return (rName || 'none') as ChecklistRole | 'none';
    }
    // Explicit module_roles list configured on user, but no role for checklist -> No Access
    return 'none';
  }
  // Fallback for legacy users with no module_roles array:
  if (user.role_category === 'coordinator' || user.role_category === 'admin') {
    return 'coordinator';
  }
  return 'none';
}

// ─── Safety Desk RBAC ─────────────────────────────────────────────────────────
export type SafetyDeskRole = 'initiator' | 'committee' | 'coordinator' | 'medical_officer';

export interface SafetyDeskRoleDefinition {
  id: SafetyDeskRole;
  label: string;
  shortLabel: string;
  description: string;
  colorClass: string;
  badgeBg: string;
  icon: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
}

export const SAFETY_DESK_ROLE_DEFINITIONS: SafetyDeskRoleDefinition[] = [
  {
    id: 'initiator',
    label: 'Safety Initiator',
    shortLabel: 'Initiator',
    description: 'Raise Safety Observations & Near Miss reports, manage drafts, respond to clarifications, and track own submissions.',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: '👷',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(56, 189, 248, 0.15)',
    border: 'rgba(56, 189, 248, 0.35)',
    text: 'var(--color-brand-ink)',
  },
  {
    id: 'committee',
    label: 'Safety Review Committee',
    shortLabel: 'Committee',
    description: 'Review submitted safety reports in the shared queue, cast individual committee decisions, and request clarification.',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: '👥',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(129, 140, 248, 0.15)',
    border: 'rgba(129, 140, 248, 0.35)',
    text: 'var(--color-brand-ink)',
  },
  {
    id: 'coordinator',
    label: 'Safety Coordinator',
    shortLabel: 'Coordinator',
    description: 'Manage Safety workflow operations, committee policy, investigation/5-Why, CAPA closure, reopening, and audit history.',
    colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
    badgeBg: 'bg-warn-tint text-warn-ink border border-warn/30',
    icon: '🛡️',
    color: 'var(--color-warn)',
    hexColor: 'var(--color-warn)',
    bg: 'rgba(245, 158, 11, 0.15)',
    border: 'rgba(245, 158, 11, 0.35)',
    text: 'var(--color-warn)',
  },
  {
    id: 'medical_officer',
    label: 'Medical Officer (OHC)',
    shortLabel: 'Medical Officer',
    description: 'Create & submit Accident/Medical reports, record injury/treatment/return-to-duty details, and provide medical clarifications.',
    colorClass: 'bg-ok-tint text-ok-ink border border-ok/30',
    badgeBg: 'bg-ok-tint text-ok-ink border border-ok/30',
    icon: '🩺',
    color: 'var(--color-ok)',
    hexColor: 'var(--color-ok)',
    bg: 'rgba(16, 185, 129, 0.15)',
    border: 'rgba(16, 185, 129, 0.35)',
    text: 'var(--color-ok)',
  },
];

export function getSafetyDeskRoleBadge(role?: SafetyDeskRole | 'superadmin' | 'none' | string) {
  const match = SAFETY_DESK_ROLE_DEFINITIONS.find((r) => r.id === role);
  if (match) {
    return match;
  }
  if (role === 'superadmin') {
    return {
      label: 'Super Administrator',
      shortLabel: 'SuperAdmin',
      description: 'Global master root access across Safety Desk and Red Flag modules',
      colorClass: 'bg-danger-tint text-danger-ink border border-danger/30',
      badgeBg: 'bg-danger-tint text-danger-ink border border-danger/30',
      icon: '⚡',
      color: 'var(--color-danger)',
      hexColor: 'var(--color-danger)',
      bg: 'rgba(239, 68, 68, 0.2)',
      border: 'rgba(239, 68, 68, 0.4)',
      text: 'var(--color-danger)',
    };
  }
  if (role && role !== 'none') {
    return {
      label: role.charAt(0).toUpperCase() + role.slice(1).replace(/_/g, ' '),
      shortLabel: role,
      description: 'Assigned Safety Desk role',
      colorClass: 'bg-sunken text-ink-muted border border-line',
      badgeBg: 'bg-sunken text-ink-muted border border-line',
      icon: '👤',
      color: 'var(--color-ink-muted)',
      hexColor: 'var(--color-ink-muted)',
      bg: 'rgba(148, 163, 184, 0.15)',
      border: 'rgba(148, 163, 184, 0.35)',
      text: 'var(--color-ink-muted)',
    };
  }
  return {
    label: 'No Access',
    shortLabel: 'No Access',
    description: 'No access to Safety Desk or Red Flag modules',
    colorClass: 'bg-sunken text-ink-muted border border-line',
    badgeBg: 'bg-sunken text-ink-muted border border-line',
    icon: '🚫',
    color: 'var(--color-ink-muted)',
    hexColor: 'var(--color-ink-muted)',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.25)',
    text: 'var(--color-danger)',
  };
}

export function getUserSafetyDeskRole(user: AuthUser | null | undefined): SafetyDeskRole | 'superadmin' | 'none' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => r.module_code === 'safety_desk' || r.moduleCode === 'safety_desk');
    if (found) {
      const rName = found.role_name || found.roleName;
      return (rName || 'none') as SafetyDeskRole | 'none';
    }
  }
  return 'none';
}

// ─── Red Flag Portal Role Definitions ────────────────────────────────────────
export type RedFlagModuleRole = 'initiator' | 'action_owner' | 'quality_reviewer' | 'coordinator' | 'none';

export interface RedFlagRoleDefinition {
  id: RedFlagModuleRole;
  label: string;
  shortLabel: string;
  description: string;
  colorClass: string;
  badgeBg: string;
  icon: string;
  color: string;
  hexColor: string;
  bg: string;
  border: string;
  text: string;
}

export const REDFLAG_ROLE_DEFINITIONS: RedFlagRoleDefinition[] = [
  {
    id: 'initiator',
    label: 'Red Flag Initiator',
    shortLabel: 'Initiator',
    description: 'Raises Stage 1 Red Flags, tracks own submissions & adds clarifications',
    colorClass: 'bg-ok-tint text-ok-ink border border-ok/30',
    badgeBg: 'bg-ok-tint text-ok-ink border border-ok/30',
    icon: '🚩',
    color: 'var(--color-ok)',
    hexColor: 'var(--color-ok)',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.25)',
    text: 'var(--color-ok)',
  },
  {
    id: 'action_owner',
    label: 'Red Flag Action Owner',
    shortLabel: 'Action Owner',
    description: 'Completes Stage 2 Containment & Stage 3 Root Cause for assigned flags',
    colorClass: 'bg-warn-tint text-warn-ink border border-warn/30',
    badgeBg: 'bg-warn-tint text-warn-ink border border-warn/30',
    icon: '🛠️',
    color: 'var(--color-warn)',
    hexColor: 'var(--color-warn)',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.25)',
    text: 'var(--color-warn)',
  },
  {
    id: 'quality_reviewer',
    label: 'Red Flag Quality Reviewer',
    shortLabel: 'Quality Reviewer',
    description: 'Reviews completed actions, performs Stage 4 QA verification & returns for rework',
    colorClass: 'bg-brand-tint text-brand-ink border border-brand/30',
    badgeBg: 'bg-brand-tint text-brand-ink border border-brand/30',
    icon: '🔬',
    color: 'var(--color-brand)',
    hexColor: 'var(--color-brand)',
    bg: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(56, 189, 248, 0.25)',
    text: 'var(--color-brand-ink)',
  },
  {
    id: 'coordinator',
    label: 'Red Flag Coordinator',
    shortLabel: 'Coordinator',
    description: 'Full Red Flag administration: cross-stage oversight, reassign, reopen & audit logs',
    colorClass: 'bg-danger-tint text-danger-ink border border-danger/30',
    badgeBg: 'bg-danger-tint text-danger-ink border border-danger/30',
    icon: '👑',
    color: 'var(--color-danger)',
    hexColor: 'var(--color-danger)',
    bg: 'rgba(244, 63, 94, 0.12)',
    border: 'rgba(244, 63, 94, 0.25)',
    text: 'var(--color-danger-ink)',
  },
];

export function getRedFlagRoleBadge(role: RedFlagModuleRole | string = 'none'): RedFlagRoleDefinition {
  const match = REDFLAG_ROLE_DEFINITIONS.find((r) => r.id === role);
  if (match) return match;
  return {
    id: 'none',
    label: 'No Access',
    shortLabel: 'No Access',
    description: 'No access to the Red Flag Quality Portal',
    colorClass: 'bg-sunken text-ink-muted border border-line',
    badgeBg: 'bg-sunken text-ink-muted border border-line',
    icon: '🚫',
    color: 'var(--color-ink-muted)',
    hexColor: 'var(--color-ink-muted)',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.25)',
    text: 'var(--color-ink-muted)',
  };
}

export function getUserRedFlagRole(user: AuthUser | null | undefined): RedFlagModuleRole | 'superadmin' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const rf = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'redflag');
    if (rf) {
      return ((rf.role_name || rf.roleName || 'none') as RedFlagModuleRole);
    }
  }
  return 'none';
}



export type DailyMdRole =
  | 'data_admin'
  | 'plant_head'
  | 'operation_head'
  | 'production_planner'
  | 'mf_manager'
  | 'production_coordinator'
  | 'shift_supervisor'
  | 'team_leader'
  | 'hr_team'
  | 'procurement_team'
  | 'none';

export interface DailyMdRoleDefinition {
  id: DailyMdRole;
  label: string;
  shortLabel: string;
  description: string;
}

export const DAILY_MD_ROLE_DEFINITIONS: DailyMdRoleDefinition[] = [
  {
    id: 'data_admin',
    label: 'Data Admin',
    shortLabel: 'Data Admin',
    description: 'Plant-wide (ALL MFs, ALL Shifts) — Full governance across all 17 views, Data Hub, workflow approvals, exports, and users.',
  },
  {
    id: 'plant_head',
    label: 'Plant Head',
    shortLabel: 'Plant Head',
    description: 'Plant-wide (ALL MFs, ALL Shifts) — Full operational governance, Data Hub uploads, workflow actions, and executive exports.',
  },
  {
    id: 'operation_head',
    label: 'Operation Head',
    shortLabel: 'Operation Head',
    description: 'Plant-wide (ALL MFs, ALL Shifts) — Read-only oversight across operational KPIs, Control Tower, RMPM, CRM, and Inventory.',
  },
  {
    id: 'production_planner',
    label: 'Production Planner',
    shortLabel: 'Planner',
    description: 'Plant-wide (ALL MFs, ALL Shifts) — Data Hub scheduling, monthly DBs, Inventory Control Tower, and CRM rollover runs.',
  },
  {
    id: 'mf_manager',
    label: 'Mini Factory Manager',
    shortLabel: 'MF Manager',
    description: 'Assigned Mini Factory only — Manage 4M/To Do, Manpower Calc & OT ARF, shift entry, Inventory Tower, and Data Hub params.',
  },
  {
    id: 'production_coordinator',
    label: 'Production Coordinator',
    shortLabel: 'Prod. Coordinator',
    description: 'Assigned Mini Factory only — Manage 4M/To Do, Biometric Manpower follow-up, shift entry, Inventory Tower, and Data Hub.',
  },
  {
    id: 'shift_supervisor',
    label: 'Shift Supervisor',
    shortLabel: 'Shift Supervisor',
    description: 'Assigned MF(s) & Shift (A/B/C/All) — Verify shift production entries, log/edit 4M To Do issues, and view shift KPIs.',
  },
  {
    id: 'team_leader',
    label: 'Team Leader',
    shortLabel: 'Team Leader',
    description: 'Assigned Mini Factory and Shift (A/B/C/All) only — Submit shift production entries and log/edit shift 4M issues.',
  },
  {
    id: 'hr_team',
    label: 'HR Team Member',
    shortLabel: 'HR Team',
    description: 'Plant-wide — Manage Biometric Manpower attendance, HR follow-ups, and upload biometric attendance files in Data Hub.',
  },
  {
    id: 'procurement_team',
    label: 'Purchase & Procurement Team',
    shortLabel: 'Procurement',
    description: 'Plant-wide — Manage RMPM Monitoring, Inventory Control Tower escalations, and upload RMPM / RM / BOM / Open PO datasets.',
  },
];

const DAILY_MD_LEGACY_ALIAS_MAP: Record<string, DailyMdRole> = {
  coordinator: 'data_admin',
  admin: 'data_admin',
  demand_planner: 'production_planner',
  operator: 'operation_head',
};

const DAILY_MD_VALID_ROLES = new Set<DailyMdRole>([
  'data_admin',
  'plant_head',
  'operation_head',
  'production_planner',
  'mf_manager',
  'production_coordinator',
  'shift_supervisor',
  'team_leader',
  'hr_team',
  'procurement_team',
  'none',
]);

export function normalizeDailyMdRole(rawRole?: string): DailyMdRole {
  const low = String(rawRole || '').trim().toLowerCase();
  if (!low || low === 'none') return 'none';
  if (DAILY_MD_VALID_ROLES.has(low as DailyMdRole)) return low as DailyMdRole;
  return DAILY_MD_LEGACY_ALIAS_MAP[low] || 'none';
}

export function getDailyMdRoleBadge(role: DailyMdRole | 'superadmin' | string = 'none'): {
  label: string;
  shortLabel: string;
  description: string;
} {
  if (role === 'superadmin') {
    return {
      label: 'SuperAdmin Root',
      shortLabel: 'SuperAdmin',
      description: 'Global unrestricted access across Daily MD Report & Executive MIS.',
    };
  }
  const normalized = normalizeDailyMdRole(role);
  const match = DAILY_MD_ROLE_DEFINITIONS.find((r) => r.id === normalized);
  if (match) return match;
  return {
    label: 'No Access',
    shortLabel: 'No Access',
    description: 'No access assigned to Daily MD Report.',
  };
}

export function getUserDailyMdRole(user: AuthUser | null | undefined): DailyMdRole | 'superadmin' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'daily_md');
    if (found) {
      return normalizeDailyMdRole(found.role_name || found.roleName || 'none');
    }
  }
  return 'none';
}

export function getUserDailyMdMiniFactory(user: AuthUser | null | undefined): string {
  if (!user) return 'ALL';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'ALL';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'daily_md');
    if (found) {
      const mfs: any = found.mini_factories || found.miniFactories;
      if (Array.isArray(mfs) && mfs.length > 0) {
        return mfs.join(',');
      }
      if (found.mini_factory || found.miniFactory) {
        return found.mini_factory || found.miniFactory;
      }
    }
  }
  return user.mini_factory || 'MF1';
}

export function getUserDailyMdMiniFactories(user: AuthUser | null | undefined): string[] {
  const raw = getUserDailyMdMiniFactory(user);
  return String(raw || 'ALL')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getUserDailyMdShift(user: AuthUser | null | undefined): string {
  if (!user) return 'ALL';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'ALL';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'daily_md');
    if (found) {
      const shArr: any = found.shifts;
      if (Array.isArray(shArr) && shArr.length > 0) {
        const clean = shArr
          .map((s: any) => String(s || '').trim().toUpperCase())
          .filter((s: string) => s === 'A' || s === 'B' || s === 'C' || s === 'ALL');
        if (clean.includes('ALL') || clean.length === 3) return 'ALL';
        if (clean.length > 0) return clean.join(',');
      }
      if (found.shift) {
        const parts = String(found.shift)
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter((s) => s === 'A' || s === 'B' || s === 'C' || s === 'ALL');
        if (parts.includes('ALL') || parts.length === 3) return 'ALL';
        if (parts.length > 0) return parts.join(',');
      }
    }
  }
  return 'ALL';
}

export function getUserDailyMdShifts(user: AuthUser | null | undefined): string[] {
  const raw = getUserDailyMdShift(user);
  return String(raw || 'ALL')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

export type NcmRole =
  | 'ncm_coordinator'
  | 'scanner'
  | 'cft_member'
  | 'qa'
  | 'none';

export interface NcmRoleDefinition {
  id: Exclude<NcmRole, 'none'>;
  label: string;
  shortLabel: string;
  description: string;
}

export const NCM_ROLE_DEFINITIONS: NcmRoleDefinition[] = [
  {
    id: 'ncm_coordinator',
    label: 'NCM Coordinator',
    shortLabel: 'Coordinator',
    description: 'Manage material master, records, CFT member assignments, workflow monitoring, and reports. Cannot bypass QA approval.',
  },
  {
    id: 'scanner',
    label: 'Scanner',
    shortLabel: 'Scanner',
    description: 'Perform inward and outward scans, view material details and scan history. Outward scan allowed only after QA approval.',
  },
  {
    id: 'cft_member',
    label: 'CFT Member',
    shortLabel: 'CFT Member',
    description: 'Access assigned NCM cases, conduct CFT meetings, record observations, manage action items, attach evidence, and submit outcome to QA.',
  },
  {
    id: 'qa',
    label: 'QA',
    shortLabel: 'QA',
    description: 'Review completed CFT meetings, record final quality decision (Approve, Reject, Hold, or Return to CFT) and add remarks.',
  },
];

export function getNcmRoleBadge(role: NcmRole | 'superadmin' | string = 'none'): {
  label: string;
  shortLabel: string;
  description: string;
} {
  if (role === 'superadmin') {
    return {
      label: 'SuperAdmin Root',
      shortLabel: 'SuperAdmin',
      description: 'Global unrestricted access across NCM Quarantine & Quality Control.',
    };
  }
  const match = NCM_ROLE_DEFINITIONS.find((r) => r.id === role);
  if (match) return match;
  return {
    label: 'No Access',
    shortLabel: 'No Access',
    description: 'No access assigned to NCM Quarantine & Quality Control.',
  };
}

export function getUserNcmRole(user: AuthUser | null | undefined): NcmRole | 'superadmin' {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'superadmin';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'ncm');
    if (found) {
      return (found.role_name || found.roleName || 'none') as NcmRole;
    }
  }
  return 'none';
}

// ── 5S Central Auditing & CAPA Role Governance (FIVES_RBAC.md) ───────────────

export type FiveSRole =
  | 'coordinator'
  | 'plant_head'
  | 'mf_manager'
  | 'shift_supervisor'
  | 'team_leader'
  | 'auditor'
  | 'none';

export interface FiveSRoleDefinition {
  id: Exclude<FiveSRole, 'none'>;
  label: string;
  shortLabel: string;
  description: string;
  scopeKind: 'plant' | 'factory' | 'factory_shift';
}

export const FIVE_S_ROLE_DEFINITIONS: FiveSRoleDefinition[] = [
  {
    id: 'coordinator',
    label: '5S Coordinator',
    shortLabel: 'Coordinator',
    description:
      'Plant-wide 5S owner: full floor governance, Standards & Setup, repeating schedules, shift assignments, manager-escalated CAPA sign-off, and CSV reports.',
    scopeKind: 'plant',
  },
  {
    id: 'plant_head',
    label: 'Plant Head',
    shortLabel: 'Plant Head',
    description:
      'Plant-wide executive oversight: dashboards, leaderboards, random audits, and Gemba reality-check overrides (-20 pt mismatch penalty).',
    scopeKind: 'plant',
  },
  {
    id: 'mf_manager',
    label: 'Minifactory Manager',
    shortLabel: 'MF Manager',
    description:
      'Scoped to assigned Mini-Factory (all shifts): dashboards, zone leaderboards, and escalated CAPA post-escalation closure proof.',
    scopeKind: 'factory',
  },
  {
    id: 'shift_supervisor',
    label: 'Shift Supervisor',
    shortLabel: 'Shift Supervisor',
    description:
      'Scoped to assigned Mini-Factory and Shift(s): verifies Team Leader closures (approve/reject) and escalates overdue or stubborn tickets.',
    scopeKind: 'factory_shift',
  },
  {
    id: 'team_leader',
    label: 'Team Leader',
    shortLabel: 'Team Leader',
    description:
      'Scoped to assigned Mini-Factory and Shift(s): views own area health and uploads live After-photo closure proof for assigned findings.',
    scopeKind: 'factory_shift',
  },
  {
    id: 'auditor',
    label: '5S Auditor',
    shortLabel: 'Auditor',
    description:
      'Scoped to assigned Mini-Factory and Shift(s): executes Planned scheduled audits, Random checks, and Quick spot tickets using live camera capture.',
    scopeKind: 'factory_shift',
  },
];

const FIVE_S_LEGACY_ALIAS_MAP: Record<string, FiveSRole> = {
  admin: 'coordinator',
  committee: 'shift_supervisor',
  initiator: 'auditor',
};

const FIVE_S_VALID_ROLES = new Set<FiveSRole>([
  'coordinator',
  'plant_head',
  'mf_manager',
  'shift_supervisor',
  'team_leader',
  'auditor',
  'none',
]);

export function normalizeFiveSRole(rawRole?: string | null): FiveSRole {
  const low = (rawRole || 'none').toLowerCase().trim();
  if (FIVE_S_LEGACY_ALIAS_MAP[low]) return FIVE_S_LEGACY_ALIAS_MAP[low];
  if (FIVE_S_VALID_ROLES.has(low as FiveSRole)) return low as FiveSRole;
  return 'none';
}

export function getFiveSRoleBadge(role: FiveSRole | string = 'none'): {
  label: string;
  shortLabel: string;
  description: string;
} {
  const normalized = normalizeFiveSRole(role);
  const match = FIVE_S_ROLE_DEFINITIONS.find((r) => r.id === normalized);
  if (match) return match;
  return {
    label: 'No Access',
    shortLabel: 'No Access',
    description: 'No access assigned to 5S Central Auditing.',
  };
}

export function getUserFiveSRole(user: AuthUser | null | undefined): FiveSRole {
  if (!user) return 'none';
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return 'coordinator';
  }
  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  if (Array.isArray(rolesList)) {
    const found = rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'fives');
    if (found) {
      return normalizeFiveSRole(found.role_name || found.roleName || 'none');
    }
  }
  return 'none';
}

export function getUserFiveSMiniFactories(user: AuthUser | null | undefined): string[] {
  if (!user) return [];
  const role = getUserFiveSRole(user);
  if (role === 'none') return [];
  if (role === 'coordinator' || role === 'plant_head') return ['ALL'];

  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  const found = Array.isArray(rolesList)
    ? rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'fives')
    : undefined;

  const rawList: string[] = found
    ? (Array.isArray(found.mini_factories) && found.mini_factories.length > 0
        ? found.mini_factories
        : Array.isArray(found.miniFactories) && found.miniFactories.length > 0
          ? found.miniFactories
          : [found.mini_factory || found.miniFactory || user.mini_factory || 'MF1'])
    : [user.mini_factory || 'MF1'];

  const normalized = rawList
    .map((m) => {
      const up = String(m || '').trim().toUpperCase();
      if (up === 'MACH' || up === 'MC' || up === 'MACHINING') return 'M/C';
      return up;
    })
    .filter(Boolean);

  if (normalized.includes('ALL')) {
    if (role === 'auditor') return ['ALL'];
    const fb = String(user.mini_factory || 'MF1').trim().toUpperCase();
    return [fb && fb !== 'ALL' ? (fb === 'MACH' || fb === 'MC' ? 'M/C' : fb) : 'MF1'];
  }
  return Array.from(new Set(normalized.length > 0 ? normalized : ['MF1']));
}

export function getUserFiveSShifts(user: AuthUser | null | undefined): string[] {
  if (!user) return [];
  const role = getUserFiveSRole(user);
  if (role === 'none') return [];
  if (role === 'coordinator' || role === 'plant_head' || role === 'mf_manager') return ['ALL'];

  const rolesList: any[] = user.module_roles || (user as any).moduleRoles || [];
  const found = Array.isArray(rolesList)
    ? rolesList.find((r: any) => (r.module_code || r.moduleCode || '').toLowerCase() === 'fives')
    : undefined;

  const rawShifts: string[] = found
    ? (Array.isArray(found.shifts) && found.shifts.length > 0
        ? found.shifts
        : String(found.shift || 'ALL').split(','))
    : ['ALL'];

  const cleaned = rawShifts
    .map((s) => String(s || '').trim().toUpperCase())
    .map((s) => (s.startsWith('SHIFT ') ? s.slice(6).trim() : s))
    .filter((s) => s === 'ALL' || s === 'A' || s === 'B' || s === 'C');

  if (cleaned.includes('ALL') || (cleaned.includes('A') && cleaned.includes('B') && cleaned.includes('C'))) {
    return ['ALL'];
  }
  if (cleaned.length > 0) return Array.from(new Set(cleaned));
  return role === 'auditor' ? ['ALL'] : ['A'];
}

/**
 * Check if the user has authorization to access a given module.
 * Returns false if the user has 'none' (No Access) or is not assigned to the module.
 * SuperAdmin always returns true.
 */
export function hasModuleAccess(
  user: AuthUser | null | undefined,
  moduleCode: string
): boolean {
  if (!user) return false;
  if (user.is_superadmin || user.role_category === 'superadmin' || (user as any).isSuperadmin) {
    return true;
  }
  if (moduleCode === 'mps') {
    return getUserMpsRole(user) !== 'none';
  }
  if (moduleCode === 'checklist') {
    return getUserChecklistRole(user) !== 'none';
  }
  if (moduleCode === 'redflag') {
    return getUserRedFlagRole(user) !== 'none';
  }
  if (moduleCode === 'safety') {
    return getUserSafetyDeskRole(user) !== 'none';
  }
  if (moduleCode === 'daily_md' || moduleCode === 'daily-md') {
    return getUserDailyMdRole(user) !== 'none';
  }
  if (moduleCode === 'ncm') {
    return getUserNcmRole(user) !== 'none';
  }
  if (moduleCode === 'fives') {
    return getUserFiveSRole(user) !== 'none';
  }
  if (moduleCode === 'cft-awards') {
    const kaizenRole = getUserModuleRole(user, 'kaizen');
    return kaizenRole === 'coordinator' || kaizenRole === 'admin' || kaizenRole === 'superadmin';
  }
  const role = getUserModuleRole(user, moduleCode);
  return role !== 'none';
}

/**
 * Human-readable friendly display name for modules.
 */
export function getModuleFriendlyName(moduleCode: string): string {
  switch (moduleCode) {
    case 'kaizen':
      return 'Kaizen Continuous Improvement';
    case 'ppsr':
      return 'PPSR Root Cause Problem Solving';
    case 'fives':
      return '5S Workplace Audit & Standards';
    case 'safety':
      return 'Safety Incident Tracker';
    case 'redflag':
      return 'Red Flag Quality Alert System';
    case 'safety_desk':
      return 'Safety & Red Flag Desk';
    case 'tpm':
      return 'TPM Total Productive Maintenance';
    case 'mps':
      return 'MPS Supply Chain & Inventory';
    case 'ford':
      return 'Ford FG Traceability & Dispatch';
    case 'checklist':
      return 'Checklist Daily Work Management';
    case 'daily_md':
    case 'daily-md':
      return 'Daily MD Report & Executive MIS';
    case 'ncm':
      return 'NCM Quarantine & Quality Control';
    case 'cft-awards':
      return 'CFT Monthly Best Awards';
    case 'sfc':
      return 'Shop Floor Control (SFC)';
    case 'dwm':
      return 'Daily Work Management (DWM)';
    default:
      return moduleCode.toUpperCase();
  }
}
