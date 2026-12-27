import React, { useEffect, useState } from 'react';
import { Banner, Button, Dialog } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { CapaTicketItem } from '../types';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import { StatusBadge } from './StatusBadge';

interface TicketHistoryModalProps {
  ticketId: number;
  onClose: () => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
}

export const TicketHistoryModal: React.FC<TicketHistoryModalProps> = ({
  ticketId,
  onClose,
  onInspectPhoto,
}) => {
  const [detail, setDetail] = useState<CapaTicketItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fiveSApi
      .getTicketDetail(ticketId)
      .then(setDetail)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load ticket history.'));
  }, [ticketId]);

  return (
    <Dialog
      open={true}
      onClose={onClose}
      size="lg"
      title={detail ? `Ticket history — ${detail.code}` : 'Ticket history'}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        {detail && (
          <p className="text-xs text-ink-muted">
            {detail.sub_line} · Shift {detail.shift} · {detail.category_label}
          </p>
        )}

        {error ? (
          <Banner tone="danger">{error}</Banner>
        ) : !detail ? (
          <div className="py-6 text-center text-xs text-ink-muted">Loading ticket history...</div>
        ) : (
          <>
            <div className="p-3 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-ink">{detail.description}</div>
                <div className="text-ink-muted mt-0.5">
                  Owner: {detail.assigned_owner_display_name} · Verifier: {detail.verifier_display_name} · Manager: {detail.mf_manager_display_name}
                </div>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            <div className="space-y-2">
              {(detail.events || []).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-md border border-line bg-surface flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 flex-1 min-w-[220px]">
                    <div className="font-semibold text-ink">
                      {ev.action} ({ev.from_status ? `${ev.from_status} -> ` : ''}
                      {ev.to_status})
                    </div>
                    <div className="text-ink-muted">
                      {ev.actor_display_name} · {new Date(ev.created_at).toLocaleString()}
                    </div>
                    {ev.note && <div className="text-ink mt-1">{ev.note}</div>}
                  </div>
                  {ev.photo_id && (
                    <AuthenticatedPhoto
                      photoId={ev.photo_id}
                      alt={ev.action}
                      className="w-16 h-12 object-cover rounded border border-line cursor-pointer"
                      onClick={() =>
                        onInspectPhoto({
                          photoId: ev.photo_id || undefined,
                          title: `${detail.code} · ${ev.action}`,
                          subtitle: ev.actor_display_name,
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
};
