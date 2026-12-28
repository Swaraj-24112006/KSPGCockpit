import type { AuthUser } from '../../lib/auth';

function normalizeModuleRoles(rawRoles: unknown): NonNullable<AuthUser['module_roles']> {
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles.map((r: any) => {
    const mini_factory = r.miniFactory || r.mini_factory || 'MF1';
    const rawMfs = r.miniFactories || r.mini_factories;
    const mini_factories = Array.isArray(rawMfs)
      ? rawMfs
      : String(mini_factory).split(',').map((s) => s.trim()).filter(Boolean);
    const shift = r.shift || 'ALL';
    const rawShifts = r.shifts;
    const shifts = Array.isArray(rawShifts)
      ? rawShifts
      : String(shift).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    return {
      id: r.id,
      module_code: r.moduleCode || r.module_code || '',
      moduleCode: r.moduleCode || r.module_code || '',
      module_display: r.moduleDisplay || r.module_display || '',
      role_name: r.roleName || r.role_name || 'initiator',
      roleName: r.roleName || r.role_name || 'initiator',
      role_display: r.roleDisplay || r.role_display || '',
      mini_factory,
      miniFactory: mini_factory,
      mini_factories,
      miniFactories: mini_factories,
      shift,
      shifts,
      assigned_at: r.assignedAt || r.assigned_at,
    };
  });
}

export function parseLoginUser(rawFromLogin: any, cleanUsername: string): AuthUser {
  if (!rawFromLogin) {
    return {
      id: 0,
      username: cleanUsername,
      email: '',
      first_name: '',
      last_name: '',
      full_name: cleanUsername,
      employee_id: '',
      department: '',
      designation: '',
      plant: '',
      mini_factory: 'MF1',
      role_name: 'initiator',
      role_category: 'initiator',
      is_superadmin: false,
      must_change_password: false,
    };
  }

  const isSuper = Boolean(
    rawFromLogin.is_superadmin ||
      rawFromLogin.isSuperadmin ||
      rawFromLogin.role_category === 'superadmin' ||
      rawFromLogin.roleCategory === 'superadmin' ||
      rawFromLogin.role_name === 'superadmin' ||
      rawFromLogin.roleName === 'superadmin'
  );

  const rawCategory = rawFromLogin.roleCategory || rawFromLogin.role_category;
  const roleName =
    rawFromLogin.roleDetail?.name ||
    rawFromLogin.role_detail?.name ||
    rawFromLogin.roleName ||
    rawFromLogin.role_name ||
    '';

  let category: 'initiator' | 'coordinator' | 'committee' | 'admin' | 'superadmin' = 'initiator';
  if (isSuper) category = 'superadmin';
  else if (rawCategory === 'admin' || roleName === 'admin') category = 'admin';
  else if (rawCategory === 'coordinator' || roleName === 'kaizen_lead') category = 'coordinator';
  else if (
    rawCategory === 'committee' ||
    roleName === 'reviewer' ||
    roleName === 'cft_member' ||
    roleName === 'verifier'
  ) {
    category = 'committee';
  }

  const roles = normalizeModuleRoles(rawFromLogin.moduleRoles || rawFromLogin.module_roles || []);

  return {
    id: rawFromLogin.id,
    username: rawFromLogin.username || cleanUsername,
    email: rawFromLogin.email || '',
    first_name: rawFromLogin.firstName || rawFromLogin.first_name || '',
    last_name: rawFromLogin.lastName || rawFromLogin.last_name || '',
    full_name:
      rawFromLogin.fullName ||
      rawFromLogin.full_name ||
      `${rawFromLogin.firstName || rawFromLogin.first_name || ''} ${rawFromLogin.lastName || rawFromLogin.last_name || ''}`.trim() ||
      cleanUsername,
    employee_id: rawFromLogin.employeeId || rawFromLogin.employee_id || '',
    department: rawFromLogin.department || '',
    designation: rawFromLogin.designation || '',
    plant: rawFromLogin.plant || '',
    mini_factory: rawFromLogin.mini_factory || rawFromLogin.miniFactory || 'MF1',
    role_name: roleName,
    role_category: category,
    is_superadmin: isSuper,
    must_change_password: Boolean(rawFromLogin.must_change_password || rawFromLogin.mustChangePassword),
    is_active_employee: rawFromLogin.is_active_employee ?? true,
    module_roles: roles,
    moduleRoles: roles,
  };
}
