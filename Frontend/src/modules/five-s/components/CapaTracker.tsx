import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Camera, CheckCircle2, Clock, History, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button, Card, Dialog, Field, Select, Table, TableEmpty, Td, Textarea, Th, Tr } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { CapaStatus, CapaTicketItem, ZoneCode, ZoneItem } from '../types';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import { StatusBadge } from './StatusBadge';
import { TicketHistoryModal } from './TicketHistoryModal';

interface CapaTrackerProps {
  user: FiveSUserContext;
  zones: ZoneItem[];
  tickets: CapaTicketItem[];
  myActions: CapaTicketItem[];
  onOpenClosure: (ticket: CapaTicketItem) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
}

export const CapaTracker: React.FC<CapaTrackerProps> = ({
  user,
  zones,
  tickets,
  myActions,
  onOpenClosure,
  onRefresh,
  onNotify,
  onInspectPhoto,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MY_ACTIONS' | CapaStatus>('ALL');
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [historyTicketId, setHistoryTicketId] = useState<number | null>(null);
  const [actionModal, setActionModal] = useState<{
    kind: 'REJECT' | 'ESCALATE';
    ticket: CapaTicketItem;
  } | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const visibleTickets = useMemo(() => {
    const source = statusFilter === 'MY_ACTIONS' ? myActions : tickets;
    return source
      .filter((t) => (zoneFilter === 'ALL' ? true : t.zone === zoneFilter))
      .filter((t) => (statusFilter === 'ALL' || statusFilter === 'MY_ACTIONS' ? true : t.status === statusFilter));
  }, [tickets, myActions, statusFilter, zoneFilter]);

  const canUploadAfter = (t: CapaTicketItem) => {
    if (t.status === 'OPEN_PENDING_CLOSURE') {
      return user.five_s_role === 'team_leader' && t.assigned_owner_username === user.username;
    }
    if (t.status === 'ESCALATED_TO_MANAGER') {
      return (
        user.five_s_role === 'mf_manager' &&
        t.mf_manager_username === user.username &&
        !t.tat.awaiting_coordinator_signoff
      );
    }
    return false;
  };

  const canVerifyOrReject = (t: CapaTicketItem) => {
    if (t.after_uploaded_by_username && t.after_uploaded_by_username === user.username) {
      return false;
    }
    if (t.status === 'PENDING_VERIFICATION') {
      return user.five_s_role === 'shift_supervisor' && t.verifier_username === user.username;
    }
    if (t.status === 'ESCALATED_TO_MANAGER') {
      return user.five_s_role === 'coordinator' && t.tat.awaiting_coordinator_signoff;
    }
    return false;
  };

  const canEscalate = (t: CapaTicketItem) =>
    (t.status === 'OPEN_PENDING_CLOSURE' || t.status === 'PENDING_VERIFICATION') &&
    user.five_s_role === 'shift_supervisor' &&
    t.verifier_username === user.username;

  const handleApprove = async (t: CapaTicketItem) => {
    setBusyId(t.id);
    try {
      await fiveSApi.approveTicket(t.id, 'Verified closed');
      onNotify(`Ticket ${t.code} verified and closed.`, 'ok');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to approve ticket.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal || actionNote.trim().length < 5) return;
    setBusyId(actionModal.ticket.id);
    try {
      if (actionModal.kind === 'REJECT') {
        await fiveSApi.rejectTicket(actionModal.ticket.id, actionNote.trim());
        onNotify(`Ticket ${actionModal.ticket.code} rejected for rework.`, 'danger');
      } else {
        await fiveSApi.escalateTicket(actionModal.ticket.id, actionNote.trim());
        onNotify(`Ticket ${actionModal.ticket.code} escalated to Minifactory Manager and Coordinator.`, 'danger');
      }
      setActionModal(null);
      setActionNote('');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Action failed.', 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="font-semibold text-ink-muted">Plant 5S flow:</span>
          <span className="px-2 py-0.5 rounded-sm bg-brand-tint text-brand-ink">
            1. Auditor / Initiator
          </span>
          <span className="text-ink-muted">-&gt;</span>
          <span className="px-2 py-0.5 rounded-sm bg-warn-tint text-warn-ink">
            2. MF Shift TL (After Photo)
          </span>
          <span className="text-ink-muted">-&gt;</span>
          <span className="px-2 py-0.5 rounded-sm bg-ok-tint text-ok-ink">
            3. Shift Supervisor (Verify / Escalate)
          </span>
          <span className="text-ink-muted">-&gt;</span>
          <span className="px-2 py-0.5 rounded-sm bg-danger-tint text-danger-ink">
            4. MF Manager &amp; 5S Coordinator
          </span>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">
            CAPA &amp; turnaround queue ({visibleTickets.length} tickets)
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'MY_ACTIONS', label: `My actions (${myActions.length})` },
                { id: 'OPEN_PENDING_CLOSURE', label: 'With shift TL' },
                { id: 'PENDING_VERIFICATION', label: 'Supervisor verify' },
                { id: 'ESCALATED_TO_MANAGER', label: 'Escalated' },
                { id: 'VERIFIED_CLOSED', label: 'Closed' },
              ] as const
            ).map((f) => (
              <Button
                key={f.id}
                type="button"
                size="sm"
                variant={statusFilter === f.id ? 'primary' : 'secondary'}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
            <Select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="w-auto min-w-[115px]"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.code}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <Table className="border-0 rounded-none">
          <thead>
            <tr>
              <Th>Ticket</Th>
              <Th>Sub-line / Shift</Th>
              <Th>Issue &amp; notes</Th>
              <Th>Governance chain</Th>
              <Th className="text-center">Photos</Th>
              <Th numeric>TAT</Th>
              <Th>Stage</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {visibleTickets.length === 0 ? (
              <TableEmpty colSpan={8}>
                <span className="text-xs text-ink-muted">No tickets match the selected filter.</span>
              </TableEmpty>
            ) : (
              visibleTickets.map((t) => (
                <Tr key={t.id}>
                  <Td className="font-semibold tabular-nums whitespace-nowrap align-top py-2.5">
                    <button
                      type="button"
                      onClick={() => setHistoryTicketId(t.id)}
                      className="underline cursor-pointer inline-flex items-center gap-1 text-brand-ink"
                    >
                      <History className="w-3.5 h-3.5" /> {t.code}
                    </button>
                    <div className="text-xs font-normal text-ink-muted mt-0.5">{t.date}</div>
                  </Td>
                  <Td className="whitespace-nowrap align-top py-2.5">
                    <div className="font-semibold">{t.sub_line}</div>
                    <div className="text-xs text-ink-muted">
                      {t.zone} · Shift {t.shift}
                    </div>
                  </Td>
                  <Td className="max-w-[260px] align-top py-2.5 text-xs">
                    <div className="font-semibold text-brand-ink">{t.category_label}</div>
                    <div className="text-ink mt-0.5">{t.description}</div>
                    {t.closure_notes && (
                      <div className="text-ok-ink mt-1">Fix: {t.closure_notes}</div>
                    )}
                    {t.escalation_reason && (
                      <div className="text-danger-ink mt-1">Escalation: {t.escalation_reason}</div>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-xs align-top py-2.5 text-ink-muted">
                    <div>Init: {t.initiator_display_name}</div>
                    <div>TL: {t.assigned_owner_display_name}</div>
                    <div>Sup: {t.verifier_display_name}</div>
                    <div>Mgr: {t.mf_manager_display_name}</div>
                    <div>Coord: {t.coordinator_display_name}</div>
                  </Td>
                  <Td className="align-top py-2.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <AuthenticatedPhoto
                        photoId={t.before_photo_id}
                        alt="Before"
                        className="w-14 h-10 object-cover rounded border border-warn cursor-pointer"
                        onClick={() => onInspectPhoto({ photoId: t.before_photo_id, title: `${t.code} Before` })}
                      />
                      {t.after_photo_id && (
                        <AuthenticatedPhoto
                          photoId={t.after_photo_id}
                          alt="After"
                          className="w-14 h-10 object-cover rounded border border-ok cursor-pointer"
                          onClick={() =>
                            onInspectPhoto({ photoId: t.after_photo_id || undefined, title: `${t.code} After` })
                          }
                        />
                      )}
                    </div>
                  </Td>
                  <Td numeric className="whitespace-nowrap align-top py-2.5">
                    <div className="font-semibold inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {t.tat.formatted_actual}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {t.tat.tat_mark}/100 ({t.tat.band})
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap align-top py-2.5">
                    <StatusBadge status={t.status} />
                    {t.rework_count > 0 && (
                      <div className="text-xs font-semibold text-danger-ink mt-1">
                        Rework x{t.rework_count}
                      </div>
                    )}
                  </Td>
                  <Td className="text-right whitespace-nowrap align-top py-2.5">
                    <div className="inline-flex flex-col items-end gap-1.5">
                      {canUploadAfter(t) && (
                        <Button type="button" size="sm" variant="primary" icon={Camera} onClick={() => onOpenClosure(t)}>
                          {t.status === 'ESCALATED_TO_MANAGER' ? 'Manager after photo' : 'Upload after photo'}
                        </Button>
                      )}
                      {canVerifyOrReject(t) && (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            icon={ThumbsUp}
                            disabled={busyId === t.id}
                            onClick={() => handleApprove(t)}
                          >
                            Approve
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            icon={ThumbsDown}
                            disabled={busyId === t.id}
                            onClick={() => {
                              setActionModal({ kind: 'REJECT', ticket: t });
                              setActionNote('');
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                      {canEscalate(t) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          icon={ArrowUpRight}
                          onClick={() => {
                            setActionModal({ kind: 'ESCALATE', ticket: t });
                            setActionNote('');
                          }}
                        >
                          Escalate
                        </Button>
                      )}
                      {t.status === 'VERIFIED_CLOSED' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok-ink">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Closed
                        </span>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>

      {historyTicketId !== null && (
        <TicketHistoryModal
          ticketId={historyTicketId}
          onClose={() => setHistoryTicketId(null)}
          onInspectPhoto={onInspectPhoto}
        />
      )}

      {actionModal && (
        <Dialog
          open={true}
          onClose={() => setActionModal(null)}
          size="md"
          title={`${actionModal.kind === 'REJECT' ? 'Reject closure' : 'Escalate ticket'} — ${actionModal.ticket.code}`}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setActionModal(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={busyId === actionModal.ticket.id}
                disabled={actionNote.trim().length < 5 || busyId === actionModal.ticket.id}
                onClick={handleModalSubmit}
              >
                Confirm
              </Button>
            </>
          }
        >
          <Field label="Reason (minimum 5 characters)" required>
            <Textarea
              rows={3}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
            />
          </Field>
        </Dialog>
      )}
    </div>
  );
};
