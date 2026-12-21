import React, { useEffect, useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { cx } from '../../../lib/cx';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { NCM_STATUS_META, SEVERITY_TONE } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type {
  DefectCategory,
  DispositionType,
  NcmItemDto,
  SeverityLevel,
} from '../types';
import {
  CftThreadCard,
  DEFECT_CATEGORIES,
  DispositionFormCard,
  InspectionStepForm,
} from './CftWorkflowForms';

interface CftWorkflowViewProps {
  selectedNcrNumber: string | null;
  onSelectNcr: (ncrNumber: string) => void;
  onProceedToSignoff: () => void;
}

export const CftWorkflowView: React.FC<CftWorkflowViewProps> = ({
  selectedNcrNumber,
  onSelectNcr,
  onProceedToSignoff,
}) => {
  const { ncmMe, items, refreshItemsAndStats } = useNcmApi();

  const activeWorkflowItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.status === 'inward_logged' ||
          i.status === 'inspection_active' ||
          i.status === 'cft_in_review' ||
          i.ncr_number === selectedNcrNumber
      ),
    [items, selectedNcrNumber]
  );

  const selectedItem: NcmItemDto | undefined = useMemo(
    () =>
      items.find((i) => i.ncr_number === selectedNcrNumber) ||
      activeWorkflowItems[0],
    [items, selectedNcrNumber, activeWorkflowItems]
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [visualConfirmed, setVisualConfirmed] = useState(true);
  const [measuredVariance, setMeasuredVariance] = useState('');
  const [containmentAction, setContainmentAction] = useState('');
  const [inspNotes, setInspNotes] = useState('');
  const [inspDefectCat, setInspDefectCat] = useState<DefectCategory>(
    DEFECT_CATEGORIES[0]
  );
  const [inspSeverity, setInspSeverity] = useState<SeverityLevel>('Major');

  const [cftText, setCftText] = useState('');
  const [proposedDisp, setProposedDisp] = useState<DispositionType | ''>('');

  const [dispType, setDispType] = useState<DispositionType>('rework');
  const [targetDestination, setTargetDestination] = useState('Rework Bay R-02');
  const [routingInstructions, setRoutingInstructions] = useState('');
  const [estHours, setEstHours] = useState('2.5');
  const [estCost, setEstCost] = useState('120.00');
  const [requiresCapa, setRequiresCapa] = useState(false);
  const [deviationPermit, setDeviationPermit] = useState('');

  useEffect(() => {
    if (!selectedItem) return;
    setInspDefectCat(selectedItem.defect_category);
    setInspSeverity(selectedItem.severity);
    if (selectedItem.final_disposition) {
      setDispType(selectedItem.final_disposition.type);
      setTargetDestination(selectedItem.final_disposition.target_destination);
      setRoutingInstructions(
        selectedItem.final_disposition.routing_instructions
      );
      setEstHours(selectedItem.final_disposition.estimated_hours);
      setEstCost(selectedItem.final_disposition.estimated_cost);
      setRequiresCapa(selectedItem.final_disposition.requires_capa_8d);
      setDeviationPermit(selectedItem.final_disposition.deviation_permit_number);
    }
  }, [selectedItem]);

  const canInspect = Boolean(
    ncmMe?.ncm_role === 'qa_lead' ||
      ncmMe?.ncm_role === 'mfg_engineer' ||
      ncmMe?.is_superadmin
  );
  const canSaveDisp = Boolean(
    ncmMe?.ncm_role === 'qa_lead' ||
      ncmMe?.ncm_role === 'mfg_engineer' ||
      ncmMe?.ncm_role === 'plant_manager' ||
      ncmMe?.is_superadmin
  );

  const handleRecordInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await ncmClient.recordInspection(selectedItem.id, {
        version: selectedItem.version,
        visual_defect_confirmed: visualConfirmed,
        measured_variance: measuredVariance,
        containment_action: containmentAction,
        notes: inspNotes,
        defect_category: inspDefectCat,
        severity: inspSeverity,
      });
      setSuccessMsg(`Inspection recorded for ${selectedItem.ncr_number}`);
      await refreshItemsAndStats();
    } catch (err) {
      setErrorMsg(
        err instanceof NcmApiError
          ? err.message
          : 'Failed to record inspection'
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePostCftMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !cftText.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await ncmClient.addCftMessage(selectedItem.id, {
        version: selectedItem.version,
        message: cftText.trim(),
        proposed_disposition: proposedDisp || undefined,
      });
      setCftText('');
      setProposedDisp('');
      setSuccessMsg(`CFT comment posted on ${selectedItem.ncr_number}`);
      await refreshItemsAndStats();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post CFT note');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDisposition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await ncmClient.saveDisposition(selectedItem.id, {
        version: selectedItem.version,
        type: dispType,
        target_destination: targetDestination,
        routing_instructions: routingInstructions,
        estimated_hours: estHours,
        estimated_cost: estCost,
        requires_capa_8d: requiresCapa,
        deviation_permit_number: deviationPermit,
      });
      setSuccessMsg(
        `Final disposition saved; ${selectedItem.ncr_number} moved to Pending QA Sign-Off.`
      );
      await refreshItemsAndStats();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save disposition'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEscalate = async () => {
    if (!selectedItem) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await ncmClient.escalateItem(selectedItem.id);
      setSuccessMsg(`Urgent escalation triggered for ${selectedItem.ncr_number}`);
      await refreshItemsAndStats();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Escalation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inspection, CFT collaboration & disposition"
        description="Optimistic-locked workflow transitions from inward quarantine through CFT review and disposition routing."
      />

      {errorMsg && (
        <Banner
          tone="danger"
          title="Workflow action failed"
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refreshItemsAndStats()}
            >
              Sync server state
            </Button>
          }
        >
          {errorMsg}
        </Banner>
      )}

      {successMsg && (
        <Banner tone="ok" title="Workflow updated">
          {successMsg}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-4 space-y-2 max-h-[720px] overflow-y-auto">
          <div className="text-sm font-semibold text-ink px-0.5">
            Active CFT queue ({activeWorkflowItems.length})
          </div>

          {activeWorkflowItems.map((item) => {
            const active = selectedItem?.id === item.id;
            const st = NCM_STATUS_META[item.status];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNcr(item.ncr_number)}
                className={cx(
                  'w-full text-left p-3 rounded-md border transition-colors cursor-pointer space-y-1.5',
                  active
                    ? 'bg-brand-tint/40 border-brand'
                    : 'bg-sunken border-line hover:border-brand/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code text-xs font-semibold text-brand-ink">
                    {item.ncr_number}
                  </span>
                  <Badge tone={SEVERITY_TONE[item.severity]}>{item.severity}</Badge>
                </div>
                <div className="text-xs font-semibold text-ink truncate">
                  {item.serial_number} · {item.part_number}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={st.tone} dot={st.dot}>
                    {st.label}
                  </Badge>
                  <span className="font-code text-xs text-ink-muted tabular-nums">
                    v{item.version} · {item.ageing_hours.toFixed(1)}h
                  </span>
                </div>
              </button>
            );
          })}

          {activeWorkflowItems.length === 0 && (
            <EmptyState
              title="No active workflow items"
              body="All quarantined parts have already completed CFT review."
            />
          )}
        </Card>

        <div className="lg:col-span-8 space-y-4">
          {!selectedItem ? (
            <Card>
              <EmptyState
                title="Select an NCR item from the queue"
                body="Choose a part on the left to inspect, collaborate with CFT, or propose disposition."
              />
            </Card>
          ) : (
            <>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-code text-base font-semibold text-brand-ink">
                      {selectedItem.ncr_number}
                    </span>
                    <Badge
                      tone={NCM_STATUS_META[selectedItem.status].tone}
                      dot={NCM_STATUS_META[selectedItem.status].dot}
                    >
                      {NCM_STATUS_META[selectedItem.status].label}
                    </Badge>
                    <span className="text-xs font-code text-ink-muted">
                      Lock v{selectedItem.version}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    {selectedItem.part_name} ({selectedItem.part_number}) · Serial{' '}
                    <span className="font-code text-ink">
                      {selectedItem.serial_number}
                    </span>{' '}
                    · {selectedItem.defect_category}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedItem.status !== 'cleared_and_issued' &&
                    !selectedItem.urgent_escalated && (
                      <Button
                        variant="danger"
                        size="sm"
                        icon={Flame}
                        disabled={busy}
                        onClick={() => void handleEscalate()}
                      >
                        Escalate
                      </Button>
                    )}
                  {selectedItem.status === 'pending_qa_signoff' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={onProceedToSignoff}
                    >
                      Proceed to QA sign-off
                    </Button>
                  )}
                </div>
              </Card>

              {selectedItem.status === 'inward_logged' && (
                <InspectionStepForm
                  canInspect={canInspect}
                  busy={busy}
                  visualConfirmed={visualConfirmed}
                  setVisualConfirmed={setVisualConfirmed}
                  measuredVariance={measuredVariance}
                  setMeasuredVariance={setMeasuredVariance}
                  containmentAction={containmentAction}
                  setContainmentAction={setContainmentAction}
                  inspDefectCat={inspDefectCat}
                  setInspDefectCat={setInspDefectCat}
                  inspSeverity={inspSeverity}
                  setInspSeverity={setInspSeverity}
                  inspNotes={inspNotes}
                  setInspNotes={setInspNotes}
                  onSubmit={handleRecordInspection}
                />
              )}

              {(selectedItem.status === 'inspection_active' ||
                selectedItem.status === 'cft_in_review') && (
                <CftThreadCard
                  selectedItem={selectedItem}
                  busy={busy}
                  proposedDisp={proposedDisp}
                  setProposedDisp={setProposedDisp}
                  cftText={cftText}
                  setCftText={setCftText}
                  onSubmit={handlePostCftMessage}
                />
              )}

              {selectedItem.status === 'cft_in_review' && (
                <DispositionFormCard
                  canSaveDisp={canSaveDisp}
                  busy={busy}
                  dispType={dispType}
                  setDispType={setDispType}
                  targetDestination={targetDestination}
                  setTargetDestination={setTargetDestination}
                  estHours={estHours}
                  setEstHours={setEstHours}
                  estCost={estCost}
                  setEstCost={setEstCost}
                  routingInstructions={routingInstructions}
                  setRoutingInstructions={setRoutingInstructions}
                  requiresCapa={requiresCapa}
                  setRequiresCapa={setRequiresCapa}
                  deviationPermit={deviationPermit}
                  setDeviationPermit={setDeviationPermit}
                  onSubmit={handleSaveDisposition}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
