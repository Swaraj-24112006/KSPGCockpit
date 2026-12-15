import { RedFlag } from '../../../types';
import * as api from '../api/redflags';
import { computeTimeGapLabel, dataUriToPngBlob } from '../redflagPresets';

export interface SheetActionsCtx {
  actions: ReturnType<typeof import('../context/RedFlagContext').useRedFlag>['actions'];
  activeFlag: RedFlag | null;
  onAddRedFlag: (rf: Partial<RedFlag>) => void;
  onUpdateRedFlag?: (id: string, data: Partial<RedFlag>) => void;
  onNavigateToTracker?: () => void;
  setWorkflowStage: (s: 'initiator' | 'containment' | 'rootcause' | 'quality') => void;
  setError: (msg: string | null) => void;
  setSuccessBanner: (msg: string | null) => void;
  setIsSavingDraft: (v: boolean) => void;
  isCoordinator: boolean;
}

export async function submitStage1Initiator(
  ctx: SheetActionsCtx,
  s: {
    redFlagDescription: string;
    beforeAttachmentId: string | null;
    setBeforeAttachmentId: (id: string | null) => void;
    photoBefore: string;
    raisedTimestamp: string;
    mfName: string;
    lineAreaName: string;
    stationName: string;
    modelName: string;
    redFlagType: string;
    redFlagSubType: string;
    severity: string;
    category5M: string;
    targetDepartment: string;
    targetPerson: string;
    qaCustodian: string;
    repetitiveOccurrence: 'First Time' | 'Repetitive';
    targetDate: string;
    raisedBy: string;
    raisedByDepartment: string;
    raisedByRole: string;
  }
) {
  ctx.setError(null);
  if (!s.redFlagDescription.trim()) {
    ctx.setError('Initiator must describe the defect/anomaly observed at the station.');
    return;
  }
  if (!s.beforeAttachmentId && !s.photoBefore) {
    ctx.setError('Point-of-Defect Photo (T0) is compulsory. Please take a photo, upload a file, or click a Preset.');
    return;
  }

  let attachmentId = s.beforeAttachmentId;
  if (!attachmentId && s.photoBefore && s.photoBefore.startsWith('data:')) {
    try {
      const b = await dataUriToPngBlob(s.photoBefore);
      const up = await ctx.actions.uploadAttachment(b, 'evidence_photo');
      if (up && up.id) {
        attachmentId = up.id;
        s.setBeforeAttachmentId(up.id);
      }
    } catch (err) {
      console.warn('Could not upload preset/base64 attachment to server:', err);
    }
  }

  const formattedRaisedTs = s.raisedTimestamp.replace('T', ' ');
  try {
    const created = await ctx.actions.raiseRedFlag({
      description: s.redFlagDescription,
      evidenceAttachmentId: attachmentId || undefined,
      evidencePhoto: s.photoBefore,
      plant: s.mfName,
      line: s.lineAreaName,
      station: s.stationName,
      model: s.modelName,
      redFlagType: s.redFlagType,
      redFlagSubType: s.redFlagSubType,
      severity: s.severity,
      category5M: s.category5M,
      targetDepartment: s.targetDepartment,
      targetPerson: s.targetPerson,
      qaCustodian: s.qaCustodian,
      repetitiveOccurrence: s.repetitiveOccurrence,
      targetDate: s.targetDate || undefined,
      raisedBy: s.raisedBy,
      raisedByDepartment: s.raisedByDepartment,
      raisedByRole: s.raisedByRole,
      raisedTimestamp: formattedRaisedTs
    });

    if (created && created.id) {
      ctx.onAddRedFlag(created);
      ctx.setSuccessBanner(`Stage 1 Complete: Red Flag raised with Point-of-Defect Photo and routed to Target Person (${s.targetPerson}) for Stage 2 Containment.`);
      setTimeout(() => {
        ctx.setSuccessBanner(null);
        if (ctx.onNavigateToTracker) ctx.onNavigateToTracker();
      }, 1200);
    } else {
      throw new Error('Server did not return a valid created Red Flag record.');
    }
  } catch (err: any) {
    console.error('Failed to raise Red Flag:', err);
    ctx.setError(err.message || 'Failed to raise Red Flag. Please check required fields.');
  }
}

