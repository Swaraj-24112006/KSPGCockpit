import { FilterX, RefreshCw, Search, UserPlus } from 'lucide-react';
import { Banner, Button, Card, Input, Select } from '../../ui';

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
  const hasFilters = Boolean(
    searchQuery ||
      filterMiniFactory !== 'ALL' ||
      filterRole !== 'ALL' ||
      filterStatus !== 'ALL' ||
      filterModule !== 'ALL'
  );

  return (
    <div className="space-y-3">
      {usersError && (
        <Banner
          tone="danger"
          title="User directory unavailable"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchUsers()}>
              Retry
            </Button>
          }
        >
          {usersError}
        </Banner>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              type="text"
              placeholder="Search name, ID, username..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9"
              aria-label="Search users"
            />
          </div>

          <Select
            value={filterMiniFactory}
            onChange={(e) => {
              setFilterMiniFactory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by mini-factory"
            className="w-auto min-w-[160px]"
          >
            <option value="ALL">All mini-factories</option>
            <option value="MF1">MF1 (Mini-Factory 1)</option>
            <option value="MF2">MF2 (Mini-Factory 2)</option>
            <option value="MF3">MF3 (Mini-Factory 3)</option>
            <option value="M/C">M/C (Machining)</option>
            <option value="Central">Central / Shared</option>
          </Select>

          <Select
            value={filterRole}
            onChange={(e) => {
              setFilterRole(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by primary role"
            className="w-auto min-w-[150px]"
          >
            <option value="ALL">All roles</option>
            <option value="superadmin">Super administrator</option>
            <option value="kaizen_lead">Coordinator / Lead</option>
            <option value="reviewer">Committee member</option>
            <option value="initiator">Initiator</option>
          </Select>

          <Select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by account status"
            className="w-auto min-w-[130px]"
          >
            <option value="ALL">All statuses</option>
            <option value="active">Active only</option>
            <option value="disabled">Disabled only</option>
          </Select>

          <Select
            value={filterModule}
            onChange={(e) => {
              setFilterModule(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by module access"
            className="w-auto min-w-[170px]"
          >
            <option value="ALL">All modules</option>
            <option value="kaizen">Kaizen module</option>
            <option value="mps">MPS supply chain</option>
            <option value="checklist">Checklist module</option>
            <option value="fives">5S module</option>
            <option value="ppsr">PPSR module</option>
            <option value="safety_desk">Safety desk</option>
            <option value="redflag">Red Flag portal</option>
            <option value="daily_md">Daily MD report</option>
            <option value="ncm">NCM quarantine control</option>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="md"
              icon={FilterX}
              onClick={() => {
                setSearchQuery('');
                setFilterMiniFactory('ALL');
                setFilterRole('ALL');
                setFilterStatus('ALL');
                setFilterModule('ALL');
                setPage(1);
              }}
              title="Clear all search and filter conditions to restore full user list"
            >
              Clear filters
            </Button>
          )}
        </div>

        <Button
          variant="primary"
          size="md"
          icon={UserPlus}
          onClick={() => setShowCreateModal(true)}
        >
          Add user
        </Button>
      </Card>
    </div>
  );
}
