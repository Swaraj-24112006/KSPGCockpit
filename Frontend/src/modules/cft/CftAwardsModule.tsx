import { canAccessTab, type RoleCategory } from '../../lib/rbac';
import AccessDenied from '../../shared/components/AccessDenied';
import type { Kaizen, PpsrReport } from '../../types';
import CftMonthlyAwards from './CftMonthlyAwards';

interface CftAwardsModuleProps {
  kaizens: Kaizen[];
  ppsrReports: PpsrReport[];
  userRole?: RoleCategory;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  onUpdatePpsrReport: (id: string, updatedFields: Partial<PpsrReport>) => void;
  onNavigateHome?: () => void;
  onNavigateKaizen?: () => void;
}

export default function CftAwardsModule({
  kaizens,
  ppsrReports,
  userRole = 'initiator',
  onUpdateKaizen,
  onUpdatePpsrReport,
  onNavigateHome = () => {},
  onNavigateKaizen = () => {},
}: CftAwardsModuleProps) {
  if (!canAccessTab(userRole, 'cft-awards')) {
    return (
      <AccessDenied
        userRole={userRole}
        attemptedSection="Monthly Best Awards"
        onNavigateHome={onNavigateHome}
        onNavigateKaizen={onNavigateKaizen}
      />
    );
  }

  return (
    <CftMonthlyAwards
      kaizens={kaizens}
      ppsrReports={ppsrReports}
      onUpdateKaizen={onUpdateKaizen}
      onUpdatePpsrReport={onUpdatePpsrReport}
    />
  );
}
