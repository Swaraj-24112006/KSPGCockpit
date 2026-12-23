import React, { useEffect, useState } from 'react';
import { UserCheck, Users } from 'lucide-react';
import { Badge, Button, Card, Checkbox, Field, Input } from '../../../ui';
import type { CftDirectoryMemberDto, NcmItemDto } from '../types';

interface CftAssignmentCardProps {
  item: NcmItemDto;
  isCoordinator: boolean;
  directory: CftDirectoryMemberDto[];
  busy: boolean;
  onAssign: (
    members: { user_id: number; username: string; full_name?: string; department?: string }[]
  ) => Promise<void>;
}

export const CftAssignmentCard: React.FC<CftAssignmentCardProps> = ({
  item,
  isCoordinator,
  directory,
  busy,
  onAssign,
}) => {
  const assigned = item.cft_assignments || [];
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [manualUserId, setManualUserId] = useState('');
  const [manualUsername, setManualUsername] = useState('');

  useEffect(() => {
    setSelectedIds(assigned.map((a) => a.user_id));
  }, [item.id, item.version]);

  const editableStage =
    isCoordinator &&
    (item.status === 'inward_logged' ||
      item.status === 'inspection_active' ||
      item.status === 'cft_in_review');

  const toggleMember = (userId: number) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const byId = new Map<
      number,
      { user_id: number; username: string; full_name?: string; department?: string }
    >();
    directory.forEach((d) => {
      if (selectedIds.includes(d.user_id)) {
        byId.set(d.user_id, {
          user_id: d.user_id,
          username: d.username,
          full_name: d.full_name,
          department: d.department,
        });
      }
    });
    assigned.forEach((a) => {
      if (selectedIds.includes(a.user_id) && !byId.has(a.user_id)) {
        byId.set(a.user_id, {
          user_id: a.user_id,
          username: a.username,
          full_name: a.full_name,
          department: a.department,
        });
      }
    });
    if (manualUserId.trim() && manualUsername.trim()) {
      const uid = Number(manualUserId.trim());
      if (!Number.isNaN(uid) && uid > 0) {
        byId.set(uid, {
          user_id: uid,
          username: manualUsername.trim(),
          full_name: manualUsername.trim(),
          department: 'CFT',
        });
      }
    }
    if (byId.size === 0) return;
    await onAssign(Array.from(byId.values()));
    setManualUserId('');
    setManualUsername('');
  };

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Users className="w-4 h-4 text-brand shrink-0" />
          <span>Assigned CFT team ({assigned.length})</span>
        </div>
        {assigned.length === 0 ? (
          <Badge tone="warn">Awaiting coordinator assignment</Badge>
        ) : (
          <Badge tone="ok" dot>
            {assigned.length} member{assigned.length === 1 ? '' : 's'} assigned
          </Badge>
        )}
      </div>

      {assigned.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {assigned.map((a) => (
            <Badge key={a.user_id} tone="info">
              <UserCheck className="w-3 h-3 mr-1" />
              {a.full_name || a.username}
              {a.department ? ` · ${a.department}` : ''}
            </Badge>
          ))}
        </div>
      )}

      {editableStage && (
        <form onSubmit={handleSave} className="space-y-3 pt-2 border-t border-line">
          {directory.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
              {directory.map((member) => (
                <Checkbox
                  key={member.user_id}
                  label={`${member.full_name || member.username} (@${member.username})`}
                  checked={selectedIds.includes(member.user_id)}
                  onChange={() => toggleMember(member.user_id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              No CFT Member accounts found in plant directory. Assign the CFT Member role in SuperAdmin, or add one by user ID below.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Field label="Manual CFT user ID (optional)">
              <Input
                type="number"
                min={1}
                value={manualUserId}
                onChange={(e) => setManualUserId(e.target.value)}
                placeholder="e.g. 12"
              />
            </Field>
            <Field label="Manual username (optional)">
              <Input
                type="text"
                value={manualUsername}
                onChange={(e) => setManualUsername(e.target.value)}
                placeholder="e.g. cft.elena"
              />
            </Field>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            loading={busy}
            disabled={selectedIds.length === 0 && (!manualUserId.trim() || !manualUsername.trim())}
          >
            Assign CFT members
          </Button>
        </form>
      )}
    </Card>
  );
};
