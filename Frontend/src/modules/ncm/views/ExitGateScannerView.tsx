import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { useNcmApi } from '../context/NcmApiContext';
import type { ExitScanResponseDto, GateEventDto } from '../types';
import { soundManager } from '../utils/audioAlerts';

function gateOutcomeTone(outcome: GateEventDto['outcome']) {
  if (outcome === 'allowed') return 'ok' as const;
  if (outcome === 'duplicate') return 'warn' as const;
  return 'danger' as const;
}

function gateOutcomeLabel(outcome: GateEventDto['outcome']) {
  switch (outcome) {
    case 'allowed':
      return 'Allowed';
    case 'duplicate':
      return 'Duplicate';
    case 'denied':
      return 'Denied';
    default:
      return 'Unknown';
  }
}

export const ExitGateScannerView: React.FC = () => {
  const { ncmMe, items, refreshItemsAndStats } = useNcmApi();
  const isScanner = ncmMe?.ncm_role === 'scanner';
  const [identifier, setIdentifier] = useState('');
  const [notes, setNotes] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ExitScanResponseDto | null>(null);
  const [events, setEvents] = useState<GateEventDto[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const readyItems = useMemo(
    () => items.filter((i) => i.status === 'qa_approved'),
    [items]
  );

  const loadGateEvents = async () => {
    try {
      const list = await ncmClient.listGateEvents();
      setEvents(list);
    } catch {
      // Ignore transient polling error
    }
  };

  useEffect(() => {
    void loadGateEvents();
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setScanning(true);
    setErrorMsg(null);
    try {
      const { data } = await ncmClient.exitScan(identifier.trim(), notes.trim());
      setScanResult(data);
      if (data.result === 'allowed' || data.result === 'duplicate') {
        soundManager.playApprovalChime();
      } else {
        soundManager.playGateSecurityAlarm();
      }
      await Promise.all([refreshItemsAndStats(), loadGateEvents()]);
    } catch (err) {
      soundManager.playGateSecurityAlarm();
      setErrorMsg(err instanceof Error ? err.message : 'Gate scan request failed');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quarantine exit gate interlock"
        description="Outward scanning is strictly blocked until QA records final Approve decision."
      />

      {!isScanner && (
        <Banner tone="danger" title="Scanner role required">
          Only users assigned the Scanner role can execute outward exit scans.
        </Banner>
      )}

      {errorMsg && (
        <Banner tone="danger" title="Gate request error">
          {errorMsg}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-7 space-y-4">
          <form onSubmit={handleScan} className="space-y-3">
            <Field label="Gate identifier (NCR #, serial number, or QR payload)" required>
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <ScanLine className="w-4 h-4 text-brand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="NCR-2026-0001 or SN-88219"
                    className="pl-9 font-code"
                  />
                </div>
                <Button type="submit" variant="primary" loading={scanning} disabled={!isScanner}>
                  Verify exit
                </Button>
              </div>
            </Field>

            <Input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional gate operator notes..."
              aria-label="Gate operator notes"
            />
          </form>

          {scanResult && (
            <Banner
              tone={
                scanResult.result === 'allowed'
                  ? 'ok'
                  : scanResult.result === 'duplicate'
                    ? 'warn'
                    : 'danger'
              }
              title={scanResult.message}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium">
                  {scanResult.result === 'allowed' ? (
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                  ) : scanResult.result === 'duplicate' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {scanResult.gate_pass_id ? (
                      <span className="font-code">
                        Gate pass: {scanResult.gate_pass_id} · Destination: {scanResult.destination}
                      </span>
                    ) : (
                      scanResult.reason || 'Gate verification complete'
                    )}
                  </span>
                </div>
                {scanResult.gate_pass_id && scanResult.reason && (
                  <p className="text-xs">{scanResult.reason}</p>
                )}
              </div>
            </Banner>
          )}

          <div className="pt-3 border-t border-line space-y-2">
            <div className="text-xs font-semibold text-ink">
              QA approved & ready for exit ({readyItems.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {readyItems.map((item) => (
                <Button
                  key={item.id}
                  variant="secondary"
                  size="sm"
                  onClick={() => setIdentifier(item.ncr_number)}
                >
                  <span className="font-code">
                    {item.ncr_number} ({item.serial_number})
                  </span>
                </Button>
              ))}
              {readyItems.length === 0 && (
                <p className="text-xs text-ink-muted">
                  No QA-approved items waiting at the exit gate.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ShieldAlert className="w-4 h-4 text-brand shrink-0" />
            <span>Recent gate events ({events.length})</span>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="p-2.5 rounded-md bg-sunken border border-line text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code font-semibold text-ink">
                    {ev.ncr_number || ev.identifier}
                  </span>
                  <Badge tone={gateOutcomeTone(ev.outcome)}>
                    {gateOutcomeLabel(ev.outcome)}
                  </Badge>
                </div>
                <div className="text-ink-muted">{ev.reason || ev.gate_pass_id}</div>
                <div className="text-xs text-ink-faint tabular-nums">
                  {ev.actor_username} ({ev.actor_role}) ·{' '}
                  {new Date(ev.created_at).toLocaleString()}
                </div>
              </div>
            ))}
            {events.length === 0 && (
              <EmptyState
                title="No gate events logged yet"
                body="Allowed, blocked, and duplicate exit attempts appear here."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
