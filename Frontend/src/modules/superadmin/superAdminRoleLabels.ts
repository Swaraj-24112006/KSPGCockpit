import {
  MPS_ROLE_DEFINITIONS,
  CHECKLIST_ROLE_DEFINITIONS,
  DAILY_MD_ROLE_DEFINITIONS,
  NCM_ROLE_DEFINITIONS,
  FIVE_S_ROLE_DEFINITIONS,
  getSafetyDeskRoleBadge,
  getRedFlagRoleBadge,
  normalizeDailyMdRole,
  normalizeFiveSRole,
} from '../../lib/rbac';
import type { BadgeTone } from '../../ui';
import type { RbacMetadata, UserRow } from './types';

export function resolveAllowedRolesForModule(rbacMetadata: RbacMetadata | null, moduleCode: string): string[] {
  const map = rbacMetadata?.module_roles_map || (rbacMetadata as any)?.moduleRolesMap;
  if (map) {
    if (map[moduleCode] && Array.isArray(map[moduleCode])) {
      return map[moduleCode];
    }
    const camel = moduleCode.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
    if (map[camel] && Array.isArray(map[camel])) {
      return map[camel];
    }
  }
  if (moduleCode === 'mps') return ['demand_planner', 'supply_planner', 'production', 'management', 'none'];
  if (moduleCode === 'checklist') return ['coordinator', 'operator', 'none'];
  if (moduleCode === 'daily_md') {
    return [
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
    ];
  }
  if (moduleCode === 'ncm') return ['ncm_coordinator', 'scanner', 'cft_member', 'qa', 'none'];
  if (moduleCode === 'fives') {
    return ['coordinator', 'plant_head', 'mf_manager', 'shift_supervisor', 'team_leader', 'auditor', 'none'];
  }
  if (moduleCode === 'safety_desk') return ['initiator', 'committee', 'coordinator', 'medical_officer', 'none'];
  if (moduleCode === 'redflag') return ['initiator', 'action_owner', 'quality_reviewer', 'coordinator', 'none'];
  return ['initiator', 'committee', 'coordinator', 'admin', 'none'];
}

export function resolveAvailableModules(rbacMetadata: RbacMetadata | null): string[] {
  const list = rbacMetadata?.modules;
  if (list && Array.isArray(list) && list.length > 0) {
    return list.map((m) => m.replace(/([A-Z])/g, '_$1').toLowerCase());
  }
  const map = rbacMetadata?.module_roles_map || (rbacMetadata as any)?.moduleRolesMap;
  if (map) {
    return Object.keys(map).map((m) => m.replace(/([A-Z])/g, '_$1').toLowerCase());
  }
  return ['kaizen', 'ppsr', 'fives', 'safety_desk', 'redflag', 'tpm', 'mps', 'checklist', 'daily_md', 'ncm'];
}

export function getRoleDisplayName(moduleCode: string, roleName: string): string {
  if (roleName === 'none') {
    return 'No access (revoke role)';
  }
  if (moduleCode === 'mps') {
    const def = MPS_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return def.label;
  }
  if (moduleCode === 'checklist') {
    const def = CHECKLIST_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return def.label;
  }
  if (moduleCode === 'daily_md') {
    const normalized = normalizeDailyMdRole(roleName);
    const def = DAILY_MD_ROLE_DEFINITIONS.find((r) => r.id === normalized);
    if (def) return def.label;
  }
  if (moduleCode === 'ncm') {
    const def = NCM_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return def.label;
  }
  if (moduleCode === 'fives') {
    const normalized = normalizeFiveSRole(roleName);
    const def = FIVE_S_ROLE_DEFINITIONS.find((r) => r.id === normalized);
    if (def) return def.label;
  }
  if (moduleCode === 'safety_desk') {
    return getSafetyDeskRoleBadge(roleName).label;
  }
  if (moduleCode === 'redflag') {
    return getRedFlagRoleBadge(roleName).label;
  }
  switch (roleName) {
    case 'initiator':
      return 'Initiator / Operator';
    case 'action_owner':
      return 'Red Flag action owner';
    case 'quality_reviewer':
      return 'Red Flag quality reviewer';
    case 'committee':
      return 'Committee member / reviewer';
    case 'coordinator':
      return 'Module coordinator / lead';
    case 'admin':
      return 'Module administrator';
    default:
      return roleName.charAt(0).toUpperCase() + roleName.slice(1).replace(/_/g, ' ');
  }
}

export function getRoleBadgeTone(moduleCode: string, roleName: string): BadgeTone {
  if (!roleName || roleName === 'none') return 'neutral';
  if (roleName === 'admin' || roleName === 'superadmin') return 'danger';
  if (moduleCode === 'mps') {
    if (roleName === 'demand_planner') return 'info';
    if (roleName === 'supply_planner') return 'warn';
    if (roleName === 'production') return 'ok';
    return 'danger';
  }
  if (moduleCode === 'checklist') {
    return roleName === 'coordinator' ? 'info' : 'ok';
  }
  if (moduleCode === 'daily_md') {
    const nr = normalizeDailyMdRole(roleName);
    if (nr === 'data_admin' || nr === 'plant_head' || nr === 'operation_head') return 'info';
    if (nr === 'production_planner' || nr === 'shift_supervisor' || nr === 'hr_team' || nr === 'procurement_team') return 'warn';
    if (nr === 'mf_manager' || nr === 'production_coordinator' || nr === 'team_leader') return 'ok';
    return 'neutral';
  }
  if (moduleCode === 'ncm') {
    if (roleName === 'ncm_coordinator') return 'info';
    if (roleName === 'qa') return 'ok';
    if (roleName === 'cft_member') return 'warn';
    return 'neutral';
  }
  if (moduleCode === 'fives') {
    const nr = normalizeFiveSRole(roleName);
    if (nr === 'coordinator' || nr === 'plant_head') return 'info';
    if (nr === 'mf_manager' || nr === 'shift_supervisor') return 'warn';
    if (nr === 'team_leader' || nr === 'auditor') return 'ok';
    return 'neutral';
  }
  if (moduleCode === 'safety_desk') {
    if (roleName === 'coordinator') return 'danger';
    if (roleName === 'medical_officer') return 'warn';
    if (roleName === 'committee') return 'info';
    return 'ok';
  }
  if (moduleCode === 'redflag') {
    if (roleName === 'coordinator') return 'danger';
    if (roleName === 'quality_reviewer') return 'warn';
    if (roleName === 'action_owner') return 'info';
    return 'neutral';
  }
  return roleName === 'coordinator' ? 'info' : 'ok';
}

export function getModuleRoleForUser(user: UserRow, moduleCode: string): string {
  const roles = user.module_roles || (user as any).moduleRoles || [];
  const found = roles.find((r: any) => (r.module_code || r.moduleCode) === moduleCode);
  return found ? (found.role_name || found.roleName || 'none') : 'none';
}
