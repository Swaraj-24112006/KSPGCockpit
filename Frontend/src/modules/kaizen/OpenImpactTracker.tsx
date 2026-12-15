import React, { useState } from 'react';
import { Calendar, ClipboardList, Edit3, Plus, Search } from 'lucide-react';
import { Kaizen, OpenImpactAction } from '../../types';
import { Badge, Banner, Button, Card, Input, Select, Stat, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import { OpenImpactCreateModal, OpenImpactEditModal } from './components/impact/OpenImpactModals';

interface OpenImpactTrackerProps {
  impactActions: OpenImpactAction[];
  kaizens: Kaizen[];
  onAddImpactAction: (action: Partial<OpenImpactAction>) => void;
  onUpdateImpactAction: (id: string, updates: Partial<OpenImpactAction>) => void;
  onDeleteImpactAction?: (id: string) => void;
}

export default function OpenImpactTracker({
  impactActions,
  kaizens,
  onAddImpactAction,
  onUpdateImpactAction,
}: OpenImpactTrackerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editItem, setEditItem] = useState<OpenImpactAction | null>(null);

  const [selectedKaizenSrNo, setSelectedKaizenSrNo] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newDept, setNewDept] = useState('MF1');
  const [newCategory, setNewCategory] = useState<OpenImpactAction['category']>('Method');
  const [newDescription, setNewDescription] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newTargetDate, setNewTargetDate] = useState(new Date().toISOString().split('T')[0]);

  const [closureActionTaken, setClosureActionTaken] = useState('');
  const [closureStatus, setClosureStatus] = useState<OpenImpactAction['status']>('In Progress');
  const [closureVerifiedBy, setClosureVerifiedBy] = useState('');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredActions = impactActions.filter((action) => {
    if (statusFilter !== 'All' && action.status !== statusFilter) return false;
    if (deptFilter !== 'All' && action.department !== deptFilter) return false;
    if (categoryFilter !== 'All' && action.category !== categoryFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSr = action.kaizenSrNo.toLowerCase().includes(q);
      const matchTitle = action.kaizenTitle.toLowerCase().includes(q);
      const matchDesc = action.impactDescription.toLowerCase().includes(q);
      const matchOwner = action.assignedOwner.toLowerCase().includes(q);
      const matchAction = (action.actionTaken || '').toLowerCase().includes(q);
      return matchSr || matchTitle || matchDesc || matchOwner || matchAction;
    }

    return true;
  });

  const totalCount = impactActions.length;
  const openCount = impactActions.filter((a) => a.status === 'Open').length;
  const inProgressCount = impactActions.filter((a) => a.status === 'In Progress').length;
  const closedCount = impactActions.filter((a) => a.status === 'Closed').length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescription.trim()) {
      showToast('Please enter an impact description');
      return;
    }

    let refTitle = newTitle.trim();
    if (selectedKaizenSrNo) {
      const foundK = kaizens.find((k) => k.srNo === selectedKaizenSrNo);
      if (foundK && !refTitle) refTitle = foundK.title;
    }
    if (!refTitle) refTitle = 'Shopfloor Continuous Improvement Action';

    onAddImpactAction({
      kaizenSrNo: selectedKaizenSrNo || 'KZ-GEN',
      kaizenTitle: refTitle,
      department: newDept,
      category: newCategory,
      impactDescription: newDescription.trim(),
      assignedOwner: newOwner.trim() || 'Unassigned',
      targetDate: newTargetDate,
      status: 'Open',
      actionTaken: '',
      closedDate: '',
      verifiedBy: ''
    });

    setSelectedKaizenSrNo('');
    setNewTitle('');
    setNewDescription('');
    setNewOwner('');
    setShowAddModal(false);
    showToast('New open impact action created.');
  };

  const startEdit = (item: OpenImpactAction) => {
    setEditItem(item);
    setClosureActionTaken(item.actionTaken || '');
    setClosureStatus(item.status);
    setClosureVerifiedBy(item.verifiedBy || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;

    const isNowClosed = closureStatus === 'Closed';
    const updatedDate = isNowClosed ? (editItem.closedDate || new Date().toISOString().split('T')[0]) : '';

    onUpdateImpactAction(editItem.id, {
      status: closureStatus,
      actionTaken: closureActionTaken.trim(),
      verifiedBy: closureVerifiedBy.trim(),
      closedDate: updatedDate
    });

    setEditItem(null);
    showToast(`Impact action [${editItem.kaizenSrNo}] updated (${closureStatus}).`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md">
          <Banner tone="ok">{toastMsg}</Banner>
        </div>
      )}

      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-tint text-brand-ink border border-brand rounded-md shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <Badge tone="info">Action closure tracker</Badge>
            <h1 className="text-lg font-semibold text-ink mt-0.5">
              Open impact points &amp; action closures
            </h1>
          </div>
        </div>

        <Button variant="primary" icon={Plus} onClick={() => setShowAddModal(true)}>
          Log open impact item
        </Button>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total impact points" value={totalCount} />
        <Stat label="Open action items" value={openCount} tone="warn" />
        <Stat label="In progress" value={inProgressCount} />
        <Stat label="Verified closed" value={closedCount} tone="ok" />
      </div>

      <Card padding="md" className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by SR no, title, owner, impact description..."
            className="pl-9"
          />
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <span className="text-xs font-medium text-ink-muted shrink-0">Status:</span>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All statuses</option>
            <option value="Open">Open only</option>
            <option value="In Progress">In progress</option>
            <option value="Closed">Closed / verified</option>
          </Select>
        </div>

        <div className="md:col-span-2 flex items-center gap-2">
          <span className="text-xs font-medium text-ink-muted shrink-0">Dept:</span>
          <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="All">All depts</option>
            <option value="MF1">MF1</option>
            <option value="MF2">MF2</option>
            <option value="MF3">MF3</option>
            <option value="Machining">Machining</option>
            <option value="Quality">Quality</option>
            <option value="Maintenance">Maintenance</option>
          </Select>
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <span className="text-xs font-medium text-ink-muted shrink-0">Category:</span>
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All categories</option>
            <option value="Man">Man</option>
            <option value="Machine">Machine</option>
            <option value="Material">Material</option>
            <option value="Method">Method</option>
            <option value="Measurement">Measurement</option>
            <option value="Safety">Safety</option>
            <option value="Horizontal Deployment">Horizontal Deployment</option>
          </Select>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <Table className="min-w-[1200px]">
          <thead>
            <tr>
              <Th className="w-[140px]">Kaizen SR no</Th>
              <Th className="w-[110px]">Department</Th>
              <Th className="w-[140px]">Impact category</Th>
              <Th className="w-[280px]">Open impact point / action item</Th>
              <Th className="w-[170px]">Assigned owner &amp; target</Th>
              <Th className="w-[115px] text-center">Status</Th>
              <Th>Action taken &amp; verification notes</Th>
              <Th className="w-[110px] text-center">Update</Th>
            </tr>
          </thead>
          <tbody>
            {filteredActions.length === 0 ? (
              <TableEmpty colSpan={8}>
                No impact points match your filter criteria.
              </TableEmpty>
            ) : (
              filteredActions.map((action) => {
                const isClosed = action.status === 'Closed';
                const isInProgress = action.status === 'In Progress';

                return (
                  <Tr key={action.id} status={isClosed ? 'ok' : isInProgress ? 'warn' : 'danger'}>
                    <Td>
                      <span className="font-code font-semibold text-ink block">{action.kaizenSrNo}</span>
                      <span className="text-xs text-ink-muted block mt-0.5 line-clamp-1">{action.kaizenTitle}</span>
                    </Td>

                    <Td>
                      <Badge tone="neutral">{action.department}</Badge>
                    </Td>

                    <Td>
                      <Badge tone={action.category === 'Safety' ? 'warn' : action.category === 'Horizontal Deployment' ? 'info' : 'ok'}>
                        {action.category}
                      </Badge>
                    </Td>

                    <Td className="text-ink leading-snug">{action.impactDescription}</Td>

                    <Td>
                      <div className="font-semibold text-ink">{action.assignedOwner}</div>
                      <div className="text-xs font-code text-ink-muted mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-ink-subtle" />
                        <span>Target: {action.targetDate}</span>
                      </div>
                    </Td>

                    <Td className="text-center">
                      <Badge tone={isClosed ? 'ok' : isInProgress ? 'info' : 'warn'}>
                        {action.status}
                      </Badge>
                    </Td>

                    <Td>
                      {action.actionTaken ? (
                        <div className="space-y-1">
                          <p className="text-ink leading-relaxed">{action.actionTaken}</p>
                          {action.verifiedBy && (
                            <Badge tone="ok">
                              Verified by {action.verifiedBy} ({action.closedDate || 'Closed'})
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-ink-subtle italic text-xs">Pending action closure details...</span>
                      )}
                    </Td>

                    <Td className="text-center">
                      <Button size="sm" variant="secondary" icon={Edit3} onClick={() => startEdit(action)}>
                        Update
                      </Button>
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>
      </Card>

      {showAddModal && (
        <OpenImpactCreateModal
          kaizens={kaizens}
          selectedKaizenSrNo={selectedKaizenSrNo}
          setSelectedKaizenSrNo={setSelectedKaizenSrNo}
          newTitle={newTitle}
          setNewTitle={setNewTitle}
          newDept={newDept}
          setNewDept={setNewDept}
          newCategory={newCategory}
          setNewCategory={setNewCategory}
          newDescription={newDescription}
          setNewDescription={setNewDescription}
          newOwner={newOwner}
          setNewOwner={setNewOwner}
          newTargetDate={newTargetDate}
          setNewTargetDate={setNewTargetDate}
          onClose={() => setShowAddModal(false)}
          onCreate={handleCreate}
        />
      )}

      {editItem && (
        <OpenImpactEditModal
          editItem={editItem}
          closureStatus={closureStatus}
          setClosureStatus={setClosureStatus}
          closureActionTaken={closureActionTaken}
          setClosureActionTaken={setClosureActionTaken}
          closureVerifiedBy={closureVerifiedBy}
          setClosureVerifiedBy={setClosureVerifiedBy}
          onClose={() => setEditItem(null)}
          onSaveEdit={handleSaveEdit}
        />
      )}
    </div>
  );
}
