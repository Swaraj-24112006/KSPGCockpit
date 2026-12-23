import React, { useEffect, useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { cx } from '../../../lib/cx';
import { Badge, Banner, Button, Card, EmptyState, PageHeader } from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { NcmApiError } from '../api/ncmRequest';
import { CftAssignmentCard } from '../components/CftAssignmentCard';
import { CftMeetingPanel } from '../components/CftMeetingPanel';
import { NCM_STATUS_META, SEVERITY_TONE } from '../components/theme';
import { useNcmApi } from '../context/NcmApiContext';
import type { CftActionStatus, DefectCategory, DispositionType, NcmItemDto, SeverityLevel } from '../types';
import { CftThreadCard, DEFECT_CATEGORIES, DispositionFormCard, InspectionStepForm } from './CftWorkflowForms';

interface CftWorkflowViewProps {
  selectedNcrNumber: string | null;
  onSelectNcr: (ncrNumber: string) => void;
  onProceedToSignoff?: () => void;
}

export const CftWorkflowView: React.FC<CftWorkflowViewProps> = ({
  selectedNcrNumber,
  onSelectNcr,
  onProceedToSignoff,
}) => {
  const { ncmMe, items, cftDirectory, refreshItemsAndStats } = useNcmApi();
  const isCoordinator = ncmMe?.ncm_role === 'ncm_coordinator';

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
    () => items.find((i) => i.ncr_number === selectedNcrNumber) || activeWorkflowItems[0],
    [items, selectedNcrNumber, activeWorkflowItems]
  );

  const isAssignedCft = Boolean(
    ncmMe?.ncm_role === 'cft_member' &&
      selectedItem?.cft_assignments?.some((a) => a.active && a.user_id === ncmMe.user_id)
  );
  const cftEditableStage = Boolean(
    selectedItem &&
      (selectedItem.status === 'inward_logged' ||
        selectedItem.status === 'inspection_active' ||
        selectedItem.status === 'cft_in_review')
  );
  const canEditCft = isAssignedCft && cftEditableStage;

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [visualConfirmed, setVisualConfirmed] = useState(true);
  const [measuredVariance, setMeasuredVariance] = useState('');
  const [containmentAction, setContainmentAction] = useState('');
  const [inspNotes, setInspNotes] = useState('');
  const [inspDefectCat, setInspDefectCat] = useState<DefectCategory>(DEFECT_CATEGORIES[0]);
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
    if (selectedItem.inspection) {
      setVisualConfirmed(selectedItem.inspection.visual_defect_confirmed);
      setMeasuredVariance(selectedItem.inspection.measured_variance);
      setContainmentAction(selectedItem.inspection.containment_action);
      setInspNotes(selectedItem.inspection.notes);
    } else {
      setMeasuredVariance('');
      setContainmentAction('');
      setInspNotes('');
    }
    if (selectedItem.final_disposition) {
      setDispType(selectedItem.final_disposition.type);
      setTargetDestination(selectedItem.final_disposition.target_destination);
      setRoutingInstructions(selectedItem.final_disposition.routing_instructions);
      setEstHours(selectedItem.final_disposition.estimated_hours);
      setEstCost(selectedItem.final_disposition.estimated_cost);
      setRequiresCapa(selectedItem.final_disposition.requires_capa_8d);
      setDeviationPermit(selectedItem.final_disposition.deviation_permit_number);
    }
  }, [selectedItem]);

  const runAction = async (fn: () => Promise<void>, okMessage: string) => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await fn();
      setSuccessMsg(okMessage);
      await refreshItemsAndStats();
    } catch (err) {
      setErrorMsg(
        err instanceof NcmApiError ? err.message : err instanceof Error ? err.message : 'Action failed'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAssignCft = async (
    members: { user_id: number; username: string; full_name?: string; department?: string }[]
  ) => {
    if (!selectedItem) return;
    await runAction(async () => {
      await ncmClient.assignCftMembers(selectedItem.id, { version: selectedItem.version, members });
    }, `Assigned ${members.length} CFT member(s) to ${selectedItem.ncr_number}`);
  };

  const handleRecordInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    await runAction(async () => {
      await ncmClient.recordInspection(selectedItem.id, {
        version: selectedItem.version,
        visual_defect_confirmed: visualConfirmed,
        measured_variance: measuredVariance,
        containment_action: containmentAction,
        notes: inspNotes,
        defect_category: inspDefectCat,
        severity: inspSeverity,
      });
    }, `Containment findings recorded for ${selectedItem.ncr_number}`);
  };

  const handlePostCftMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !cftText.trim()) return;
    await runAction(async () => {
      await ncmClient.addCftMessage(selectedItem.id, {
        version: selectedItem.version,
        message: cftText.trim(),
        proposed_disposition: proposedDisp || undefined,
      });
      setCftText('');
      setProposedDisp('');
    }, `CFT note added on ${selectedItem.ncr_number}`);
  };

  const handleSaveDisposition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    await runAction(async () => {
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
    }, `CFT outcome submitted to QA for ${selectedItem.ncr_number}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isCoordinator ? 'CFT assignment & workflow monitor' : 'CFT meeting, actions & QA submission'}
        description={
          isCoordinator
            ? 'Assign CFT members to incoming cases and monitor CFT meetings. Only assigned CFT members can edit CFT actions.'
            : 'Conduct CFT meetings, record observations, manage action items, attach evidence, and submit outcomes to QA.'
        }
      />

      {errorMsg && (
        <Banner
          tone="danger"
          title="Workflow action failed"
          action={<Button variant="secondary" size="sm" onClick={() => void refreshItemsAndStats()}>Sync server state</Button>}
        >
          {errorMsg}
        </Banner>
      )}
      {successMsg && <Banner tone="ok" title="Workflow updated">{successMsg}</Banner>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-4 space-y-2 max-h-[720px] overflow-y-auto">
          <div className="text-sm font-semibold text-ink px-0.5">
            {isCoordinator ? 'Cases for CFT assignment' : 'My assigned CFT cases'} ({activeWorkflowItems.length})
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
                  active ? 'bg-brand-tint/40 border-brand' : 'bg-sunken border-line hover:border-brand/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code text-xs font-semibold text-brand-ink">{item.ncr_number}</span>
                  <Badge tone={SEVERITY_TONE[item.severity]}>{item.severity}</Badge>
                </div>
                <div className="text-xs font-semibold text-ink truncate">
                  {item.serial_number} · {item.part_number}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={st.tone} dot={st.dot}>{st.label}</Badge>
                  <span className="font-code text-xs text-ink-muted tabular-nums">
                    v{item.version} · {item.ageing_hours.toFixed(1)}h
                  </span>
                </div>
              </button>
            );
          })}
          {activeWorkflowItems.length === 0 && (
            <EmptyState
              title="No active CFT items"
              body={
                isCoordinator
                  ? 'No quarantined parts currently awaiting CFT review.'
                  : 'No cases are currently assigned to you by the NCM Coordinator.'
              }
            />
          )}
        </Card>

        <div className="lg:col-span-8 space-y-4">
          {!selectedItem ? (
            <Card>
              <EmptyState title="Select an NCR item" body="Choose a case from the left queue to inspect details." />
            </Card>
          ) : (
            <>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-code text-base font-semibold text-brand-ink">{selectedItem.ncr_number}</span>
                    <Badge tone={NCM_STATUS_META[selectedItem.status].tone} dot={NCM_STATUS_META[selectedItem.status].dot}>
                      {NCM_STATUS_META[selectedItem.status].label}
                    </Badge>
                    <span className="text-xs font-code text-ink-muted">v{selectedItem.version}</span>
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    {selectedItem.part_name} ({selectedItem.part_number}) · Serial{' '}
                    <span className="font-code text-ink">{selectedItem.serial_number}</span> · {selectedItem.defect_category}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isCoordinator && selectedItem.status !== 'cleared_and_issued' && !selectedItem.urgent_escalated && (
                    <Button
                      variant="danger"
                      size="sm"
                      icon={Flame}
                      disabled={busy}
                      onClick={() => void runAction(() => ncmClient.escalateItem(selectedItem.id).then(() => undefined), `Escalated ${selectedItem.ncr_number}`)}
                    >
                      Escalate
                    </Button>
                  )}
                  {onProceedToSignoff && selectedItem.status === 'pending_qa_signoff' && (
                    <Button variant="primary" size="sm" onClick={onProceedToSignoff}>
                      View QA status
                    </Button>
                  )}
                </div>
              </Card>

              {selectedItem.quality_sign_off?.decision === 'return_to_cft' &&
                selectedItem.status === 'cft_in_review' && (
                  <Banner tone="warn" title="Returned by QA for follow-up CFT review">
                    QA remarks: {selectedItem.quality_sign_off.qa_remarks || selectedItem.quality_sign_off.approval_rationale}
                  </Banner>
                )}

              <CftAssignmentCard
                item={selectedItem}
                isCoordinator={isCoordinator}
                directory={cftDirectory}
                busy={busy}
                onAssign={handleAssignCft}
              />

              {canEditCft && (
                <InspectionStepForm
                  canInspect={canEditCft}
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

              <CftMeetingPanel
                item={selectedItem}
                canEdit={canEditCft}
                busy={busy}
                onSaveMeeting={(payload) => runAction(() => ncmClient.saveCftMeeting(selectedItem.id, payload).then(() => undefined), `CFT meeting findings saved for ${selectedItem.ncr_number}`)}
                onCreateAction={(payload) => runAction(() => ncmClient.createCftAction(selectedItem.id, payload).then(() => undefined), 'Action item added')}
                onUpdateActionStatus={(aid, status) => runAction(() => ncmClient.updateCftAction(selectedItem.id, aid, { status }).then(() => undefined), 'Action item updated')}
                onDeleteAction={(aid) => runAction(() => ncmClient.deleteCftAction(selectedItem.id, aid).then(() => undefined), 'Action item removed')}
                onUploadEvidence={(form) => runAction(() => ncmClient.uploadCftEvidence(selectedItem.id, form).then(() => undefined), 'Evidence attached')}
                onDeleteEvidence={(evId) => runAction(() => ncmClient.deleteCftEvidence(selectedItem.id, evId).then(() => undefined), 'Evidence removed')}
              />

              <CftThreadCard
                selectedItem={selectedItem}
                canEdit={canEditCft}
                busy={busy}
                proposedDisp={proposedDisp}
                setProposedDisp={setProposedDisp}
                cftText={cftText}
                setCftText={setCftText}
                onSubmit={handlePostCftMessage}
              />

              {canEditCft && (selectedItem.status === 'cft_in_review' || selectedItem.status === 'inspection_active') && (
                <DispositionFormCard
                  canSaveDisp={canEditCft}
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
