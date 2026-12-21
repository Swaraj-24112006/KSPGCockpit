import React, { useMemo, useState } from 'react';
import {
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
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
  Textarea,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { SignaturePad } from '../components/SignaturePad';
import { NCM_STATUS_META } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type { NcmItemDto, SignoffVerifyDto } from '../types';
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

interface QualitySignOffViewProps {
  selectedNcrNumber: string | null;
  onSelectNcr: (ncrNumber: string) => void;
}

export const QualitySignOffView: React.FC<QualitySignOffViewProps> = ({
  selectedNcrNumber,
  onSelectNcr,
}) => {
  const { ncmMe, items, refreshItemsAndStats } = useNcmApi();

  const relevantItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.status === 'pending_qa_signoff' ||
          i.status === 'qa_approved' ||
          i.status === 'cleared_and_issued' ||
          i.ncr_number === selectedNcrNumber
      ),
    [items, selectedNcrNumber]
  );

  const selectedItem: NcmItemDto | undefined = useMemo(
    () =>
      items.find((i) => i.ncr_number === selectedNcrNumber) ||
      relevantItems.find((i) => i.status === 'pending_qa_signoff') ||
      relevantItems[0],
    [items, selectedNcrNumber, relevantItems]
  );

  const [comments, setComments] = useState(
    'Verified root cause & containment. Authorized for disposition execution.'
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

  const isQaLead = Boolean(ncmMe?.ncm_role === 'qa_lead' || ncmMe?.is_superadmin);

  const handleSignOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !signatureDataUrl) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setVerifyResult(null);
    try {
      const updated = await ncmClient.signOff(selectedItem.id, {
        version: selectedItem.version,
        comments: comments.trim(),
        pin,
        capa_case: capaCase.trim() || undefined,
        signature: signatureDataUrl,
      });
      soundManager.playApprovalChime();
      setPin('');
      setCapaCase('');
      setSuccessMsg(
        `Signed off ${updated.ncr_number} · Certificate ${updated.quality_sign_off?.digital_certificate_hash.slice(
          0,
          16
        )}...`
      );
      await refreshItemsAndStats();
    } catch (err) {
      if (err instanceof NcmApiError && err.status === 403) {
        soundManager.playGateSecurityAlarm();
      }
      setErrorMsg(err instanceof Error ? err.message : 'Sign-off failed');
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
      await ncmClient.setOrChangePin(
        newPinInput,
        currentPinInput.trim() || undefined
      );
      setPinFeedback('Sign-off PIN saved securely.');
      setCurrentPinInput('');
      setNewPinInput('');
    } catch (err) {
      setPinFeedback(err instanceof Error ? err.message : 'PIN update failed');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="QA lead digital sign-off & certificate verification"
        description="Server-enforced QA lead PIN check (5-attempt lockout), MinIO PNG signature archival, and SHA-256 verification."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={KeyRound}
            onClick={() => setPinModalOpen(true)}
          >
            Set / change sign-off PIN
          </Button>
        }
      />

      {errorMsg && (
        <Banner tone="danger" title="Sign-off action failed">
          {errorMsg}
        </Banner>
      )}

      {successMsg && (
        <Banner tone="ok" title="Sign-off recorded">
          {successMsg}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto">
          <div className="text-sm font-semibold text-ink px-0.5">
            Sign-off & signed records ({relevantItems.length})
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
                  active
                    ? 'bg-brand-tint/40 border-brand'
                    : 'bg-sunken border-line hover:border-brand/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code text-xs font-semibold text-brand-ink">
                    {item.ncr_number}
                  </span>
                  <Badge tone={st.tone} dot={st.dot}>
                    {st.label}
                  </Badge>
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
              title="No sign-off records"
              body="Items appear here once CFT submits a final disposition."
            />
          )}
        </Card>

        <div className="lg:col-span-8 space-y-4">
          {!selectedItem ? (
            <Card>
              <EmptyState
                title="No items awaiting QA sign-off"
                body="Select an item from the queue once it reaches Pending QA sign-off."
              />
            </Card>
          ) : selectedItem.status === 'pending_qa_signoff' ? (
            <Card>
              <form onSubmit={handleSignOff} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Authorize <span className="font-code">{selectedItem.ncr_number}</span>
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Disposition: {formatDispositionLabel(selectedItem.final_disposition?.type)} ·{' '}
                      {selectedItem.final_disposition?.target_destination}
                    </p>
                  </div>
                  {!isQaLead && (
                    <Badge tone="danger">
                      <Lock className="w-3 h-3 mr-1" />
                      QA lead role required
                    </Badge>
                  )}
                </div>

                <Field label="Approval rationale" required>
                  <Textarea
                    rows={2}
                    required
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Field label="QA authorization PIN" required>
                    <Input
                      type="password"
                      required
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Enter your PIN"
                    />
                  </Field>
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
                      placeholder={
                        selectedItem.final_disposition?.requires_capa_8d
                          ? 'Auto CAPA-YYYY-XXXX on sign-off'
                          : 'Optional'
                      }
                    />
                  </Field>
                </div>

                <SignaturePad onSignatureChange={setSignatureDataUrl} />

                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  disabled={!isQaLead || !pin || !signatureDataUrl}
                  className="w-full justify-center"
                >
                  Execute cryptographic QA sign-off
                </Button>
              </form>
            </Card>
          ) : (
            <Card stripe="ok" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-ok-ink">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span>
                    Immutable sign-off certificate ·{' '}
                    <span className="font-code">{selectedItem.ncr_number}</span>
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleVerifyIntegrity()}
                >
                  Verify SHA-256 integrity
                </Button>
              </div>

              {selectedItem.quality_sign_off && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-sunken border border-line rounded-md p-3.5 space-y-2">
                    <div>
                      <span className="text-ink-muted">Signed by: </span>
                      <span className="font-semibold text-ink">
                        {selectedItem.quality_sign_off.signed_by} (
                        {selectedItem.quality_sign_off.badge_id})
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted">CAPA case: </span>
                      <span className="font-code text-ink">
                        {selectedItem.quality_sign_off.capa_case_number || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-ink-muted">Certificate SHA-256:</span>
                      <div className="mt-1 font-code text-xs break-all text-brand-ink">
                        {selectedItem.quality_sign_off.digital_certificate_hash}
                      </div>
                    </div>
                  </div>
                  {selectedItem.quality_sign_off.signature_url && (
                    <div className="bg-sunken border border-line rounded-md p-3 flex flex-col items-center justify-center">
                      <img
                        src={selectedItem.quality_sign_off.signature_url}
                        alt="QA lead signature"
                        className="max-h-28 object-contain"
                      />
                      <span className="text-xs text-ink-muted mt-1">
                        Presigned MinIO PNG
                      </span>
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
                    <span className="font-code text-xs break-all">
                      Computed: {verifyResult.computed_hash}
                    </span>
                  </div>
                </Banner>
              )}
            </Card>
          )}
        </div>
      </div>

      <Dialog
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Configure NCM sign-off PIN"
        size="sm"
      >
        <form onSubmit={handleSavePin} className="space-y-3">
          <Field
            label="Current PIN"
            hint="Leave blank if setting a PIN for the first time."
          >
            <Input
              type="password"
              value={currentPinInput}
              onChange={(e) => setCurrentPinInput(e.target.value)}
            />
          </Field>
          <Field label="New PIN (4 to 12 characters)" required>
            <Input
              type="password"
              required
              minLength={4}
              maxLength={12}
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value)}
            />
          </Field>
          {pinFeedback && (
            <p className="text-xs font-medium text-brand-ink">{pinFeedback}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPinModalOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary">
              Save PIN
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
