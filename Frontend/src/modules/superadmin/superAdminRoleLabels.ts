
import {
  MPS_ROLE_DEFINITIONS,
  CHECKLIST_ROLE_DEFINITIONS,
  getSafetyDeskRoleBadge,
  getRedFlagRoleBadge,
  DAILY_MD_ROLE_DEFINITIONS,
} from '../../lib/rbac';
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
  if (moduleCode === 'daily_md') return ['operator', 'mf_manager', 'demand_planner', 'coordinator', 'none'];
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
  return ['kaizen', 'ppsr', 'fives', 'safety_desk', 'redflag', 'tpm', 'mps', 'checklist', 'daily_md'];
}

export function getRoleDisplayName(moduleCode: string, roleName: string): string {
  if (roleName === 'none') {
    return '🚫 No Access (Revoke Role)';
  }
  if (moduleCode === 'mps') {
    const def = MPS_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return `${def.icon} ${def.label}`;
  }
  if (moduleCode === 'checklist') {
    const def = CHECKLIST_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return `${def.icon} ${def.label}`;
  }
  if (moduleCode === 'daily_md') {
    const def = DAILY_MD_ROLE_DEFINITIONS.find((r) => r.id === roleName);
    if (def) return def.label;
  }
  if (moduleCode === 'safety_desk') {
    const def = getSafetyDeskRoleBadge(roleName);
    return `${def.icon} ${def.label}`;
  }
  if (moduleCode === 'redflag') {
    const def = getRedFlagRoleBadge(roleName);
    return `${def.icon} ${def.label}`;
  }
  switch (roleName) {
    case 'initiator':
      return '👷 Initiator / Operator';
    case 'action_owner':
      return '🛠️ Red Flag Action Owner';
    case 'quality_reviewer':
      return '🔬 Red Flag Quality Reviewer';
    case 'committee':
      return '👥 Committee Member / Reviewer';
    case 'coordinator':
      return '⚙️ Module Coordinator / Lead';
    case 'admin':
      return '🛡️ Module Administrator';
    default:
      return roleName.charAt(0).toUpperCase() + roleName.slice(1).replace(/_/g, ' ');
  }
}

export function getModuleRoleForUser(user: UserRow, moduleCode: string): string {
  const roles = user.module_roles || (user as any).moduleRoles || [];
  const found = roles.find((r: any) => (r.module_code || r.moduleCode) === moduleCode);
  return found ? (found.role_name || found.roleName || 'none') : 'none';
}
