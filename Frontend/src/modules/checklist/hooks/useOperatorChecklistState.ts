import { useState, useEffect, useRef } from 'react';
import {
  Minifactory,
  Station,
  MachineCheckpoint,
  PokayokeCheckpoint,
  PhotoEvidence,
  DeviationLog,
  LocationCoords,
} from '../types';
import { requestCurrentLocation, formatTimestamp } from '../utils/geolocation';
import {
  StepItem,
  buildUnifiedSteps,
  detectShift,
  getTodayDateString,
  shuffleArray,
} from '../components/operator/operatorTypes';

interface UseOperatorChecklistArgs {
  minifactories: Minifactory[];
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
  onSubmitSuccess: (updatedStation: Station, submissionHash: string) => void;
  initialLineId?: string;
  initialStationId?: string;
}

export function useOperatorChecklistState({
  minifactories,
  selectedMinifactoryId,
  onMinifactoryChange,
  onSubmitSuccess,
  initialLineId,
  initialStationId,
}: UseOperatorChecklistArgs) {
  const currentMf =
    minifactories.find((m) => m.id === selectedMinifactoryId) || minifactories[1] || minifactories[0];
  const lines = currentMf?.lines || [];

  const [selectedLineId, setSelectedLineId] = useState<string>(
    initialLineId || lines[0]?.id || 'MF2-LINE2'
  );
  const currentLine = lines.find((l) => l.id === selectedLineId) || lines[0] || { id: '', name: '', stations: [] };
  const stations = currentLine?.stations || [];

  const [selectedStationId, setSelectedStationId] = useState<string>(
    initialStationId || stations.find((s) => s.number === '130')?.id || stations[0]?.id || 'st-130'
  );
  const activeStation = stations.find((s) => s.id === selectedStationId) || stations[0] || {
    id: 'st-130',
    number: '130',
    name: 'Main Station',
    machineCheckpoints: [],
    pokayokeCheckpoints: [],
  };

  const [operatorName, setOperatorName] = useState<string>(activeStation?.operatorName || 'Prakash Rao');
  const [operatorId, setOperatorId] = useState<string>(activeStation?.operatorId || 'OP-9041');
  const [shiftDate, setShiftDate] = useState<string>(getTodayDateString());
  const [shift, setShift] = useState<string>(detectShift());

  const [machineCheckpoints, setMachineCheckpoints] = useState<MachineCheckpoint[]>(() =>
    (activeStation?.machineCheckpoints || []).map((m) => ({
      ...m,
      status: 'PENDING' as const,
      photos: [],
      checkedAt: undefined,
    }))
  );

  const [pokayokeCheckpoints, setPokayokeCheckpoints] = useState<PokayokeCheckpoint[]>(() =>
    (activeStation?.pokayokeCheckpoints || []).map((p) => ({
      ...p,
      status: 'PENDING' as const,
      photos: [],
      checkedAt: undefined,
    }))
  );

  const [deviations, setDeviations] = useState<DeviationLog[]>([]);
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);

  const [modalMfId, setModalMfId] = useState<string>(selectedMinifactoryId);
  const [modalLineId, setModalLineId] = useState<string>(selectedLineId);
  const [modalStationId, setModalStationId] = useState<string>(selectedStationId);
  const [modalOperatorId, setModalOperatorId] = useState<string>(operatorId);
  const [modalOperatorName, setModalOperatorName] = useState<string>(operatorName);
  const [modalShiftDate, setModalShiftDate] = useState<string>(shiftDate);
  const [modalShift, setModalShift] = useState<string>(shift);
  const [modalError, setModalError] = useState<string | null>(null);

  const [shuffledStepKeys, setShuffledStepKeys] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'mobile_step' | 'guided_list' | 'table'>('mobile_step');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const [location, setLocation] = useState<LocationCoords>({
    latitude: 18.52043,
    longitude: 73.85674,
    accuracy: 5,
    address: 'Shopfloor Inspection Zone',
    isWithinGeofence: true,
  });

  const [activeCameraTarget, setActiveCameraTarget] = useState<{
    checkpointId: string;
    isPokayoke: boolean;
    photoTypeLabel?: string;
    title: string;
  } | null>(null);

  const [activeDeviationTarget, setActiveDeviationTarget] = useState<{
    checkpointName: string;
  } | null>(null);

  const [viewingReferenceUrl, setViewingReferenceUrl] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const loadedStationIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (lines.length > 0 && !lines.some((l) => l.id === selectedLineId)) {
      const nextLine = lines[0];
      setSelectedLineId(nextLine.id);
      if (nextLine.stations?.length > 0) setSelectedStationId(nextLine.stations[0].id);
    }
  }, [selectedMinifactoryId, lines, selectedLineId]);

  useEffect(() => {
    if (stations.length > 0 && !stations.some((s) => s.id === selectedStationId)) {
      setSelectedStationId(stations[0].id);
    }
  }, [selectedLineId, stations, selectedStationId]);

  useEffect(() => {
    if (initialLineId && lines.some((l) => l.id === initialLineId)) setSelectedLineId(initialLineId);
  }, [initialLineId, lines]);

  useEffect(() => {
    if (initialStationId && stations.some((s) => s.id === initialStationId)) setSelectedStationId(initialStationId);
  }, [initialStationId, stations]);

  useEffect(() => {
    let isMounted = true;
    if (loadedStationIdRef.current === selectedStationId) return;

    if (activeStation) {
      const applyCheckpoints = (mList: MachineCheckpoint[], pList: PokayokeCheckpoint[]) => {
        if (!isMounted) return;
        const cleanMachine = (mList || []).map((m) => ({
          ...m,
          status: 'PENDING' as const,
          photos: [],
          checkedAt: undefined,
        }));
        const cleanPokayoke = (pList || []).map((p) => ({
          ...p,
          status: 'PENDING' as const,
          photos: [],
          checkedAt: undefined,
        }));

        setMachineCheckpoints(cleanMachine);
        setPokayokeCheckpoints(cleanPokayoke);
        setDeviations([]);
        if (activeStation.operatorName) setOperatorName(activeStation.operatorName);
        if (activeStation.operatorId) setOperatorId(activeStation.operatorId);
        setActiveStepIndex(0);

        const mKeys = cleanMachine.map((m) => `machine:${m.id}`);
        const pKeys = cleanPokayoke.map((p) => `pokayoke:${p.id}`);
        setShuffledStepKeys(shuffleArray([...mKeys, ...pKeys]));
        loadedStationIdRef.current = selectedStationId;
      };

      fetch(`${import.meta.env.VITE_CHECKLIST_API_URL || '/api/v1/checklist'}/master/checklists/${selectedStationId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.template?.machineCheckpoints && data.template.machineCheckpoints.length > 0) {
            applyCheckpoints(data.template.machineCheckpoints, data.template.pokayokeCheckpoints || []);
          } else if (activeStation.machineCheckpoints && activeStation.machineCheckpoints.length > 0) {
            applyCheckpoints(activeStation.machineCheckpoints, activeStation.pokayokeCheckpoints || []);
          } else {
            loadedStationIdRef.current = selectedStationId;
          }
        })
        .catch(() => {
          applyCheckpoints(activeStation.machineCheckpoints || [], activeStation.pokayokeCheckpoints || []);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [selectedStationId]);

  useEffect(() => {
    requestCurrentLocation().then(setLocation);
  }, []);

  const allSteps = buildUnifiedSteps(machineCheckpoints, pokayokeCheckpoints, shuffledStepKeys);

  const handleClearAllInputs = () => {
    setMachineCheckpoints((prev) => prev.map((item) => ({ ...item, status: 'PENDING', photos: [], checkedAt: undefined })));
    setPokayokeCheckpoints((prev) => prev.map((item) => ({ ...item, status: 'PENDING', photos: [], checkedAt: undefined })));
    setDeviations([]);
    setActiveStepIndex(0);
    setSubmitError(null);
  };

  const handleLineChange = (newLineId: string) => {
    setSelectedLineId(newLineId);
    const targetLine = lines.find((l) => l.id === newLineId);
    if (targetLine && targetLine.stations?.length > 0) setSelectedStationId(targetLine.stations[0].id);
    handleClearAllInputs();
  };

  const handleStationChange = (newStationId: string) => {
    setSelectedStationId(newStationId);
    handleClearAllInputs();
  };

  const handleOpenSetupModal = () => {
    setModalMfId(selectedMinifactoryId);
    setModalLineId(selectedLineId);
    setModalStationId(selectedStationId);
    setModalOperatorId(operatorId);
    setModalOperatorName(operatorName);
    setModalShiftDate(shiftDate);
    setModalShift(shift);
    setModalError(null);
    setShowSetupModal(true);
  };

  const handleSaveSetupModal = () => {
    if (!modalOperatorId.trim() || !modalOperatorName.trim()) {
      setModalError('Please provide both Operator ID and Name.');
      return;
    }
    if (!modalShiftDate) {
      setModalError('Please select a Date.');
      return;
    }
    if (!modalShift) {
      setModalError('Please select a Shift.');
      return;
    }
    onMinifactoryChange(modalMfId);
    setSelectedLineId(modalLineId);
    setSelectedStationId(modalStationId);
    setOperatorId(modalOperatorId.trim());
    setOperatorName(modalOperatorName.trim());
    setShiftDate(modalShiftDate);
    setShift(modalShift);
    handleClearAllInputs();
    setShowSetupModal(false);
  };

  const isStepCompleted = (step?: {
    status: 'PENDING' | 'OK' | 'NOT_OK';
    photoRequired?: boolean;
    requiredPhotoCount?: number;
    photos: PhotoEvidence[];
  }) => {
    if (!step || step.status === 'PENDING') return false;
    const reqCount = step.requiredPhotoCount ?? (step.photoRequired ? 1 : 0);
    if (reqCount > 0 && step.photos.length < reqCount) return false;
    return true;
  };

  const advanceToNextRandomStep = (currentIdx: number, stepsList = allSteps) => {
    const pendingIndices: number[] = [];
    stepsList.forEach((step, idx) => {
      if (!isStepCompleted(step)) pendingIndices.push(idx);
    });

    if (pendingIndices.length === 0) {
      setActiveStepIndex(stepsList.length);
    } else {
      const remainingOthers = pendingIndices.filter((idx) => idx !== currentIdx);
      const pool = remainingOthers.length > 0 ? remainingOthers : pendingIndices;
      setActiveStepIndex(pool[Math.floor(Math.random() * pool.length)]);
    }
  };

  const vibrateFeedback = () => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(30);
    } catch {
      // ignore
    }
  };

  const handleMachineStatusChange = (id: string, status: 'OK' | 'NOT_OK', autoAdvance: boolean = true) => {
    const cp = machineCheckpoints.find((c) => c.id === id);
    if (!cp) return;
    if (status === 'NOT_OK') setActiveDeviationTarget({ checkpointName: cp.checkPoint });

    const updated = machineCheckpoints.map((item) =>
      item.id === id ? { ...item, status, checkedAt: formatTimestamp(new Date()) } : item
    );
    setMachineCheckpoints(updated);
    vibrateFeedback();

    const updatedCp = updated.find((c) => c.id === id);
    if (updatedCp && autoAdvance && viewMode === 'mobile_step') {
      if (isStepCompleted({ status: updatedCp.status, photoRequired: updatedCp.photoRequired, photos: updatedCp.photos })) {
        setTimeout(() => advanceToNextRandomStep(activeStepIndex), 180);
      }
    }
  };

  const handlePokayokeStatusChange = (id: string, status: 'OK' | 'NOT_OK', autoAdvance: boolean = true) => {
    const cp = pokayokeCheckpoints.find((c) => c.id === id);
    if (!cp) return;
    if (status === 'NOT_OK') setActiveDeviationTarget({ checkpointName: `Pokayoke ${cp.sn}: ${cp.pokayoke}` });

    const updated = pokayokeCheckpoints.map((item) =>
      item.id === id ? { ...item, status, checkedAt: formatTimestamp(new Date()) } : item
    );
    setPokayokeCheckpoints(updated);
    vibrateFeedback();

    const updatedCp = updated.find((c) => c.id === id);
    if (updatedCp && autoAdvance && viewMode === 'mobile_step') {
      if (isStepCompleted({ status: updatedCp.status, requiredPhotoCount: updatedCp.requiredPhotoCount, photos: updatedCp.photos })) {
        setTimeout(() => advanceToNextRandomStep(activeStepIndex), 180);
      }
    }
  };

  const handleStepStatusChange = (step: StepItem, status: 'OK' | 'NOT_OK', autoAdvance: boolean) => {
    if (step.kind === 'machine') handleMachineStatusChange(step.id, status, autoAdvance);
    else handlePokayokeStatusChange(step.id, status, autoAdvance);
  };

  const handleOpenCamera = (checkpointId: string, isPokayoke: boolean, photoTypeLabel?: string, title?: string) => {
    setActiveCameraTarget({ checkpointId, isPokayoke, photoTypeLabel, title: title || 'Checkpoint Photo' });
  };

  const handlePhotoCaptured = (dataUrl: string, timestamp: string, photoLocation: LocationCoords) => {
    if (!activeCameraTarget) return;
    const newPhoto: PhotoEvidence = {
      id: `photo-${Date.now()}`,
      checkpointId: activeCameraTarget.checkpointId,
      dataUrl,
      timestamp,
      location: photoLocation,
      operatorId,
      stationId: activeStation.number,
    };

    if (activeCameraTarget.isPokayoke) {
      setPokayokeCheckpoints((prev) =>
        prev.map((item) => {
          if (item.id !== activeCameraTarget.checkpointId) return item;
          const updatedItem = {
            ...item,
            photos: [...item.photos, newPhoto],
            status: item.status === 'PENDING' ? ('OK' as const) : item.status,
            checkedAt: formatTimestamp(new Date()),
          };
          if (viewMode === 'mobile_step' && isStepCompleted(updatedItem)) {
            setTimeout(() => advanceToNextRandomStep(activeStepIndex), 200);
          }
          return updatedItem;
        })
      );
    } else {
      setMachineCheckpoints((prev) =>
        prev.map((item) => {
          if (item.id !== activeCameraTarget.checkpointId) return item;
          const updatedItem = {
            ...item,
            photos: [...item.photos, newPhoto],
            status: item.status === 'PENDING' ? ('OK' as const) : item.status,
            checkedAt: formatTimestamp(new Date()),
          };
          if (viewMode === 'mobile_step' && isStepCompleted(updatedItem)) {
            setTimeout(() => advanceToNextRandomStep(activeStepIndex), 200);
          }
          return updatedItem;
        })
      );
    }
  };

  const handleSaveDeviation = (newDev: DeviationLog) => {
    setDeviations((prev) => [newDev, ...prev]);
  };

  const handleSubmitChecklist = () => {
    setSubmitError(null);
    const pendingMachine = machineCheckpoints.filter((c) => c.status === 'PENDING');
    if (pendingMachine.length > 0) {
      setSubmitError(`Please complete all machine checkpoints (${pendingMachine.length} pending).`);
      return;
    }
    const pendingPokayoke = pokayokeCheckpoints.filter((c) => c.status === 'PENDING');
    if (pendingPokayoke.length > 0) {
      setSubmitError(`Please complete all Pokayoke checkpoints (${pendingPokayoke.length} pending).`);
      return;
    }
    const missingPhotosMachine = machineCheckpoints.filter((c) => c.photoRequired && c.photos.length === 0);
    const missingPhotosPokayoke = pokayokeCheckpoints.filter((c) => c.photos.length < c.requiredPhotoCount);
    if (missingPhotosMachine.length > 0 || missingPhotosPokayoke.length > 0) {
      setSubmitError('Please capture required live photos for the remaining items.');
      return;
    }

    const hasAnyDeviations =
      machineCheckpoints.some((c) => c.status === 'NOT_OK') ||
      pokayokeCheckpoints.some((c) => c.status === 'NOT_OK');

    const updatedStation: Station = {
      ...activeStation,
      operatorName,
      operatorId,
      status: hasAnyDeviations ? 'DEVIATION_STOPPED' : 'COMPLETED',
      lastSubmittedAt: formatTimestamp(new Date()),
      shift,
      completionPercentage: 100,
      machineCheckpoints,
      pokayokeCheckpoints,
      deviations,
    };

    onSubmitSuccess(updatedStation, `HASH-${Date.now().toString(36).toUpperCase()}`);
  };

  return {
    currentMf, lines, selectedLineId, currentLine, stations,
    selectedStationId, activeStation, operatorName, operatorId,
    machineCheckpoints, pokayokeCheckpoints, allSteps,
    viewMode, setViewMode, activeStepIndex, setActiveStepIndex,
    location, activeCameraTarget, setActiveCameraTarget,
    activeDeviationTarget, setActiveDeviationTarget,
    viewingReferenceUrl, setViewingReferenceUrl, submitError,
    showSetupModal, setShowSetupModal,
    modalMfId, setModalMfId, modalLineId, setModalLineId, modalStationId, setModalStationId,
    modalOperatorId, setModalOperatorId, modalOperatorName, setModalOperatorName,
    modalShiftDate, setModalShiftDate, modalShift, setModalShift, modalError,
    handleLineChange, handleStationChange, handleClearAllInputs,
    handleOpenSetupModal, handleSaveSetupModal, handleStepStatusChange,
    handleOpenCamera, handlePhotoCaptured, handleSaveDeviation, handleSubmitChecklist,
  };
}
