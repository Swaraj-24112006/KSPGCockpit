import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import AccessDeniedModal from '../shared/components/AccessDeniedModal';
import { getUser } from '../lib/auth';
import {
  getModuleFriendlyName,
  getUserChecklistRole,
  getUserDailyMdRole,
  getUserMpsRole,
  getUserNcmRole,
  hasModuleAccess,
  type AppModule,
} from '../lib/rbac';

export type GuardedModule = AppModule | 'checklist' | 'mps' | 'daily_md' | 'ncm' | 'admin';

export default function ModuleGuard({
  module,
  label,
  children,
}: {
  module: GuardedModule;
  label?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const user = getUser();

  let allowed = true;
  if (module === 'admin') {
    allowed = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
  } else if (module === 'checklist') {
    const isSuper = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
    allowed = isSuper || (hasModuleAccess(user, 'checklist') && getUserChecklistRole(user) !== 'none');
  } else if (module === 'mps') {
    allowed = hasModuleAccess(user, 'mps') && getUserMpsRole(user) !== 'none';
  } else if (module === 'daily_md') {
    const isSuper = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
    allowed = isSuper || (hasModuleAccess(user, 'daily_md') && getUserDailyMdRole(user) !== 'none');
  } else if (module === 'ncm') {
    const isSuper = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
    allowed = isSuper || (hasModuleAccess(user, 'ncm') && getUserNcmRole(user) !== 'none');
  } else if (module !== 'global-dashboard') {
    allowed = !user || hasModuleAccess(user, module);
  }

  if (!allowed) {
    const fallbackName =
      module === 'admin'
        ? 'SuperAdmin Control Center'
        : module === 'checklist'
          ? 'Daily Work Management (DWM)'
          : module === 'mps'
            ? 'MPS Supply Chain & Inventory'
            : module === 'daily_md'
              ? 'Daily MD Report & Executive MIS'
              : module === 'ncm'
                ? 'NCM Quarantine & Quality Control'
                : getModuleFriendlyName(module);

    const goHome = () => navigate('/', { replace: true });
    return (
      <AccessDeniedModal
        isOpen={true}
        moduleName={label || fallbackName}
        onClose={goHome}
        onBackToDashboard={goHome}
      />
    );
  }

  return <>{children}</>;
}