export async function submitStage2Containment(
  ctx: SheetActionsCtx,
  s: {
    containmentAction: string;
    afterAttachmentId: string | null;
    setAfterAttachmentId: (id: string | null) => void;
    photoAfter: string;
    containmentTimestamp: string;
    suspectQtyQuarantined: number;
    quarantineTagNo: string;
    quarantineLocation: string;
    sortingQtyInspected: number;
    sortingQtyOk: number;
    sortingQtyRejected: number;
    targetActionBy: string;
  }
) {
  if (!ctx.activeFlag) return;
  ctx.setError(null);
  if (!s.containmentAction.trim()) {
    ctx.setError('Target Person must describe immediate containment & quarantine actions taken.');
    return;
  }
  if (!s.afterAttachmentId && !s.photoAfter) {
    ctx.setError('Target Person must capture/upload the Containment Photo (T1) to prove physical containment.');
    return;
  }

  let attachmentId = s.afterAttachmentId;
  if (!attachmentId && s.photoAfter && s.photoAfter.startsWith('data:')) {
    try {
      const b = await dataUriToPngBlob(s.photoAfter);
      const up = await ctx.actions.uploadAttachment(b, 'countermeasure_photo');
      if (up && up.id) {
        attachmentId = up.id;
        s.setAfterAttachmentId(up.id);
      }
    } catch (err) {
      console.warn('Could not upload containment photo blob:', err);
    }
  }

  const formattedContainmentTs = s.containmentTimestamp.replace('T', ' ');
  const raisedTs = ctx.activeFlag.raisedTimestamp || ctx.activeFlag.raisedDate || '';
  const gapLabel = computeTimeGapLabel(raisedTs, formattedContainmentTs);

  try {
    const updated = await ctx.actions.submitContainment(ctx.activeFlag.id, {
      containmentAction: s.containmentAction,
      suspectQtyQuarantined: Number(s.suspectQtyQuarantined) || 0,
      quarantineTagNo: s.quarantineTagNo,
      quarantineLocation: s.quarantineLocation,
      sortingQtyInspected: Number(s.sortingQtyInspected) || 0,
      sortingQtyOk: Number(s.sortingQtyOk) || 0,
      sortingQtyRejected: Number(s.sortingQtyRejected) || 0,
      countermeasureAttachmentId: attachmentId || undefined,
      countermeasurePhoto: s.photoAfter,
      actionTakenBy: s.targetActionBy || ctx.activeFlag.targetPerson,
      containmentTimestamp: formattedContainmentTs,
      rowVersion: ctx.activeFlag.rowVersion
    });

    if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
    ctx.setError(null);
    ctx.setSuccessBanner(`Stage 2 Complete: Containment Photo & Quarantine Controls submitted (${gapLabel}). Transitioning to Stage 3 Root Cause & CAPA.`);
    setTimeout(() => {
      ctx.setSuccessBanner(null);
      ctx.setWorkflowStage('rootcause');
    }, 1000);
  } catch (err: any) {
    console.error('Failed to submit containment:', err);
    ctx.setError(err.message || 'Failed to submit containment action.');
  }
}

export async function submitStage3RootCause(
  ctx: SheetActionsCtx,
  s: {
    why1: string;
    why2: string;
    why3: string;
    why4: string;
    rootCause5Why: string;
    systematicPermanentAction: string;
    targetDate: string;
    sopUpdated: boolean;
    pfmeaUpdated: boolean;
    controlPlanUpdated: boolean;
    onePointLessonIssued: boolean;
  }
) {
  if (!ctx.activeFlag) return;
  ctx.setError(null);
  if (!s.rootCause5Why.trim()) {
    ctx.setError('Please provide the 5-Why root cause statement.');
    return;
  }
  if (!s.systematicPermanentAction.trim()) {
    ctx.setError('Please describe the permanent corrective action / Poka-Yoke deployed.');
    return;
  }

  try {
    const updated = await ctx.actions.saveRootCause(ctx.activeFlag.id, {
      why1: s.why1,
      why2: s.why2,
      why3: s.why3,
      why4: s.why4,
      rootCause5Why: s.rootCause5Why,
      systematicPermanentAction: s.systematicPermanentAction,
      targetDate: s.targetDate || ctx.activeFlag.targetDate,
      standardizationUpdates: {
        sopUpdated: s.sopUpdated,
        pfmeaUpdated: s.pfmeaUpdated,
        controlPlanUpdated: s.controlPlanUpdated,
        onePointLessonIssued: s.onePointLessonIssued
      },
      rowVersion: ctx.activeFlag.rowVersion
    });

    if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
    ctx.setError(null);
    ctx.setSuccessBanner('Stage 3 Complete: 5-Why Root Cause & Permanent Action (CAPA) submitted. Ready for Stage 4 Quality Verification.');
    setTimeout(() => {
      ctx.setSuccessBanner(null);
      ctx.setWorkflowStage('quality');
    }, 1000);
  } catch (err: any) {
    console.error('Failed to save root cause:', err);
    ctx.setError(err.message || 'Failed to submit root cause analysis.');
  }
}

