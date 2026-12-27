import type { AuthUser } from '../../../lib/auth';
import {
  getUserFiveSMiniFactories,
  getUserFiveSRole,
  getUserFiveSShifts,
  type FiveSRole,
} from '../../../lib/rbac';

export interface FiveSUserContext {
  id: number;
  username: string;
  display_name: string;
  five_s_role: FiveSRole;
  five_s_mfs: string[];
  five_s_shifts: string[];
}

export function toFiveSUserContext(user: AuthUser | null | undefined): FiveSUserContext | null {
  if (!user) return null;
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim();
  return {
    id: user.id,
    username: user.username,
    display_name: user.full_name || fullName || user.username,
    five_s_role: getUserFiveSRole(user),
    five_s_mfs: getUserFiveSMiniFactories(user),
    five_s_shifts: getUserFiveSShifts(user),
  };
}
