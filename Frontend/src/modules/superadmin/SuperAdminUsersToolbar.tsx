
interface SuperAdminUsersToolbarProps {
  usersError: string | null;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  setPage: (p: number) => void;
  filterMiniFactory: string;
  setFilterMiniFactory: (v: string) => void;
  filterRole: string;
  setFilterRole: (v: string) => void;
  filterStatus: string;
  setFilterStatus: (v: string) => void;
  filterModule: string;
  setFilterModule: (v: string) => void;
  setShowCreateModal: (v: boolean) => void;
  fetchUsers: () => void;
}

export function SuperAdminUsersToolbar({
  usersError,
  searchQuery,
  setSearchQuery,
  setPage,
  filterMiniFactory,
  setFilterMiniFactory,
  filterRole,
  setFilterRole,
  filterStatus,
  setFilterStatus,
  filterModule,
  setFilterModule,
  setShowCreateModal,
  fetchUsers,
}: SuperAdminUsersToolbarProps) {
  return (
    <>
            {/* User Directory Error Banner with Retry */}
            {usersError && (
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
                    <div style={{ fontWeight: 700, color: '#fecaca', fontSize: '0.9rem' }}>User Directory Unavailable</div>
                    <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>{usersError}</div>
                  </div>
                </div>
                <button
                  onClick={() => fetchUsers()}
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
            {/* Filter and Action Bar */}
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                {/* Search Bar */}
                <div style={{ position: 'relative', minWidth: '240px' }}>
                  <span
                    className="material-symbols-outlined"
                    style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontSize: '18px' }}
                  >
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search name, ID, username..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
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

                {/* Mini-Factory Filter */}
                <select
                  value={filterMiniFactory}
                  onChange={(e) => {
                    setFilterMiniFactory(e.target.value);
                    setPage(1);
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
                  <option value="ALL">🏭 All Mini-Factories</option>
                  <option value="MF1">MF1 (Mini-Factory 1)</option>
                  <option value="MF2">MF2 (Mini-Factory 2)</option>
                  <option value="MF3">MF3 (Mini-Factory 3)</option>
                  <option value="Central">Central / Shared</option>
                </select>

                {/* Role Filter */}
                <select
                  value={filterRole}
                  onChange={(e) => {
                    setFilterRole(e.target.value);
                    setPage(1);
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
                  <option value="ALL">👤 All Roles</option>
                  <option value="superadmin">Super Administrator</option>
                  <option value="kaizen_lead">Coordinator / Lead</option>
                  <option value="reviewer">Committee Member</option>
                  <option value="initiator">Initiator</option>
                </select>

                {/* Status Filter */}
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setPage(1);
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
                  <option value="ALL">⚡ All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="disabled">Disabled Only</option>
                </select>

                {/* Module Filter */}
                <select
                  value={filterModule}
                  onChange={(e) => {
                    setFilterModule(e.target.value);
                    setPage(1);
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
                  <option value="ALL">🧩 All Modules</option>
                  <option value="kaizen">Kaizen Module</option>
                  <option value="mps">MPS Supply Chain</option>
                  <option value="checklist">Checklist Module</option>
                  <option value="fives">5S Module</option>
                  <option value="ppsr">PPSR Module</option>
                  <option value="safety_desk">Safety Desk</option>
                  <option value="redflag">Red Flag Quality Portal</option>
                  <option value="daily_md">Daily MD Report</option>
                </select>

                {/* Clear Filters CTA */}
                {(searchQuery || filterMiniFactory !== 'ALL' || filterRole !== 'ALL' || filterStatus !== 'ALL' || filterModule !== 'ALL') && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setFilterMiniFactory('ALL');
                      setFilterRole('ALL');
                      setFilterStatus('ALL');
                      setFilterModule('ALL');
                      setPage(1);
                    }}
                    style={{
                      padding: '0.55rem 0.85rem',
                      borderRadius: '0.5rem',
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      color: '#f87171',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    title="Clear all search and filter conditions to restore full user list"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>filter_alt_off</span>
                    Clear Filters
                  </button>
                )}
              </div>

              {/* Add User CTA */}
              <button
                onClick={() => setShowCreateModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.6rem 1.25rem',
                  borderRadius: '0.5rem',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                  person_add
                </span>
                Add New User
              </button>
            </div>
    </>
  );
}