export async function saveStageDraftAction(
  ctx: SheetActionsCtx,
  stage: 'containment' | 'rootcause',
  s: {
    targetActionBy: string;
    suspectQtyQuarantined: number;
    quarantineTagNo: string;
    quarantineLocation: string;
    sortingQtyInspected: number;
    sortingQtyOk: number;
    sortingQtyRejected: number;
    containmentAction: string;
    why1: string;
    why2: string;
    why3: string;
    why4: string;
    rootCause5Why: string;
    systematicPermanentAction: string;
    sopUpdated: boolean;
    pfmeaUpdated: boolean;
    controlPlanUpdated: boolean;
    onePointLessonIssued: boolean;
  }
) {
  if (!ctx.activeFlag) return;
  ctx.setError(null);
  ctx.setIsSavingDraft(true);
  try {
    const payload: api.ActionDraftPayload =
      stage === 'containment'
        ? {
            containment: {
              actionTakenBy: s.targetActionBy,
              suspectQtyQuarantined: Number(s.suspectQtyQuarantined) || 0,
              quarantineTagNo: s.quarantineTagNo,
              quarantineLocation: s.quarantineLocation,
              sortingQtyInspected: Number(s.sortingQtyInspected) || 0,
              sortingQtyOk: Number(s.sortingQtyOk) || 0,
              sortingQtyRejected: Number(s.sortingQtyRejected) || 0,
              containmentAction: s.containmentAction,
            },
            rowVersion: ctx.activeFlag.rowVersion,
          }
        : {
            rootCause: {
              why1: s.why1,
              why2: s.why2,
              why3: s.why3,
              why4: s.why4,
              rootCause5Why: s.rootCause5Why,
              systematicPermanentAction: s.systematicPermanentAction,
              sopUpdated: s.sopUpdated,
              pfmeaUpdated: s.pfmeaUpdated,
              controlPlanUpdated: s.controlPlanUpdated,
              onePointLessonIssued: s.onePointLessonIssued,
            },
            rowVersion: ctx.activeFlag.rowVersion,
          };
    const updated = await ctx.actions.saveActionDraft(ctx.activeFlag.id, payload, ctx.activeFlag.rowVersion);
    if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
    ctx.setSuccessBanner(`Saved Stage ${stage === 'containment' ? '2 Containment' : '3 Root Cause'} progress draft.`);
    setTimeout(() => ctx.setSuccessBanner(null), 2500);
  } catch (err: any) {
    ctx.setError(err.message || 'Failed to save progress draft.');
  } finally {
    ctx.setIsSavingDraft(false);
  }
}

export async function submitStage4Quality(
  ctx: SheetActionsCtx,
  decision: 'approve_containment' | 'start_sustenance' | 'reject_containment' | 'return_rootcause',
  qaVerificationNotes: string
) {
  if (!ctx.activeFlag) return;
  ctx.setError(null);

  try {
    if (decision === 'reject_containment') {
      if (!qaVerificationNotes.trim()) {
        ctx.setError('Please enter QA rejection remarks before sending back to the Action Owner.');
        return;
      }
      const updated = await ctx.actions.rejectContainment(ctx.activeFlag.id, qaVerificationNotes.trim(), ctx.activeFlag.rowVersion);
      if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
      ctx.setSuccessBanner('Containment rejected by Quality Reviewer. Returned to Action Owner for Stage 2 rework.');
      setTimeout(() => ctx.setSuccessBanner(null), 2500);
      return;
    }

    if (decision === 'return_rootcause') {
      if (!qaVerificationNotes.trim()) {
        ctx.setError('Please enter Quality return feedback before returning to the Action Owner.');
        return;
      }
      const updated = await ctx.actions.returnForCorrections(
        ctx.activeFlag.id,
        { reason: qaVerificationNotes.trim(), targetStage: 'rootcause', rowVersion: ctx.activeFlag.rowVersion },
        ctx.activeFlag.rowVersion
      );
      if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
      ctx.setSuccessBanner('Returned to Action Owner with Quality feedback for Stage 3 corrections.');
      setTimeout(() => ctx.setSuccessBanner(null), 2500);
      return;
    }

    if (decision === 'approve_containment') {
      const updated = await ctx.actions.approveContainment(ctx.activeFlag.id, qaVerificationNotes, ctx.activeFlag.rowVersion);
      if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
      ctx.setSuccessBanner('Quality Reviewer approved Action Owner Containment Action.');
      setTimeout(() => ctx.setSuccessBanner(null), 2500);
      return;
    }

    if (decision === 'start_sustenance') {
      let overrideReason: string | undefined;
      if (ctx.activeFlag.status !== 'In-Progress' && ctx.isCoordinator) {
        const entered = window.prompt(
          'Stage 3 Root Cause is not yet In-Progress. Coordinator override requires a justification reason:'
        );
        if (!entered || !entered.trim()) return;
        overrideReason = entered.trim();
      }
      const updated = await ctx.actions.startSustenance(
        ctx.activeFlag.id,
        { notes: qaVerificationNotes, overrideReason },
        ctx.activeFlag.rowVersion
      );
      if (ctx.onUpdateRedFlag) ctx.onUpdateRedFlag(ctx.activeFlag.id, updated);
      ctx.setSuccessBanner('Quality Reviewer verified CAPA and initiated 3-Month Sustenance tracking (Point Kept OPEN).');
      setTimeout(() => {
        ctx.setSuccessBanner(null);
        if (ctx.onNavigateToTracker) ctx.onNavigateToTracker();
      }, 1200);
    }
  } catch (err: any) {
    console.error('Failed Quality action:', err);
    ctx.setError(err.message || 'Failed to perform quality action.');
  }
}
