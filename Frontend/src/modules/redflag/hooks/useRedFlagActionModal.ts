import React, { useState, useEffect } from 'react';
import { RedFlag, RedFlagComment, RedFlagAuditLogEntry } from '../../../types';
import { useRedFlag, useRedFlagLookups } from '../context/RedFlagContext';
import * as api from '../api/redflags';
import { getUser } from '../../../lib/auth';
import { getUserRedFlagRole } from '../../../lib/rbac';

export function useRedFlagActionModal(params: {
  redFlag: RedFlag;
  onUpdate: (id: string, updatedData: Partial<RedFlag>) => void;
  onEscalateToPpsr: (id: string) => Promise<void>;
  onConvertToKaizen: (id: string) => Promise<void>;
  onLinkToFiveS: (id: string) => Promise<void>;
}) {
  const { redFlag, onUpdate, onEscalateToPpsr, onConvertToKaizen, onLinkToFiveS } = params;
  const [activeTab, setActiveTab] = useState<'details' | 'containment' | 'rca' | 'sustenance' | 'escalation' | 'comments' | 'governance'>('details');
  const [showCamera, setShowCamera] = useState<'evidence' | 'closure' | null>(null);
  const [isEscalating, setIsEscalating] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { actions, currentUser, showDevRoleSwitch } = useRedFlag();
  const { plants, departments, employees } = useRedFlagLookups();
  const currentPlant = plants.find(p => p.code === redFlag.mfName || p.name === redFlag.mfName);
  const [earlyCloseDialogOpen, setEarlyCloseDialogOpen] = useState<boolean>(false);
  const [earlyCloseReasonInput, setEarlyCloseReasonInput] = useState<string>('');

  const [commentsList, setCommentsList] = useState<RedFlagComment[]>(redFlag.comments || []);
  const [newCommentBody, setNewCommentBody] = useState('');
  const [newCommentType, setNewCommentType] = useState<RedFlagComment['commentType']>('COMMENT');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [auditLogs, setAuditLogs] = useState<RedFlagAuditLogEntry[]>([]);
  const [loadingAuditLogs, setLoadingAuditLogs] = useState(false);
  const [reassignTargetPerson, setReassignTargetPerson] = useState(redFlag.targetPersonId || '');
  const [reassignTargetDept, setReassignTargetDept] = useState(redFlag.targetDepartmentId || '');
  const [reassignReason, setReassignReason] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenTargetStatus, setReopenTargetStatus] = useState<string>('Open');

  const allowed = redFlag.allowedActions || [];
  const serverModuleRole = (
    (currentUser?.moduleRole && currentUser.moduleRole !== 'none' ? currentUser.moduleRole : null) ||
    getUserRedFlagRole(getUser()) ||
    'none'
  );
  const isCoordinator =
    serverModuleRole === 'coordinator' || serverModuleRole === 'admin' || serverModuleRole === 'superadmin' || Boolean(currentUser?.isPlantHead);
  const canEditDetails = allowed.includes('editDetails');
  const canSubmitContainment = allowed.includes('submitContainment');
  const canApproveContainment = allowed.includes('approveContainment');
  const canRejectContainment = allowed.includes('rejectContainment');
  const canSaveRootCause = allowed.includes('saveRootCause');
  const canSaveActionDraft = allowed.includes('saveActionDraft');
  const canReturnForCorrections = allowed.includes('returnForCorrections');
  const canStartSustenance = allowed.includes('startSustenance');
  const canLogAudit1 = allowed.includes('logAudit:1');
  const canLogAudit2 = allowed.includes('logAudit:2');
  const canLogAudit3 = allowed.includes('logAudit:3');
  const canCloseFlag = allowed.includes('close');
  const canEarlyClose = allowed.includes('closeEarly');
  const canReassign = allowed.includes('reassign');
  const canReopen = allowed.includes('reopen');
  const canViewAuditLogs = allowed.includes('viewAuditLogs') || isCoordinator;
  const canComment = allowed.includes('comment');
  const canEscalate = isCoordinator || serverModuleRole === 'quality_reviewer' || canSubmitContainment || canSaveRootCause;

  const canSaveCurrentTab =
    (activeTab === 'details' && canEditDetails) ||
    (activeTab === 'containment' && (canSubmitContainment || canSaveActionDraft || canApproveContainment)) ||
    (activeTab === 'rca' && (canSaveRootCause || canSaveActionDraft)) ||
    (activeTab === 'sustenance' && (canStartSustenance || canCloseFlag || canEditDetails));

  const [formData, setFormData] = useState({
    raisedBy: redFlag.raisedBy || '',
    raisedByDepartment: redFlag.raisedByDepartment || '',
    targetDepartment: redFlag.targetDepartment || '',
    targetPerson: redFlag.targetPerson || redFlag.teamLeader || '',
    qaCustodian: redFlag.qaCustodian || '',
    qaCustodianNotes: redFlag.qaCustodianNotes || '',
    severity: redFlag.severity || 'Major (Quarantine)',
    category5M: redFlag.category5M || 'Method',
    redFlagType: redFlag.redFlagType || 'Quality',
    redFlagSubType: redFlag.redFlagSubType || '',
    redFlagDescription: redFlag.redFlagDescription || '',
    evidencePhoto: redFlag.evidencePhoto || '',
    teamLeader: redFlag.teamLeader || '',
    closureResponsibility: redFlag.closureResponsibility || redFlag.qaCustodian || '',
    targetDate: redFlag.targetDate || '',
    raisedTimestamp: redFlag.raisedTimestamp || redFlag.raisedDate || '',
    containmentTimestamp: redFlag.containmentTimestamp || new Date().toISOString().replace('T', ' ').substring(0, 16),
    containmentTimeGap: redFlag.containmentTimeGap || '',
    containmentStatus: redFlag.containmentStatus || 'Pending',
    suspectQtyQuarantined: redFlag.suspectQtyQuarantined || 0,
    quarantineTagNo: redFlag.quarantineTagNo || `QT-${redFlag.redFlagNo}`,
    quarantineLocation: redFlag.quarantineLocation || '',
    sortingQtyInspected: redFlag.sortingQtyInspected || 0,
    sortingQtyOk: redFlag.sortingQtyOk || 0,
    sortingQtyRejected: redFlag.sortingQtyRejected || 0,
    containmentAction: redFlag.containmentAction || redFlag.immediateActionTaken || '',
    countermeasurePhoto: redFlag.countermeasurePhoto || redFlag.closureEvidence || '',
    actionTakenBy: redFlag.actionTakenBy || redFlag.targetPerson || '',
    containmentVerifiedBy: redFlag.containmentVerifiedBy || '',
    containmentVerifiedDate: redFlag.containmentVerifiedDate || '',
    why1: redFlag.why1 || '',
    why2: redFlag.why2 || '',
    why3: redFlag.why3 || '',
    why4: redFlag.why4 || '',
    rootCause5Why: redFlag.rootCause5Why || '',
    systematicPermanentAction: redFlag.systematicPermanentAction || '',
    sopUpdated: redFlag.standardizationUpdates?.sopUpdated || false,
    pfmeaUpdated: redFlag.standardizationUpdates?.pfmeaUpdated || false,
    controlPlanUpdated: redFlag.standardizationUpdates?.controlPlanUpdated || false,
    onePointLessonIssued: redFlag.standardizationUpdates?.onePointLessonIssued || false,
    sustenanceStartDate: redFlag.sustenanceStartDate || '',
    month1Check: redFlag.month1Check || { month: 1 as const, targetDays: 30, scheduledDate: '', status: 'Pending' as const },
    month2Check: redFlag.month2Check || { month: 2 as const, targetDays: 60, scheduledDate: '', status: 'Pending' as const },
    month3Check: redFlag.month3Check || { month: 3 as const, targetDays: 90, scheduledDate: '', status: 'Pending' as const },
    sustenanceAchieved: redFlag.sustenanceAchieved || false,
    closureEvidence: redFlag.closureEvidence || '',
    closureDate: redFlag.closureDate || '',
    validationTrialShifts: redFlag.validationTrialShifts || 5,
    validationTrialResults: redFlag.validationTrialResults || '',
    approvedByQA: redFlag.approvedByQA || '',
    approvedByProduction: redFlag.approvedByProduction || currentPlant?.plantHeadLabel || '',
    status: redFlag.status || 'Open'
  });

  useEffect(() => {
    setCommentsList(redFlag.comments || []);
  }, [redFlag.id, redFlag.comments]);

  useEffect(() => {
    if (activeTab === 'comments') {
      actions.fetchComments(redFlag.id).then(setCommentsList).catch(() => {});
    } else if (activeTab === 'governance' && canViewAuditLogs) {
      setLoadingAuditLogs(true);
      actions.fetchAuditLogs(redFlag.id).then(setAuditLogs).catch(() => {}).finally(() => setLoadingAuditLogs(false));
    }
  }, [activeTab, redFlag.id]);

  const flashSaved = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleSaveDraftInModal = async () => {
    setSaveError(null);
    try {
      const payload: api.ActionDraftPayload = activeTab === 'containment'
        ? {
            containment: {
              actionTakenBy: formData.actionTakenBy,
              suspectQtyQuarantined: Number(formData.suspectQtyQuarantined) || 0,
              quarantineTagNo: formData.quarantineTagNo,
              quarantineLocation: formData.quarantineLocation,
              sortingQtyInspected: Number(formData.sortingQtyInspected) || 0,
              sortingQtyOk: Number(formData.sortingQtyOk) || 0,
              sortingQtyRejected: Number(formData.sortingQtyRejected) || 0,
              containmentAction: formData.containmentAction,
            },
            rowVersion: redFlag.rowVersion,
          }
        : {
            rootCause: {
              why1: formData.why1, why2: formData.why2, why3: formData.why3, why4: formData.why4,
              rootCause5Why: formData.rootCause5Why, systematicPermanentAction: formData.systematicPermanentAction,
              sopUpdated: formData.sopUpdated, pfmeaUpdated: formData.pfmeaUpdated,
              controlPlanUpdated: formData.controlPlanUpdated, onePointLessonIssued: formData.onePointLessonIssued,
            },
            rowVersion: redFlag.rowVersion,
          };
      const updated = await actions.saveActionDraft(redFlag.id, payload, redFlag.rowVersion);
      onUpdate(redFlag.id, updated);
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save draft.');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentBody.trim() || isPostingComment) return;
    setIsPostingComment(true);
    setSaveError(null);
    try {
      const created = await actions.addComment(redFlag.id, { body: newCommentBody.trim(), commentType: newCommentType });
      setCommentsList((prev) => [...prev, created]);
      setNewCommentBody('');
    } catch (err: any) {
      setSaveError(err.message || 'Failed to post comment.');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleCoordinatorReassign = async () => {
    setSaveError(null);
    try {
      const updated = await actions.reassignRedFlag(redFlag.id, {
        targetPerson: reassignTargetPerson || undefined,
        targetDepartment: reassignTargetDept || undefined,
        reason: reassignReason.trim() || undefined,
        rowVersion: redFlag.rowVersion,
      }, redFlag.rowVersion);
      onUpdate(redFlag.id, updated);
      setReassignReason('');
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to reassign Action Owner.');
    }
  };

  const handleCoordinatorReopen = async () => {
    if (!reopenReason.trim()) {
      setSaveError('Reopening a Red Flag requires a justification reason.');
      return;
    }
    setSaveError(null);
    try {
      const updated = await actions.reopenRedFlag(redFlag.id, {
        reason: reopenReason.trim(),
        targetStatus: reopenTargetStatus || 'Open',
        rowVersion: redFlag.rowVersion,
      }, redFlag.rowVersion);
      onUpdate(redFlag.id, updated);
      setReopenReason('');
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to reopen Red Flag.');
    }
  };

  const handleSaveAll = async (targetStatus?: RedFlag['status']) => {
    setSaveError(null);
    try {
      let updatedFlag: RedFlag = redFlag;
      if (targetStatus === 'Closed') {
        updatedFlag = await actions.closeRedFlag(redFlag.id, {
          validationTrialShifts: Number(formData.validationTrialShifts) || 5,
          validationTrialResults: formData.validationTrialResults,
          closureEvidence: formData.closureEvidence,
          rowVersion: redFlag.rowVersion
        });
      } else if (activeTab === 'details') {
        updatedFlag = await actions.patchRedFlag(redFlag.id, {
          raisedBy: formData.raisedBy, raisedByDepartment: formData.raisedByDepartment,
          targetDepartment: formData.targetDepartment, targetPerson: formData.targetPerson,
          qaCustodian: formData.qaCustodian, qaCustodianNotes: formData.qaCustodianNotes,
          severity: formData.severity as any, category5M: formData.category5M as any,
          redFlagType: formData.redFlagType as any, redFlagSubType: formData.redFlagSubType,
          redFlagDescription: formData.redFlagDescription, evidencePhoto: formData.evidencePhoto,
          teamLeader: formData.teamLeader, closureResponsibility: formData.closureResponsibility, targetDate: formData.targetDate,
        }, redFlag.rowVersion);
      } else if (activeTab === 'containment') {
        updatedFlag = await actions.submitContainment(redFlag.id, {
          containmentAction: formData.containmentAction,
          suspectQtyQuarantined: Number(formData.suspectQtyQuarantined) || 0,
          quarantineTagNo: formData.quarantineTagNo, quarantineLocation: formData.quarantineLocation,
          sortingQtyInspected: Number(formData.sortingQtyInspected) || 0,
          sortingQtyOk: Number(formData.sortingQtyOk) || 0,
          sortingQtyRejected: Number(formData.sortingQtyRejected) || 0,
          countermeasurePhoto: formData.countermeasurePhoto, actionTakenBy: formData.actionTakenBy,
          containmentTimestamp: formData.containmentTimestamp, rowVersion: redFlag.rowVersion
        });
      } else if (activeTab === 'rca') {
        updatedFlag = await actions.saveRootCause(redFlag.id, {
          why1: formData.why1, why2: formData.why2, why3: formData.why3, why4: formData.why4,
          rootCause5Why: formData.rootCause5Why, systematicPermanentAction: formData.systematicPermanentAction,
          targetDate: formData.targetDate,
          standardizationUpdates: {
            sopUpdated: formData.sopUpdated, pfmeaUpdated: formData.pfmeaUpdated,
            controlPlanUpdated: formData.controlPlanUpdated, onePointLessonIssued: formData.onePointLessonIssued
          },
          rowVersion: redFlag.rowVersion
        });
      } else if (activeTab === 'sustenance') {
        if (targetStatus === 'Under-Sustenance') {
          updatedFlag = await actions.startSustenance(redFlag.id, { notes: formData.qaCustodianNotes }, redFlag.rowVersion);
        } else {
          updatedFlag = await actions.patchRedFlag(redFlag.id, {
            qaCustodianNotes: formData.qaCustodianNotes,
            validationTrialShifts: Number(formData.validationTrialShifts) || 0,
            validationTrialResults: formData.validationTrialResults,
            closureEvidence: formData.closureEvidence
          }, redFlag.rowVersion);
        }
      }
      onUpdate(redFlag.id, updatedFlag);
      setFormData(prev => ({ ...prev, ...updatedFlag }));
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Save failed.');
    }
  };

  const handleEarlyClosureSubmit = async () => {
    if (!earlyCloseReasonInput.trim()) {
      alert('Early closure requires a valid justification reason.');
      return;
    }
    setSaveError(null);
    try {
      const updatedFlag = await actions.closeRedFlag(redFlag.id, {
        earlyClosureReason: earlyCloseReasonInput.trim(),
        validationTrialShifts: Number(formData.validationTrialShifts) || 5,
        validationTrialResults: formData.validationTrialResults,
        closureEvidence: formData.closureEvidence,
        rowVersion: redFlag.rowVersion
      });
      onUpdate(redFlag.id, updatedFlag);
      setFormData(prev => ({ ...prev, ...updatedFlag }));
      setEarlyCloseDialogOpen(false);
      setEarlyCloseReasonInput('');
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Early closure failed.');
    }
  };

  const updateMonthAudit = async (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected' | 'Pending', observations?: string) => {
    setSaveError(null);
    try {
      const updatedFlag = await actions.logAudit(redFlag.id, month, {
        status,
        observations: observations || `Month ${month} Sustenance check ${status}.`
      }, redFlag.rowVersion);
      onUpdate(redFlag.id, updatedFlag);
      setFormData(prev => ({ ...prev, ...updatedFlag }));
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || `Month ${month} audit logging failed.`);
    }
  };

  const handleStartSustenance = async () => {
    setSaveError(null);
    try {
      const updatedFlag = await actions.startSustenance(redFlag.id, { notes: formData.qaCustodianNotes }, redFlag.rowVersion);
      onUpdate(redFlag.id, updatedFlag);
      setFormData(prev => ({ ...prev, ...updatedFlag }));
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Failed to start sustenance.');
    }
  };

  const handleApproveContainment = async () => {
    setSaveError(null);
    try {
      const updated = await actions.approveContainment(redFlag.id, formData.qaCustodianNotes || 'Containment verified.', redFlag.rowVersion);
      onUpdate(redFlag.id, updated);
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Containment approval failed.');
    }
  };

  const handleRejectContainment = async () => {
    const reason = window.prompt('Enter Quality rejection remarks for Action Owner:');
    if (!reason || !reason.trim()) return;
    setSaveError(null);
    try {
      const updated = await actions.rejectContainment(redFlag.id, reason.trim(), redFlag.rowVersion);
      onUpdate(redFlag.id, updated);
      flashSaved();
    } catch (err: any) {
      setSaveError(err.message || 'Containment rejection failed.');
    }
  };

  const handleEscalatePPSR = async () => { setIsEscalating('ppsr'); try { await onEscalateToPpsr(redFlag.id); } finally { setIsEscalating(null); } };
  const handleConvertKaizen = async () => { setIsEscalating('kaizen'); try { await onConvertToKaizen(redFlag.id); } finally { setIsEscalating(null); } };
  const handleLinkFiveS = async () => { setIsEscalating('fives'); try { await onLinkToFiveS(redFlag.id); } finally { setIsEscalating(null); } };

  return {
    activeTab, setActiveTab, showCamera, setShowCamera, isEscalating, saveToast, saveError, setSaveError,
    showDevRoleSwitch, departments, employees,
    earlyCloseDialogOpen, setEarlyCloseDialogOpen, earlyCloseReasonInput, setEarlyCloseReasonInput,
    commentsList, newCommentBody, setNewCommentBody, newCommentType, setNewCommentType, isPostingComment,
    auditLogs, loadingAuditLogs, reassignTargetPerson, setReassignTargetPerson,
    reassignTargetDept, setReassignTargetDept, reassignReason, setReassignReason,
    reopenReason, setReopenReason, reopenTargetStatus, setReopenTargetStatus,
    serverModuleRole, isCoordinator, canSubmitContainment, canApproveContainment, canRejectContainment,
    canStartSustenance, canLogAudit1, canLogAudit2, canLogAudit3, canCloseFlag, canEarlyClose,
    canReassign, canReopen, canViewAuditLogs, canComment, canSaveActionDraft, canSaveCurrentTab,
    formData, setFormData,
    handleSaveDraftInModal, handlePostComment, handleCoordinatorReassign, handleCoordinatorReopen,
    handleSaveAll, handleEarlyClosureSubmit, updateMonthAudit, handleStartSustenance,
    handleApproveContainment, handleRejectContainment,
    handleEscalatePPSR, handleConvertKaizen, handleLinkFiveS
  };
}
