import React, { useState, useEffect, useMemo } from 'react';
import { RedFlag, RedFlagRole } from '../../../types';
import { useRedFlag, useRedFlagLookups } from '../context/RedFlagContext';
import { getUser } from '../../../lib/auth';
import { getUserRedFlagRole } from '../../../lib/rbac';
import { presetRedFlagImages } from '../redflagPresets';
import {
  submitStage1Initiator,
  submitStage2Containment,
  submitStage3RootCause,
  saveStageDraftAction,
  submitStage4Quality,
} from './redFlagSheetActions';

function resolveStage(s: string): 'initiator' | 'containment' | 'rootcause' | 'quality' {
  if (s === 'target' || s === 'containment') return 'containment';
  if (s === 'rootcause' || s === 'rca') return 'rootcause';
  if (s === 'quality') return 'quality';
  return 'initiator';
}

function nowFormatted() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function useRedFlagSheetForm(params: {
  redFlags: RedFlag[];
  onAddRedFlag: (rf: Partial<RedFlag>) => void;
  onUpdateRedFlag?: (id: string, data: Partial<RedFlag>) => void;
  onNavigateToTracker?: () => void;
  initialWorkflowStage: string;
  initialSelectedFlagId: string | null;
  currentRole: RedFlagRole;
  onChangeRole?: (role: RedFlagRole) => void;
  onRoleChange?: (role: RedFlagRole) => void;
}) {
  const { redFlags, onAddRedFlag, onUpdateRedFlag, onNavigateToTracker, initialWorkflowStage, initialSelectedFlagId, currentRole, onChangeRole, onRoleChange } = params;
  const [workflowStage, setWorkflowStage] = useState<'initiator' | 'containment' | 'rootcause' | 'quality'>(resolveStage(initialWorkflowStage));
  const [activeRole, setActiveRole] = useState<RedFlagRole>(currentRole);
  const { actions, currentUser, showDevRoleSwitch } = useRedFlag();
  const { plants, departments, config } = useRedFlagLookups();
  const targetDepartments = useMemo(() => (Array.isArray(departments) ? departments.filter((d) => d.canBeTarget !== false) : []), [departments]);
  const [beforeAttachmentId, setBeforeAttachmentId] = useState<string | null>(null);
  const [afterAttachmentId, setAfterAttachmentId] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);

  useEffect(() => {
    if (initialWorkflowStage) setWorkflowStage(resolveStage(initialWorkflowStage));
  }, [initialWorkflowStage]);

  useEffect(() => {
    setActiveRole(currentRole);
  }, [currentRole]);

  const handleRoleChange = (role: RedFlagRole) => {
    setActiveRole(role);
    if (onChangeRole) onChangeRole(role);
    if (onRoleChange) onRoleChange(role);
  };

  const [selectedFlagId, setSelectedFlagId] = useState<string>(() => {
    if (initialSelectedFlagId) return initialSelectedFlagId;
    const firstOpen = redFlags.find(r => r.status === 'Open' || r.containmentStatus === 'Pending');
    return firstOpen ? firstOpen.id : (redFlags[0]?.id || '');
  });

  useEffect(() => {
    if (initialSelectedFlagId) setSelectedFlagId(initialSelectedFlagId);
    else if (!selectedFlagId && redFlags.length > 0) {
      const firstOpen = redFlags.find(r => r.status === 'Open' || r.containmentStatus === 'Pending');
      setSelectedFlagId(firstOpen ? firstOpen.id : redFlags[0].id);
    }
  }, [initialSelectedFlagId, redFlags]);

  const activeFlag = redFlags.find(r => r.id === selectedFlagId) || redFlags[0] || null;

  const [raisedBy, setRaisedBy] = useState(currentUser?.label || '');
  const [raisedByDepartment, setRaisedByDepartment] = useState(currentUser?.department || '');
  const [raisedByRole, setRaisedByRole] = useState(currentUser?.roles?.[0] || '');
  const [raisedTimestamp, setRaisedTimestamp] = useState(nowFormatted());
  const [targetDepartment, setTargetDepartment] = useState('');
  const [targetPerson, setTargetPerson] = useState('');
  const [mfName, setMfName] = useState('');
  const [lineAreaName, setLineAreaName] = useState('');
  const [modelName, setModelName] = useState('');
  const [stationName, setStationName] = useState('');
  const [redFlagType, setRedFlagType] = useState<'Quality' | 'Safety' | 'Machine' | 'Process' | 'Material' | '5S' | ''>('');
  const [redFlagSubType, setRedFlagSubType] = useState('');
  const [severity, setSeverity] = useState<'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)' | ''>('');
  const [category5M, setCategory5M] = useState<'Man' | 'Machine' | 'Method' | 'Material' | 'Measurement' | 'Environment' | ''>('');
  const [repetitiveOccurrence] = useState<'First Time' | 'Repetitive'>('First Time');
  const [redFlagDescription, setRedFlagDescription] = useState('');
  const [photoBefore, setPhotoBefore] = useState(presetRedFlagImages.genericBefore);
  const [qaCustodian, setQaCustodian] = useState('');
  const selectedPlantObj = plants.find(p => p.code === mfName || p.name === mfName);

  useEffect(() => {
    if (!activeFlag && !qaCustodian && selectedPlantObj?.defaultQaCustodianLabel) {
      setQaCustodian(selectedPlantObj.defaultQaCustodianLabel);
    }
  }, [activeFlag, qaCustodian, selectedPlantObj]);

  const defaultDays = config?.defaultTargetDays ?? (config as any)?.default_target_days ?? 5;
  const [targetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + defaultDays);
    return d.toISOString().split('T')[0];
  });

  useEffect(() => {
    if (!activeFlag && currentUser) {
      if (!raisedBy && currentUser.label) setRaisedBy(currentUser.label);
      if (!raisedByDepartment && currentUser.department) setRaisedByDepartment(currentUser.department);
      if (!raisedByRole && currentUser.roles?.[0]) setRaisedByRole(currentUser.roles[0]);
    }
  }, [currentUser, activeFlag]);

  const [targetActionBy, setTargetActionBy] = useState('');
  const [containmentTimestamp, setContainmentTimestamp] = useState(nowFormatted());
  const [suspectQtyQuarantined, setSuspectQtyQuarantined] = useState<number>(0);
  const [quarantineTagNo, setQuarantineTagNo] = useState('');
  const [quarantineLocation, setQuarantineLocation] = useState('');
  useEffect(() => {
    if (!activeFlag && selectedPlantObj?.defaultQuarantineLocation && !quarantineLocation) {
      setQuarantineLocation(selectedPlantObj.defaultQuarantineLocation);
    }
  }, [selectedPlantObj, activeFlag, quarantineLocation]);
  const [sortingQtyInspected, setSortingQtyInspected] = useState<number>(0);
  const [sortingQtyOk, setSortingQtyOk] = useState<number>(0);
  const [sortingQtyRejected, setSortingQtyRejected] = useState<number>(0);
  const [containmentAction, setContainmentAction] = useState('');
  const [photoAfter, setPhotoAfter] = useState(presetRedFlagImages.genericAfter);

  const [why1, setWhy1] = useState('');
  const [why2, setWhy2] = useState('');
  const [why3, setWhy3] = useState('');
  const [why4, setWhy4] = useState('');
  const [rootCause5Why, setRootCause5Why] = useState('');
  const [systematicPermanentAction, setSystematicPermanentAction] = useState('');
  const [sopUpdated, setSopUpdated] = useState(false);
  const [pfmeaUpdated, setPfmeaUpdated] = useState(false);
  const [controlPlanUpdated, setControlPlanUpdated] = useState(false);
  const [onePointLessonIssued, setOnePointLessonIssued] = useState(false);
  const [qaVerifierName, setQaVerifierName] = useState(currentUser?.label || '');
  const [qaVerificationNotes, setQaVerificationNotes] = useState('');

  useEffect(() => {
    if (activeFlag) {
      const cDraft = activeFlag.actionDraft?.containment || {};
      const rDraft = activeFlag.actionDraft?.rootCause || {};
      setTargetActionBy(activeFlag.actionTakenBy || cDraft.actionTakenBy || activeFlag.targetPerson || '');
      setContainmentTimestamp(activeFlag.containmentTimestamp ? activeFlag.containmentTimestamp.replace(' ', 'T') : nowFormatted());
      setSuspectQtyQuarantined(activeFlag.suspectQtyQuarantined ?? cDraft.suspectQtyQuarantined ?? 0);
      setQuarantineTagNo(activeFlag.quarantineTagNo || cDraft.quarantineTagNo || `QT-${activeFlag.redFlagNo}`);
      setQuarantineLocation(activeFlag.quarantineLocation || cDraft.quarantineLocation || '');
      setSortingQtyInspected(activeFlag.sortingQtyInspected ?? cDraft.sortingQtyInspected ?? 0);
      setSortingQtyOk(activeFlag.sortingQtyOk ?? cDraft.sortingQtyOk ?? 0);
      setSortingQtyRejected(activeFlag.sortingQtyRejected ?? cDraft.sortingQtyRejected ?? activeFlag.suspectQtyQuarantined ?? 0);
      setContainmentAction(activeFlag.containmentAction || activeFlag.immediateActionTaken || cDraft.containmentAction || '');
      setPhotoAfter(activeFlag.countermeasurePhoto || activeFlag.closureEvidence || '');
      setWhy1(activeFlag.why1 || rDraft.why1 || '');
      setWhy2(activeFlag.why2 || rDraft.why2 || '');
      setWhy3(activeFlag.why3 || rDraft.why3 || '');
      setWhy4(activeFlag.why4 || rDraft.why4 || '');
      setRootCause5Why(activeFlag.rootCause5Why || rDraft.rootCause5Why || '');
      setSystematicPermanentAction(activeFlag.systematicPermanentAction || rDraft.systematicPermanentAction || '');
      setSopUpdated(activeFlag.standardizationUpdates?.sopUpdated ?? rDraft.sopUpdated ?? false);
      setPfmeaUpdated(activeFlag.standardizationUpdates?.pfmeaUpdated ?? rDraft.pfmeaUpdated ?? false);
      setControlPlanUpdated(activeFlag.standardizationUpdates?.controlPlanUpdated ?? rDraft.controlPlanUpdated ?? false);
      setOnePointLessonIssued(activeFlag.standardizationUpdates?.onePointLessonIssued ?? rDraft.onePointLessonIssued ?? false);
      setQaVerifierName(activeFlag.qaCustodian || currentUser?.label || '');
      setQaVerificationNotes(activeFlag.qaCustodianNotes || '');
    }
  }, [activeFlag?.id]);

  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const serverModuleRole = (
    (currentUser?.moduleRole && currentUser.moduleRole !== 'none' ? currentUser.moduleRole : null) ||
    getUserRedFlagRole(getUser()) ||
    'none'
  );
  const isCoordinator =
    serverModuleRole === 'coordinator' || serverModuleRole === 'admin' || serverModuleRole === 'superadmin' ||
    Boolean(currentUser?.isPlantHead) || (showDevRoleSwitch && activeRole === 'Plant Head');
  const isInitiatorAuthorized = isCoordinator || serverModuleRole === 'initiator' || (showDevRoleSwitch && activeRole === 'Initiator');
  const isTargetAuthorized = Boolean(
    activeFlag && (activeFlag.allowedActions ? activeFlag.allowedActions.includes('submitContainment') : isCoordinator || (showDevRoleSwitch && activeRole === 'Target Person'))
  );
  const isRcaAuthorized = Boolean(
    activeFlag && (activeFlag.allowedActions ? activeFlag.allowedActions.includes('saveRootCause') : isCoordinator || (showDevRoleSwitch && activeRole === 'Target Person'))
  );
  const canSaveDraft = Boolean(activeFlag && activeFlag.allowedActions?.includes('saveActionDraft'));
  const canApproveContainment = Boolean(activeFlag && activeFlag.allowedActions?.includes('approveContainment'));
  const canRejectContainment = Boolean(activeFlag && activeFlag.allowedActions?.includes('rejectContainment'));
  const canReturnForCorrections = Boolean(activeFlag && activeFlag.allowedActions?.includes('returnForCorrections'));
  const canStartSustenance = Boolean(activeFlag && activeFlag.allowedActions?.includes('startSustenance'));
  const isQualityAuthorized = canApproveContainment || canRejectContainment || canReturnForCorrections || canStartSustenance;

  const latestReturnFeedback = useMemo(() => {
    if (!activeFlag) return null;
    const returnComment = [...(activeFlag.comments || [])].reverse().find((c) => c.commentType === 'RETURN_FEEDBACK' || c.commentType === 'CLARIFICATION_REQUEST');
    if (returnComment) return `${returnComment.authorName}: ${returnComment.body}`;
    return activeFlag.qaCustodianNotes || null;
  }, [activeFlag]);

  const loadInitiatorPreset = (presetType: 'torque' | 'leak') => {
    const pastTime = new Date(Date.now() - 78 * 60 * 1000);
    const yyyy = pastTime.getFullYear();
    const mm = String(pastTime.getMonth() + 1).padStart(2, '0');
    const dd = String(pastTime.getDate()).padStart(2, '0');
    const hh = String(pastTime.getHours()).padStart(2, '0');
    const min = String(pastTime.getMinutes()).padStart(2, '0');
    setRaisedTimestamp(`${yyyy}-${mm}-${dd}T${hh}:${min}`);
    if (presetType === 'torque') {
      setPhotoBefore(presetRedFlagImages.torqueDefectBefore);
      setRedFlagType('Quality'); setRedFlagSubType(''); setSeverity('Major (Quarantine)'); setCategory5M('Machine');
      setLineAreaName(''); setStationName(''); setModelName('');
      setRaisedBy(currentUser?.label || ''); setRaisedByDepartment(currentUser?.department || '');
      setTargetDepartment('Maintenance'); setTargetPerson('');
      setRedFlagDescription('Digital torque wrench #TW-04 reading 12.4 Nm on bolt M10 while standard SOP specifies 18.0 Nm (+/- 0.5 Nm). Calibration drift spotted during hourly patrol check. Assigned to Maintenance Lead for immediate containment and WIP quarantine.');
    } else {
      setPhotoBefore(presetRedFlagImages.leakBefore);
      setRedFlagType('Machine'); setRedFlagSubType('Hydraulic Seal Leakage'); setSeverity('Critical (Line Stop)'); setCategory5M('Method');
      setLineAreaName('Moulding Bay 3 (Chakan)'); setStationName('Hydraulic Press HP-02'); setModelName('Cylinder Assy C-40');
      setRaisedBy('Sneha Kulkarni (QA Inspector)'); setRaisedByDepartment('Quality'); setTargetDepartment('Maintenance'); setTargetPerson('Anand Joshi (Hydraulics Tech)');
      setRedFlagDescription('High-pressure hydraulic oil leaking from cylinder seal joint onto operator station. Pressure dropping from 140 bar to 95 bar, creating short-moulding defect risk and slip hazard.');
    }
    setError(null);
  };

  const loadContainmentPreset = () => {
    setPhotoAfter(activeFlag?.redFlagType === 'Machine' ? presetRedFlagImages.leakAfter : presetRedFlagImages.torqueDefectAfter);
    setContainmentTimestamp(nowFormatted());
    setSuspectQtyQuarantined(18);
    setQuarantineTagNo(`QT-${activeFlag?.redFlagNo || 'RF-108'}`);
    setQuarantineLocation(`${activeFlag?.mfName || 'MF1'} Locked Quarantine Cage #2`);
    setSortingQtyInspected(60); setSortingQtyOk(42); setSortingQtyRejected(18);
    setContainmentAction('1. Stopped station immediately and tagged suspect batch since last OK hourly check (60 pcs inspected: 42 OK, 18 quarantined in Red Hold Cage with Tag). 2. Replaced/re-calibrated faulty unit against master standard. 3. Uploaded Containment Photo after verifying first-off 5 consecutive pieces.');
    setError(null);
  };

  const loadRcaPreset = () => {
    setWhy1('Torque/pressure drifted below lower specification limit during shift run');
    setWhy2('Internal locking collar loosened due to high-frequency vibration');
    setWhy3('Preventive check sheet only verified static reading at weekly interval');
    setWhy4('No physical anti-rotation pin or controller automated shut-off interlock');
    setRootCause5Why('Absence of shift-start positive lock pin and auto-cutoff interlock on station controller');
    setSystematicPermanentAction('Installed mechanical anti-rotation lock collar and PLC lower-limit pressure/torque auto-stop interlock.');
    setSopUpdated(true); setPfmeaUpdated(true); setControlPlanUpdated(true); setOnePointLessonIssued(true);
    setError(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const kind = target === 'before' ? 'evidence_photo' : 'countermeasure_photo';
      const res = await actions.uploadAttachment(file, kind);
      if (target === 'before') { setBeforeAttachmentId(res.id); setPhotoBefore(res.url); }
      else { setAfterAttachmentId(res.id); setPhotoAfter(res.url); }
    } catch (err: any) {
      setError(err.message || 'Photo upload failed.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const ctx = {
    actions, activeFlag, onAddRedFlag, onUpdateRedFlag, onNavigateToTracker,
    setWorkflowStage, setError, setSuccessBanner, setIsSavingDraft, isCoordinator
  };

  return {
    workflowStage, setWorkflowStage, activeRole, showDevRoleSwitch, handleRoleChange,
    selectedFlagId, setSelectedFlagId, activeFlag, targetDepartments, isUploadingPhoto, isSavingDraft,
    raisedBy, setRaisedBy, raisedByDepartment, setRaisedByDepartment, raisedTimestamp, setRaisedTimestamp,
    targetDepartment, setTargetDepartment, targetPerson, setTargetPerson,
    mfName, setMfName, lineAreaName, setLineAreaName, modelName, setModelName, stationName, setStationName,
    redFlagType, setRedFlagType, severity, setSeverity, category5M, setCategory5M,
    redFlagDescription, setRedFlagDescription, photoBefore, setPhotoBefore, qaCustodian, setQaCustodian,
    targetActionBy, setTargetActionBy, containmentTimestamp, setContainmentTimestamp,
    suspectQtyQuarantined, setSuspectQtyQuarantined, quarantineTagNo, setQuarantineTagNo,
    quarantineLocation, setQuarantineLocation, sortingQtyInspected, setSortingQtyInspected,
    sortingQtyOk, setSortingQtyOk, sortingQtyRejected, setSortingQtyRejected,
    containmentAction, setContainmentAction, photoAfter, setPhotoAfter,
    why1, setWhy1, why2, setWhy2, why3, setWhy3, why4, setWhy4,
    rootCause5Why, setRootCause5Why, systematicPermanentAction, setSystematicPermanentAction,
    sopUpdated, setSopUpdated, pfmeaUpdated, setPfmeaUpdated,
    controlPlanUpdated, setControlPlanUpdated, onePointLessonIssued, setOnePointLessonIssued,
    qaVerifierName, setQaVerifierName, qaVerificationNotes, setQaVerificationNotes,
    cameraTarget, setCameraTarget, error, setError, successBanner,
    isInitiatorAuthorized, isTargetAuthorized, isRcaAuthorized, canSaveDraft,
    isQualityAuthorized, canApproveContainment, canRejectContainment, canReturnForCorrections, canStartSustenance,
    latestReturnFeedback,
    loadInitiatorPreset, loadContainmentPreset, loadRcaPreset, handlePhotoUpload,
    handleInitiatorSubmit: (e: React.FormEvent) => {
      e.preventDefault();
      return submitStage1Initiator(ctx, {
        redFlagDescription, beforeAttachmentId, setBeforeAttachmentId, photoBefore, raisedTimestamp,
        mfName, lineAreaName, stationName, modelName, redFlagType, redFlagSubType, severity, category5M,
        targetDepartment, targetPerson, qaCustodian, repetitiveOccurrence, targetDate,
        raisedBy, raisedByDepartment, raisedByRole
      });
    },
    handleContainmentSubmit: (e: React.FormEvent) => {
      e.preventDefault();
      return submitStage2Containment(ctx, {
        containmentAction, afterAttachmentId, setAfterAttachmentId, photoAfter, containmentTimestamp,
        suspectQtyQuarantined, quarantineTagNo, quarantineLocation, sortingQtyInspected,
        sortingQtyOk, sortingQtyRejected, targetActionBy
      });
    },
    handleRootCauseSubmit: (e: React.FormEvent) => {
      e.preventDefault();
      return submitStage3RootCause(ctx, {
        why1, why2, why3, why4, rootCause5Why, systematicPermanentAction, targetDate,
        sopUpdated, pfmeaUpdated, controlPlanUpdated, onePointLessonIssued
      });
    },
    handleSaveStageDraft: (stage: 'containment' | 'rootcause') => saveStageDraftAction(ctx, stage, {
      targetActionBy, suspectQtyQuarantined, quarantineTagNo, quarantineLocation,
      sortingQtyInspected, sortingQtyOk, sortingQtyRejected, containmentAction,
      why1, why2, why3, why4, rootCause5Why, systematicPermanentAction,
      sopUpdated, pfmeaUpdated, controlPlanUpdated, onePointLessonIssued
    }),
    handleQualitySubmit: (decision: 'approve_containment' | 'start_sustenance' | 'reject_containment' | 'return_rootcause') =>
      submitStage4Quality(ctx, decision, qaVerificationNotes)
  };
}
