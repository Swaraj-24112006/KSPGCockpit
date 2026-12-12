
import type { AuthUser } from '../../lib/auth';
import {
  getMpsRoleBadge,
  type MpsRole,
  getChecklistRoleBadge,
  type ChecklistRole,
  getSafetyDeskRoleBadge,
  getRedFlagRoleBadge,
} from '../../lib/rbac';
import { SuperAdminUserRowActions } from './SuperAdminUserRowActions';
import type { UserRow } from './types';

interface SuperAdminUsersRowProps {
  key?: string | number;
  u: UserRow;
  currentUser: AuthUser | null;
  openUserDetailDrawer: (user: UserRow) => void;
  openMpsModal: (user: UserRow) => void;
  openChecklistModal: (user: UserRow) => void;
  openDailyMdModal: (user: UserRow) => void;
  openMiniFactoryModal: (user: UserRow) => void;
  openRoleModal: (user: UserRow, defaultModule?: string) => void;
  openEditModal: (user: UserRow) => void;
  handleResetTempPassword: (user: UserRow) => void;
  openStatusConfirmModal: (user: UserRow) => void;
  handleDeleteUser: (user: UserRow) => void;
}

export function SuperAdminUsersRow(props: SuperAdminUsersRowProps) {
  const { u, openUserDetailDrawer } = props;
                        const kaizenRole = u.module_roles?.find((r) => r.module_code === 'kaizen');
                        const isSuper = u.is_superadmin || u.role_category === 'superadmin';

                        return (
                          <tr
                            key={u.id}
                            onClick={() => {
                              openUserDetailDrawer(u);
                            }}
                            style={{
                              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                              backgroundColor: u.is_active_employee ? 'transparent' : 'rgba(239, 68, 68, 0.03)',
                              cursor: 'pointer',
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = u.is_active_employee ? 'transparent' : 'rgba(239, 68, 68, 0.03)';
                            }}
                          >
                            {/* User column */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div
                                  style={{
                                    width: '34px',
                                    height: '34px',
                                    borderRadius: '50%',
                                    backgroundColor: isSuper ? '#ef4444' : '#1e293b',
                                    border: isSuper ? '1px solid #f87171' : '1px solid rgba(255,255,255,0.1)',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: '0.8rem',
                                  }}
                                >
                                  {u.first_name ? u.first_name[0].toUpperCase() : u.username[0].toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, color: '#f8fafc' }}>{u.full_name || u.username}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                    @{u.username} • {u.email || 'no email'}
                                    {u.phone ? ` • 📞 ${u.phone}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Emp ID */}
                            <td style={{ padding: '0.8rem 1rem', fontFamily: "'JetBrains Mono', monospace", color: '#cbd5e1' }}>
                              {u.employee_id}
                            </td>

                            {/* Department */}
                            <td style={{ padding: '0.8rem 1rem', color: '#94a3b8' }}>
                              <div>{u.department || '—'}</div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.designation || '—'}</div>
                            </td>

                            {/* Mini-Factory */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {u.mini_factory ? (
                                <span
                                  style={{
                                    padding: '0.2rem 0.55rem',
                                    borderRadius: '6px',
                                    backgroundColor: 'rgba(56, 189, 248, 0.12)',
                                    border: '1px solid rgba(56, 189, 248, 0.3)',
                                    color: '#38bdf8',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                  }}
                                >
                                  {u.mini_factory}
                                </span>
                              ) : (
                                <span style={{ color: '#64748b', fontSize: '0.75rem' }}>—</span>
                              )}
                            </td>

                            {/* Primary Role */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {isSuper ? (
                                <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                                  SUPERADMIN
                                </span>
                              ) : u.role_name && u.role_name.toLowerCase() !== 'none' ? (
                                <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.15)', border: '1px solid rgba(59, 130, 246, 0.3)', color: '#60a5fa', fontWeight: 700, fontSize: '0.72rem' }}>
                                  {u.role_name.toUpperCase()}
                                </span>
                              ) : (
                                <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                  Not set
                                </span>
                              )}
                            </td>

                            {/* Kaizen Scope */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {kaizenRole && kaizenRole.role_name && kaizenRole.role_name.toLowerCase() !== 'none' ? (
                                <div style={{ fontSize: '0.75rem' }}>
                                  <strong style={{ color: '#f8fafc' }}>{kaizenRole.role_name.toUpperCase()}</strong>
                                  <span style={{ color: '#64748b' }}> ({kaizenRole.mini_factory || '—'})</span>
                                </div>
                              ) : (
                                <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Not set</span>
                              )}
                            </td>

                            {/* MPS Role */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {(() => {
                                const mpsRole = u.module_roles?.find((r) => r.module_code === 'mps');
                                if (isSuper) {
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                                      SUPERADMIN
                                    </span>
                                  );
                                }
                                if (mpsRole) {
                                  const badge = getMpsRoleBadge(mpsRole.role_name as MpsRole);
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text, fontWeight: 700, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span>{badge.icon}</span>
                                      {badge.label}
                                    </span>
                                  );
                                }
                                return (
                                  <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                    Not set
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Checklist Role */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {(() => {
                                const chkRole = u.module_roles?.find((r) => r.module_code === 'checklist');
                                if (isSuper) {
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                                      SUPERADMIN
                                    </span>
                                  );
                                }
                                if (chkRole) {
                                  const badge = getChecklistRoleBadge(chkRole.role_name as ChecklistRole);
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text, fontWeight: 700, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span>{badge.icon}</span>
                                      {badge.label}
                                    </span>
                                  );
                                }
                                return (
                                  <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                    Not set
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Safety Desk Role */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {(() => {
                                const sdRole = u.module_roles?.find((r) => r.module_code === 'safety_desk');
                                if (isSuper) {
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                                      SUPERADMIN
                                    </span>
                                  );
                                }
                                if (sdRole) {
                                  const badge = getSafetyDeskRoleBadge(sdRole.role_name);
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text, fontWeight: 700, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span>{badge.icon}</span>
                                      {badge.label}
                                    </span>
                                  );
                                }
                                return (
                                  <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                    Not set
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Red Flag Role */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {(() => {
                                const rfRole = u.module_roles?.find((r) => r.module_code === 'redflag');
                                if (isSuper) {
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                                      SUPERADMIN
                                    </span>
                                  );
                                }
                                if (rfRole) {
                                  const badge = getRedFlagRoleBadge(rfRole.role_name);
                                  return (
                                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text, fontWeight: 700, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                      <span>{badge.icon}</span>
                                      {badge.shortLabel}
                                    </span>
                                  );
                                }
                                return (
                                  <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                    Not set
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Status */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {u.is_active_employee ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#34d399', fontWeight: 700, fontSize: '0.75rem' }}>
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                                  ACTIVE
                                </span>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#f87171', fontWeight: 700, fontSize: '0.75rem' }}>
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#ef4444' }} />
                                  DISABLED
                                </span>
                              )}
                            </td>

        <SuperAdminUserRowActions {...props} />
      </tr>
  );
}
