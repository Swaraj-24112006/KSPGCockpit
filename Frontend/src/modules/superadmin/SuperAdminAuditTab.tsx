
import type React from 'react';
import type { AuditLogRow } from './types';

interface SuperAdminAuditTabProps {
  auditLogs: AuditLogRow[];
  loadingAudit: boolean;
  auditError: string | null;
  auditActionFilter: string;
  setAuditActionFilter: (v: string) => void;
  auditSearchQuery: string;
  setAuditSearchQuery: (v: string) => void;
  auditPage: number;
  setAuditPage: React.Dispatch<React.SetStateAction<number>>;
  totalAuditCount: number;
  fetchAuditLogs: () => void;
}

export function SuperAdminAuditTab({
  auditLogs,
  loadingAudit,
  auditError,
  auditActionFilter,
  setAuditActionFilter,
  auditSearchQuery,
  setAuditSearchQuery,
  auditPage,
  setAuditPage,
  totalAuditCount,
  fetchAuditLogs,
}: SuperAdminAuditTabProps) {
  return (
          <div>
            {/* Audit Logs Error Banner with Retry */}
            {auditError && (
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '1rem 1.25rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  color: '#fca5a5',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#ef4444' }}>
                    error
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, color: '#fecaca', fontSize: '0.9rem' }}>Audit Trail Unavailable</div>
                    <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>{auditError}</div>
                  </div>
                </div>
                <button
                  onClick={() => fetchAuditLogs()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 1rem',
                    backgroundColor: 'rgba(239, 68, 68, 0.25)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                    refresh
                  </span>
                  Retry
                </button>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
                backgroundColor: '#11192e',
                padding: '1rem 1.25rem',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                <div style={{ position: 'relative', minWidth: '240px' }}>
                  <span
                    className="material-symbols-outlined"
                    style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontSize: '18px' }}
                  >
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search logs, username, IP..."
                    value={auditSearchQuery}
                    onChange={(e) => {
                      setAuditSearchQuery(e.target.value);
                      setAuditPage(1);
                    }}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.8rem 0.55rem 2.2rem',
                      borderRadius: '0.5rem',
                      background: '#0a0f1d',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontSize: '0.82rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <select
                  value={auditActionFilter}
                  onChange={(e) => {
                    setAuditActionFilter(e.target.value);
                    setAuditPage(1);
                  }}
                  style={{
                    padding: '0.55rem 0.8rem',
                    borderRadius: '0.5rem',
                    background: '#0a0f1d',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="ALL">All Actions</option>
                  <option value="user_create">User Created</option>
                  <option value="user_update">User Updated</option>
                  <option value="user_disable">User Disabled</option>
                  <option value="user_enable">User Enabled</option>
                  <option value="role_change">Role Changed</option>
                  <option value="temp_password_reset">Temp Password Reset</option>
                  <option value="password_force_change">Forced Password Change</option>
                </select>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#11192e',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0d1527', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: '#94a3b8', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '0.9rem 1rem' }}>Timestamp</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Actor</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Target User</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Action</th>
                    <th style={{ padding: '0.9rem 1rem' }}>Remarks</th>
                    <th style={{ padding: '0.9rem 1rem' }}>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingAudit ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                        Loading audit stream...
                      </td>
                    </tr>
                  ) : auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                        No audit events found.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '0.8rem 1rem', fontFamily: "'JetBrains Mono', monospace", color: '#94a3b8', fontSize: '0.75rem' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#f8fafc' }}>
                          {log.user_name}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', color: log.target_user_name ? '#38bdf8' : '#64748b' }}>
                          {log.target_user_name || '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <span
                            style={{
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                              backgroundColor: log.action.includes('disable') ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                              color: log.action.includes('disable') ? '#f87171' : '#60a5fa',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            {log.action_display || log.action}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem 1rem', color: '#cbd5e1' }}>{log.remarks}</td>
                        <td style={{ padding: '0.8rem 1rem', fontFamily: "'JetBrains Mono', monospace", color: '#64748b', fontSize: '0.75rem' }}>
                          {log.ip_address || '127.0.0.1'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.9rem 1.25rem',
                  backgroundColor: '#0d1527',
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  fontSize: '0.8rem',
                  color: '#94a3b8',
                }}
              >
                <div>Showing {auditLogs.length} of {totalAuditCount} security entries</div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    disabled={auditPage <= 1}
                    onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: auditPage <= 1 ? '#475569' : '#ffffff',
                      cursor: auditPage <= 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>Page {auditPage}</span>
                  <button
                    disabled={auditPage * 15 >= totalAuditCount}
                    onClick={() => setAuditPage((p) => p + 1)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: auditPage * 15 >= totalAuditCount ? '#475569' : '#ffffff',
                      cursor: auditPage * 15 >= totalAuditCount ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
  );
}
