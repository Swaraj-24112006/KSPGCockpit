import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import {
  Minifactory,
  Station,
  MachineCheckpoint,
  PokayokeCheckpoint,
  MasterChecklistTemplate,
} from '../types';

const BACKEND_URL = import.meta.env.VITE_CHECKLIST_API_URL || '/api/v1/checklist';

export function useMasterPortalState(
  minifactories: Minifactory[],
  onPlantUpdate: (updated: Minifactory[]) => void,
  selectedMinifactoryId: string
) {
  const [selectedMfId, setSelectedMfId] = useState<string>(selectedMinifactoryId || minifactories[0]?.id || 'MF2');
  const currentMf = minifactories.find((m) => m.id === selectedMfId) || minifactories[0];
  const lines = currentMf?.lines || [];

  const [selectedLineId, setSelectedLineId] = useState<string>(lines[0]?.id || '');
  const currentLine = lines.find((l) => l.id === selectedLineId) || lines[0];
  const stations = currentLine?.stations || [];

  const [selectedStationId, setSelectedStationId] = useState<string>(stations[0]?.id || '');
  const activeStation = stations.find((s) => s.id === selectedStationId) || stations[0];

  const [activeTab, setActiveTab] = useState<'machine' | 'pokayoke' | 'machine_settings'>('machine');
  const [machineCheckpoints, setMachineCheckpoints] = useState<MachineCheckpoint[]>([]);
  const [pokayokeCheckpoints, setPokayokeCheckpoints] = useState<PokayokeCheckpoint[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string>('');

  const [showAddMachineModal, setShowAddMachineModal] = useState(false);
  const [newMachineForm, setNewMachineForm] = useState({
    number: '',
    name: '',
    minifactoryId: selectedMfId,
    lineId: selectedLineId || (lines[0]?.id || ''),
    lineName: currentLine?.name || '',
    operatorName: '',
    operatorId: '',
  });

  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [uploadingCheckpointId, setUploadingCheckpointId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTarget, setUploadTarget] = useState<{
    checkpointId: string;
    isPokayoke: boolean;
  } | null>(null);

  useEffect(() => {
    if (selectedMinifactoryId) setSelectedMfId(selectedMinifactoryId);
  }, [selectedMinifactoryId]);

  useEffect(() => {
    if (lines.length > 0 && !lines.some((l) => l.id === selectedLineId)) {
      setSelectedLineId(lines[0].id);
    }
  }, [selectedMfId, lines]);

  useEffect(() => {
    if (stations.length > 0 && !stations.some((s) => s.id === selectedStationId)) {
      setSelectedStationId(stations[0].id);
    }
  }, [selectedLineId, stations]);

  useEffect(() => {
    if (!activeStation) {
      setMachineCheckpoints([]);
      setPokayokeCheckpoints([]);
      return;
    }

    let isMounted = true;
    async function loadChecklist() {
      try {
        const res = await fetch(`${BACKEND_URL}/master/checklists/${activeStation.id}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.template) {
            setMachineCheckpoints(data.template.machineCheckpoints || []);
            setPokayokeCheckpoints(data.template.pokayokeCheckpoints || []);
            return;
          }
        }
      } catch (err) {
        console.warn('Could not fetch remote checklist template, falling back to station state:', err);
      }

      if (isMounted) {
        setMachineCheckpoints(JSON.parse(JSON.stringify(activeStation.machineCheckpoints || [])));
        setPokayokeCheckpoints(JSON.parse(JSON.stringify(activeStation.pokayokeCheckpoints || [])));
      }
    }

    loadChecklist();
    return () => {
      isMounted = false;
    };
  }, [selectedStationId, activeStation?.id]);

  const handleSaveChecklist = async () => {
    if (!activeStation) return;
    setIsSaving(true);
    setSaveStatus('idle');

    const templatePayload: MasterChecklistTemplate = {
      id: activeStation.id,
      stationId: activeStation.id,
      stationNumber: activeStation.number,
      stationName: activeStation.name,
      minifactoryId: currentMf.id,
      lineId: currentLine.id,
      machineCheckpoints,
      pokayokeCheckpoints,
      updatedAt: new Date().toISOString(),
      updatedBy: 'Master Coordinator',
    };

    try {
      const res = await fetch(`${BACKEND_URL}/master/checklists`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templatePayload),
      });

      if (!res.ok) throw new Error(`Server returned status ${res.status}`);

      const updatedMinifactories = minifactories.map((mf) => {
        if (mf.id !== currentMf.id) return mf;
        return {
          ...mf,
          lines: mf.lines.map((l) => {
            if (l.id !== currentLine.id) return l;
            return {
              ...l,
              stations: l.stations.map((st) =>
                st.id === activeStation.id
                  ? {
                      ...st,
                      machineCheckpoints: JSON.parse(JSON.stringify(machineCheckpoints)),
                      pokayokeCheckpoints: JSON.parse(JSON.stringify(pokayokeCheckpoints)),
                    }
                  : st
              ),
            };
          }),
        };
      });

      onPlantUpdate(updatedMinifactories);
      setSaveStatus('success');
      setSaveMessage(`Checklist for Station ${activeStation.number} successfully published to shopfloor.`);
      setTimeout(() => setSaveStatus('idle'), 4000);
    } catch (err: any) {
      console.error('Failed to save checklist:', err);
      setSaveStatus('error');
      setSaveMessage(err.message || 'Failed to connect to backend server.');
    } finally {
      setIsSaving(false);
    }
  };

  const triggerReferencePhotoUpload = (checkpointId: string, isPokayoke: boolean) => {
    setUploadTarget({ checkpointId, isPokayoke });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTarget) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setUploadingCheckpointId(uploadTarget.checkpointId);

      try {
        const res = await fetch(`${BACKEND_URL}/master/upload-reference`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            photoDataUrl: dataUrl,
            stationId: activeStation?.id || 'general',
            checkpointId: uploadTarget.checkpointId,
            label: 'Reference Standard SOP',
          }),
        });

        if (!res.ok) throw new Error('Upload to MinIO failed');

        const data = await res.json();
        const minioUrl = data.url;

        if (uploadTarget.isPokayoke) {
          setPokayokeCheckpoints((prev) =>
            prev.map((p) => (p.id === uploadTarget.checkpointId ? { ...p, referencePhotoUrl: minioUrl } : p))
          );
        } else {
          setMachineCheckpoints((prev) =>
            prev.map((m) => (m.id === uploadTarget.checkpointId ? { ...m, referencePhotoUrl: minioUrl } : m))
          );
        }
      } catch (err: any) {
        console.error('Photo upload failed:', err);
        alert(`Failed to upload reference photo to MinIO: ${err.message}`);
      } finally {
        setUploadingCheckpointId(null);
        setUploadTarget(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveReferencePhoto = (checkpointId: string, isPokayoke: boolean) => {
    if (isPokayoke) {
      setPokayokeCheckpoints((prev) =>
        prev.map((p) => (p.id === checkpointId ? { ...p, referencePhotoUrl: undefined } : p))
      );
    } else {
      setMachineCheckpoints((prev) =>
        prev.map((m) => (m.id === checkpointId ? { ...m, referencePhotoUrl: undefined } : m))
      );
    }
  };

  const handleAddMachineCheckpoint = () => {
    const newCheckpoint: MachineCheckpoint = {
      id: `m-${Date.now().toString(36)}`,
      sn: machineCheckpoints.length + 1,
      checkPoint: 'New inspection checkpoint',
      model: 'All Models',
      standard: 'Acceptance Criteria / Standard',
      freq: 'Per shift/ Setup',
      photoRequired: true,
      status: 'PENDING',
      photos: [],
    };
    setMachineCheckpoints((prev) => [...prev, newCheckpoint]);
  };

  const handleDeleteMachineCheckpoint = (id: string) => {
    setMachineCheckpoints((prev) => prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, sn: idx + 1 })));
  };

  const handleUpdateMachineCheckpoint = (id: string, field: keyof MachineCheckpoint, value: any) => {
    setMachineCheckpoints((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  };

  const handleAddPokayokeCheckpoint = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const newCheckpoint: PokayokeCheckpoint = {
      id: `p-${Date.now().toString(36)}`,
      sn: letters[pokayokeCheckpoints.length % letters.length] || 'Z',
      pokayoke: 'New Pokayoke sensor check',
      model: 'All Models',
      verifyMethod: 'Verification method / simulate error',
      freq: 'Per shift/ Setup',
      photoRequirementLabel: 'Yes',
      requiredPhotoCount: 1,
      status: 'PENDING',
      photos: [],
    };
    setPokayokeCheckpoints((prev) => [...prev, newCheckpoint]);
  };

  const handleDeletePokayokeCheckpoint = (id: string) => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    setPokayokeCheckpoints((prev) =>
      prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, sn: letters[idx % letters.length] || `${idx + 1}` }))
    );
  };

  const handleUpdatePokayokeCheckpoint = (id: string, field: keyof PokayokeCheckpoint, value: any) => {
    setPokayokeCheckpoints((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  };

  const handleCreateNewMachine = async () => {
    if (!newMachineForm.number.trim() || !newMachineForm.name.trim()) {
      alert('Please provide both Machine Number and Machine Name.');
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/master/machines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMachineForm),
      });
      if (!res.ok) throw new Error('Failed to create machine on backend');
      const data = await res.json();
      const createdStation: Station = data.station;

      const updatedMinifactories = minifactories.map((mf) => {
        if (mf.id !== newMachineForm.minifactoryId) return mf;
        const lineExists = mf.lines.some((l) => l.id === newMachineForm.lineId);
        const updatedLines = !lineExists
          ? [
              ...mf.lines,
              {
                id: newMachineForm.lineId,
                minifactoryId: mf.id,
                name: newMachineForm.lineName || `Line ${newMachineForm.lineId}`,
                stations: [createdStation],
              },
            ]
          : mf.lines.map((l) =>
              l.id === newMachineForm.lineId ? { ...l, stations: [...l.stations, createdStation] } : l
            );
        return { ...mf, lines: updatedLines };
      });

      onPlantUpdate(updatedMinifactories);
      setSelectedLineId(newMachineForm.lineId);
      setSelectedStationId(createdStation.id);
      setShowAddMachineModal(false);
      setNewMachineForm({
        number: '',
        name: '',
        minifactoryId: selectedMfId,
        lineId: selectedLineId || '',
        lineName: currentLine?.name || '',
        operatorName: '',
        operatorId: '',
      });
    } catch (err: any) {
      alert(`Error creating machine: ${err.message}`);
    }
  };

  const handleDeleteMachine = async (stationId: string) => {
    if (!window.confirm('Are you sure you want to delete this machine and its checklist?')) return;
    try {
      const res = await fetch(`${BACKEND_URL}/master/machines/${stationId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete machine on backend');

      const updatedMinifactories = minifactories.map((mf) => ({
        ...mf,
        lines: mf.lines.map((l) => ({ ...l, stations: l.stations.filter((s) => s.id !== stationId) })),
      }));
      onPlantUpdate(updatedMinifactories);

      const remainingStations = stations.filter((s) => s.id !== stationId);
      if (remainingStations.length > 0) setSelectedStationId(remainingStations[0].id);
    } catch (err: any) {
      alert(`Error deleting machine: ${err.message}`);
    }
  };

  return {
    selectedMfId, setSelectedMfId, currentMf, lines,
    selectedLineId, setSelectedLineId, currentLine, stations,
    selectedStationId, setSelectedStationId, activeStation,
    activeTab, setActiveTab, machineCheckpoints, pokayokeCheckpoints,
    isSaving, saveStatus, saveMessage,
    showAddMachineModal, setShowAddMachineModal, newMachineForm, setNewMachineForm,
    previewPhotoUrl, setPreviewPhotoUrl, uploadingCheckpointId, fileInputRef,
    handleSaveChecklist, triggerReferencePhotoUpload, handleFileSelected, handleRemoveReferencePhoto,
    handleAddMachineCheckpoint, handleDeleteMachineCheckpoint, handleUpdateMachineCheckpoint,
    handleAddPokayokeCheckpoint, handleDeletePokayokeCheckpoint, handleUpdatePokayokeCheckpoint,
    handleCreateNewMachine, handleDeleteMachine,
  };
}
