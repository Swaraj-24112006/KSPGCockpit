import React, { useMemo, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, ShieldX } from 'lucide-react';
import { cx } from '../../../lib/cx';
import {
  Badge,
  Banner,
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { CftMeetingPanel } from '../components/CftMeetingPanel';
import { SignaturePad } from '../components/SignaturePad';
import { NCM_STATUS_META } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type { NcmItemDto, QaDecision, SignoffVerifyDto } from '../types';
import { soundManager } from '../utils/audioAlerts';

function formatDispositionLabel(type?: string): string {
  switch (type) {
    case 'rework':
      return 'Rework';
    case 'scrap':
      return 'Scrap';
    case 'return_to_process':
      return 'Return to process';
    case 'return_to_vendor':
      return 'Return to vendor';
    default:
      return type || 'Pending';
  }
}

function decisionButtonLabel(decision: QaDecision): string {
  switch (decision) {
    case 'approve':
      return 'Approve & execute QA sign-off';
    case 'hold':
      return 'Place on QA hold';
    case 'return_to_cft':
      return 'Return to CFT';
    case 'reject':
      return 'Reject material';
  }
}

interface QualitySignOffViewProps {
  selectedNcrNumber: string | null;
  onSelectNcr: (ncrNumber: string) => void;
}

export const QualitySignOffView: React.FC<QualitySignOffViewProps> = ({
  selectedNcrNumber,
  onSelectNcr,
}) => {
  const { ncmMe, items, refreshItemsAndStats } = useNcmApi();
  const isQa = ncmMe?.ncm_role === 'qa';

  const relevantItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.status === 'pending_qa_signoff' ||
          i.status === 'qa_hold' ||
          i.status === 'qa_approved' ||
          i.status === 'qa_rejected' ||
          i.status === 'cleared_and_issued' ||
          Boolean(i.quality_sign_off) ||
          i.ncr_number === selectedNcrNumber
      ),
    [items, selectedNcrNumber]
  );

  const selectedItem: NcmItemDto | undefined = useMemo(
    () =>
      items.find((i) => i.ncr_number === selectedNcrNumber) ||
      relevantItems.find((i) => i.status === 'pending_qa_signoff' || i.status === 'qa_hold') ||
      relevantItems[0],
    [items, selectedNcrNumber, relevantItems]
  );

  const [decision, setDecision] = useState<QaDecision>('approve');
  const [comments, setComments] = useState(
    'Verified completed CFT meeting and action items.'
  );
  const [pin, setPin] = useState('');
  const [capaCase, setCapaCase] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<SignoffVerifyDto | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinFeedback, setPinFeedback] = useState<string | null>(null);

  const awaitingQaDecision = Boolean(
    selectedItem &&
      (selectedItem.status === 'pending_qa_signoff' || selectedItem.status === 'qa_hold')
  );

  const handleSignOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !isQa) return;
    if (decision === 'approve' && !signatureDataUrl) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setVerifyResult(null);
    try {
      const updated = await ncmClient.signOff(selectedItem.id, {
        version: selectedItem.version,
        decision,
        comments: comments.trim(),
        pin,
        capa_case: decision === 'approve' ? capaCase.trim() || undefined : undefined,
        signature: decision === 'approve' ? signatureDataUrl || undefined : undefined,
      });
      if (decision === 'approve') {
        soundManager.playApprovalChime();
        setSuccessMsg(
          `QA approved ${updated.ncr_number} · Certificate ${updated.quality_sign_off?.digital_certificate_hash.slice(
            0,
            16
          )}...`
        );
      } else {
        setSuccessMsg(`Recorded QA decision (${decision.replace('_', ' ')}) for ${updated.ncr_number}`);
      }
      setPin('');
      setCapaCase('');
      await refreshItemsAndStats();
    } catch (err) {
      if (err instanceof NcmApiError && err.status === 403) {
        soundManager.playGateSecurityAlarm();
      }
      setErrorMsg(err instanceof Error ? err.message : 'QA decision failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyIntegrity = async () => {
    if (!selectedItem) return;
    setErrorMsg(null);
    try {
      const res = await ncmClient.verifySignOff(selectedItem.id);
      setVerifyResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed');
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinFeedback(null);
    try {
      await ncmClient.setOrChangePin(newPinInput, currentPinInput.trim() || undefined);
      setPinFeedback('QA sign-off PIN saved securely.');
      setCurrentPinInput('');
      setNewPinInput('');
    } catch (err) {
      setPinFeedback(err instanceof Error ? err.message : 'PIN update failed');
    }
  };

  const historyEntries = selectedItem?.quality_sign_off?.decision_history || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="QA review & final quality decision"
        description="Review completed CFT outcomes and record Approve, Reject, Hold, or Return to CFT. Only QA can make the final decision."
        actions={
          isQa ? (
            <Button variant="secondary" size="sm" icon={KeyRound} onClick={() => setPinModalOpen(true)}>
              Set / change QA PIN
            </Button>
          ) : undefined
        }
      />

      {errorMsg && <Banner tone="danger" title="QA decision failed">{errorMsg}</Banner>}
      {successMsg && <Banner tone="ok" title="QA decision recorded">{successMsg}</Banner>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto">
          <div className="text-sm font-semibold text-ink px-0.5">
            QA review &amp; decided records ({relevantItems.length})
          </div>
          {relevantItems.map((item) => {
            const active = selectedItem?.id === item.id;
            const st = NCM_STATUS_META[item.status];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNcr(item.ncr_number);
                  setVerifyResult(null);
                }}
                className={cx(
                  'w-full text-left p-3 rounded-md border transition-colors cursor-pointer space-y-1',
                  active ? 'bg-brand-tint/40 border-brand' : 'bg-sunken border-line hover:border-brand/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code text-xs font-semibold text-brand-ink">{item.ncr_number}</span>
                  <Badge tone={st.tone} dot={st.dot}>{st.label}</Badge>
                </div>
                <div className="text-xs font-semibold text-ink truncate">
                  {item.serial_number} · {item.part_number}
                </div>
                {item.final_disposition && (
                  <div className="text-xs text-ink-muted truncate">
                    {formatDispositionLabel(item.final_disposition.type)} ·{' '}
                    {item.final_disposition.target_destination}
                  </div>
                )}
              </button>
            );
          })}
          {relevantItems.length === 0 && (
            <EmptyState
              title="No QA review records"
              body="Cases appear here once assigned CFT members submit their outcome to QA."
            />
          )}
        </Card>

        <div className="lg:col-span-8 space-y-4">
          {!selectedItem ? (
            <Card>
              <EmptyState
                title="No items awaiting QA decision"
                body="Select an item from the queue once it reaches Pending QA decision."
              />
            </Card>
          ) : (
            <>
              <CftMeetingPanel item={selectedItem} canEdit={false} busy={false} />

              {awaitingQaDecision ? (
                <Card>
                  <form onSubmit={handleSignOff} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-ink">
                          Final QA decision · <span className="font-code">{selectedItem.ncr_number}</span>
                        </h2>
                        <p className="text-xs text-ink-muted mt-0.5">
                          CFT proposed: {formatDispositionLabel(selectedItem.final_disposition?.type)} ·{' '}
                          {selectedItem.final_disposition?.target_destination || 'No destination'}
                        </p>
                      </div>
                      {!isQa && (
                        <Badge tone="danger">
                          <Lock className="w-3 h-3 mr-1" />
                          QA role required (cannot bypass QA approval)
                        </Badge>
                      )}
                    </div>

                    {isQa ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <Field label="QA final decision" required>
                            <Select
                              value={decision}
                              onChange={(e) => setDecision(e.target.value as QaDecision)}
                            >
                              <option value="approve">Approve (unlocks outward scan)</option>
                              <option value="hold">Hold (retain in quarantine)</option>
                              <option value="return_to_cft">Return to CFT</option>
                              <option value="reject">Reject material</option>
                            </Select>
                          </Field>
                          <Field label="QA authorization PIN" required>
                            <Input
                              type="password"
                              required
                              value={pin}
                              onChange={(e) => setPin(e.target.value)}
                              placeholder="Enter your QA PIN"
                            />
                          </Field>
                        </div>

                        <Field label="QA remarks / rationale" required>
                          <Textarea
                            rows={2}
                            required
                            value={comments}
                            onChange={(e) => setComments(e.target.value)}
                          />
                        </Field>

                        {decision === 'approve' && (
                          <>
                            <Field
                              label="CAPA case #"
                              hint={
                                selectedItem.final_disposition?.requires_capa_8d
                                  ? 'Auto-generated as CAPA-YYYY-XXXX if left blank'
                                  : 'Optional'
                              }
                            >
                              <Input
                                type="text"
                                value={capaCase}
                                onChange={(e) => setCapaCase(e.target.value)}
                                placeholder="Optional"
                              />
                            </Field>
                            <SignaturePad onSignatureChange={setSignatureDataUrl} />
                          </>
                        )}

                        <Button
                          type="submit"
                          variant={decision === 'reject' ? 'danger' : 'primary'}
                          loading={submitting}
                          disabled={!pin || (decision === 'approve' && !signatureDataUrl)}
                          className="w-full justify-center"
                        >
                          {decisionButtonLabel(decision)}
                        </Button>
                      </>
                    ) : (
                      <Banner tone="info" title="Coordinator monitoring only">
                        Mandatory QA decision can only be recorded by a user with the QA role.
                      </Banner>
                    )}
                  </form>
                </Card>
              ) : (
                <Card
                  stripe={selectedItem.status === 'qa_rejected' ? 'danger' : 'ok'}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={cx(
                        'inline-flex items-center gap-2 text-sm font-semibold',
                        selectedItem.status === 'qa_rejected' ? 'text-danger-ink' : 'text-ok-ink'
                      )}
                    >
                      <ShieldCheck className="w-5 h-5 shrink-0" />
                      <span>
                        QA decision recorded · <span className="font-code">{selectedItem.ncr_number}</span>
                      </span>
                    </div>
                    {selectedItem.quality_sign_off?.signed && (
                      <Button variant="primary" size="sm" onClick={() => void handleVerifyIntegrity()}>
                        Verify SHA-256 integrity
                      </Button>
                    )}
                  </div>

                  {selectedItem.quality_sign_off && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-sunken border border-line rounded-md p-3.5 space-y-2">
                        <div>
                          <span className="text-ink-muted">Decision: </span>
                          <span className="font-semibold text-ink">
                            {(selectedItem.quality_sign_off.decision || 'approve').replace('_', ' ')}
                          </span>
                        </div>
                        <div>
                          <span className="text-ink-muted">Reviewed by: </span>
                          <span className="font-semibold text-ink">
                            {selectedItem.quality_sign_off.signed_by || selectedItem.quality_sign_off.reviewed_by}
                          </span>
                        </div>
                        <div>
                          <span className="text-ink-muted">Remarks: </span>
                          <span className="text-ink">
                            {selectedItem.quality_sign_off.qa_remarks || selectedItem.quality_sign_off.approval_rationale}
                          </span>
                        </div>
                        {selectedItem.quality_sign_off.digital_certificate_hash && (
                          <div>
                            <span className="text-ink-muted">Certificate SHA-256:</span>
                            <div className="mt-1 font-code text-xs break-all text-brand-ink">
                              {selectedItem.quality_sign_off.digital_certificate_hash}
                            </div>
                          </div>
                        )}
                      </div>
                      {selectedItem.quality_sign_off.signature_url && (
                        <div className="bg-sunken border border-line rounded-md p-3 flex flex-col items-center justify-center">
                          <img
                            src={selectedItem.quality_sign_off.signature_url}
                            alt="QA signature"
                            className="max-h-28 object-contain"
                          />
                          <span className="text-xs text-ink-muted mt-1">Archived QA PNG signature</span>
                        </div>
                      )}
                    </div>
                  )}

                  {verifyResult && (
                    <Banner
                      tone={verifyResult.verified && !verifyResult.tampered ? 'ok' : 'danger'}
                      title={
                        verifyResult.verified && !verifyResult.tampered
                          ? 'Verified: canonical SHA-256 matches stored record'
                          : 'Tamper alert: recomputed hash differs from stored record'
                      }
                    >
                      <div className="flex items-center gap-2">
                        {verifyResult.verified && !verifyResult.tampered ? (
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                        ) : (
                          <ShieldX className="w-4 h-4 shrink-0" />
                        )}
                        <span className="font-code text-xs break-all">Computed: {verifyResult.computed_hash}</span>
                      </div>
                    </Banner>
                  )}
                </Card>
              )}

              {historyEntries.length > 0 && (
                <Card className="space-y-2.5">
                  <div className="text-sm font-semibold text-ink">QA decision history ({historyEntries.length})</div>
                  <div className="space-y-1.5">
                    {historyEntries.map((entry, idx) => (
                      <div key={idx} className="p-2.5 rounded-md bg-sunken border border-line text-xs flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-semibold text-ink">{entry.decision.replace('_', ' ')}</span>
                          <span className="text-ink-muted"> by {entry.actor_username} — {entry.remarks}</span>
                        </div>
                        <span className="text-ink-muted tabular-nums">
                          {new Date(entry.decided_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog open={pinModalOpen} onClose={() => setPinModalOpen(false)} title="Configure QA authorization PIN" size="sm">
        <form onSubmit={handleSavePin} className="space-y-3">
          <Field label="Current PIN" hint="Leave blank if setting a PIN for the first time.">
            <Input type="password" value={currentPinInput} onChange={(e) => setCurrentPinInput(e.target.value)} />
          </Field>
          <Field label="New PIN (4 to 12 characters)" required>
            <Input type="password" required minLength={4} maxLength={12} value={newPinInput} onChange={(e) => setNewPinInput(e.target.value)} />
          </Field>
          {pinFeedback && <p className="text-xs font-medium text-brand-ink">{pinFeedback}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPinModalOpen(false)}>Close</Button>
            <Button type="submit" variant="primary">Save PIN</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
