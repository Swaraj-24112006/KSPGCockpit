import { useState, type FormEvent } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, Users } from 'lucide-react';
import { cx } from '../../lib/cx';
import { Badge, Button, Card, EmptyState, Field, Input, Select, Spinner } from '../../ui';
import type { CftMember } from './types';

interface CftAttendanceCardProps {
  cftMembers: CftMember[];
  presentMemberIds: string[];
  isMembersLoading: boolean;
  onToggleAttendance: (memberId: string) => void;
  onAddMember: (payload: { name: string; role: string; department: string }) => Promise<boolean>;
}

const DEPARTMENTS = ['Operations', 'Quality', 'Engineering', 'Maintenance', 'Machining', 'Management'];

export default function CftAttendanceCard({
  cftMembers,
  presentMemberIds,
  isMembersLoading,
  onToggleAttendance,
  onAddMember,
}: CftAttendanceCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const ok = await onAddMember({
      name: name.trim(),
      role: role.trim() || 'CFT Reviewer',
      department,
    });
    setSaving(false);
    if (ok) {
      setName('');
      setRole('');
      setShowAddForm(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-ink-muted" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-ink">
            Committee attendance ({presentMemberIds.length} of {cftMembers.length} present)
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={Plus}
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            {showAddForm ? 'Cancel new member' : 'Add committee member'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={expanded ? ChevronUp : ChevronDown}
            aria-label={expanded ? 'Collapse committee attendance' : 'Expand committee attendance'}
            onClick={() => setExpanded((prev) => !prev)}
          />
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleSubmit} className="rounded-md border border-line bg-sunken p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Full name" required>
              <Input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Designation or role">
              <Input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </Field>
            <Field label="Department">
              <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" icon={Check} loading={saving}>
              Save and mark present
            </Button>
          </div>
        </form>
      )}

      {expanded && (
        <div>
          {isMembersLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-ink-muted">
              <Spinner size="sm" />
              <span>Loading committee members...</span>
            </div>
          ) : cftMembers.length === 0 ? (
            <EmptyState
              title="No active committee members yet"
              body="Register the first CFT reviewer to record attendance and ratings."
              action={
                <Button size="sm" icon={Plus} onClick={() => setShowAddForm(true)}>
                  Add committee member
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              {cftMembers.map((m) => {
                const isPresent = presentMemberIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={isPresent}
                    onClick={() => onToggleAttendance(m.id)}
                    className={cx(
                      'text-left rounded-md border p-3 transition-colors cursor-pointer space-y-1',
                      isPresent
                        ? 'border-brand bg-brand-tint text-ink'
                        : 'border-line bg-sunken/60 text-ink-muted hover:bg-sunken'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink truncate">{m.name}</span>
                      <Badge tone={isPresent ? 'ok' : 'neutral'} dot={isPresent}>
                        {isPresent ? 'Present' : 'Absent'}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-muted truncate">{m.role}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
