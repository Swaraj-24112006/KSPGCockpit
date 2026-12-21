import React from 'react';
import { BellRing, CheckCheck, Clock, ShieldAlert } from 'lucide-react';
import { cx } from '../../../lib/cx';
import { Badge, Button, Dialog, EmptyState } from '../../../ui';
import { useNcmApi } from '../context/NcmApiContext';
import type { NcmNotificationDto } from '../types';
import { SEVERITY_TONE } from './theme';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectNcr?: (ncrId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  onSelectNcr,
}) => {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useNcmApi();

  const handleClick = async (notif: NcmNotificationDto) => {
    if (!notif.is_read) {
      await markNotificationRead(notif.id);
    }
    if (notif.ncr_id && onSelectNcr) {
      onSelectNcr(notif.ncr_id);
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Live role alerts"
      size="md"
      footer={
        <>
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              icon={CheckCheck}
              onClick={() => void markAllNotificationsRead()}
            >
              Mark all read
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
            <BellRing className="w-4 h-4 text-brand" />
            Live SLA breaches, gate alerts, and CFT action queue
          </span>
          {unreadCount > 0 && (
            <Badge tone="danger">{unreadCount} unread</Badge>
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications for your role yet"
              body="SLA escalations, gate interlock blocks, and QA sign-off notices appear here automatically."
            />
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => void handleClick(notif)}
                className={cx(
                  'w-full text-left p-3 rounded-lg border transition-colors cursor-pointer',
                  notif.is_read
                    ? 'bg-sunken border-line opacity-80 hover:opacity-100'
                    : 'bg-surface border-brand hover:bg-brand-tint/40'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge tone={SEVERITY_TONE[notif.severity]} dot={!notif.is_read}>
                    {notif.action_type === 'gate_alert' && (
                      <ShieldAlert className="w-3 h-3 mr-1" />
                    )}
                    {notif.severity}
                  </Badge>
                  <span className="text-xs text-ink-muted inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {new Date(notif.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="text-sm font-semibold text-ink">{notif.title}</div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  {notif.message}
                </p>

                {notif.ncr_id && (
                  <div className="mt-1.5 text-xs font-code text-brand-ink">
                    {notif.ncr_id} · {notif.action_type}
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
};
