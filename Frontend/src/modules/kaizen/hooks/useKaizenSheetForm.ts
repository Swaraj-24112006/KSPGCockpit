import React, { useEffect, useState } from 'react';
import { Kaizen } from '../../../types';
import { dataUrlToFile } from '../components/form/kaizenFormUtils';

interface UseKaizenSheetFormParams {
  initialData?: Kaizen | null;
  onAddKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSaveDraft?: (draft: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSubmitKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
}

export function useKaizenSheetForm({
  initialData,
  onAddKaizen,
  onSaveDraft,
  onSubmitKaizen,
}: UseKaizenSheetFormParams) {
  const [draftId, setDraftId] = useState<string | undefined>(initialData?.id);
  const [draftSrNo, setDraftSrNo] = useState<string | undefined>(initialData?.srNo);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(
    (initialData as any)?.updatedAt || (initialData as any)?.updated_at || null
  );

  const [title, setTitle] = useState(initialData?.title || '');
  const [problemBefore, setProblemBefore] = useState(initialData?.problemBefore || '');
  const [counterMeasureAfter, setCounterMeasureAfter] = useState(initialData?.counterMeasureAfter || '');
  const [result, setResult] = useState(initialData?.result || '');

  const [area, setArea] = useState(initialData?.area || '');
  const [minifactory, setMinifactory] = useState(initialData?.minifactory || '');
  const [location, setLocation] = useState(initialData?.location || '');
  const [machine, setMachine] = useState(initialData?.machine || '');

  const [suggestionDate, setSuggestionDate] = useState(
    initialData?.suggestionDate || new Date().toISOString().split('T')[0]
  );
  const [closingTargetDate, setClosingTargetDate] = useState(initialData?.closingTargetDate || '');
  const [implementedDate, setImplementedDate] = useState(initialData?.implementedDate || '');

  const [ideaBy, setIdeaBy] = useState(initialData?.ideaBy || '');
  const [implementedBy, setImplementedBy] = useState(initialData?.implementedBy || '');
  const [preparedBy, setPreparedBy] = useState(initialData?.preparedBy || '');

  const [benefits, setBenefits] = useState({
    p: Boolean(initialData?.benefits?.p),
    q: Boolean(initialData?.benefits?.q),
    c: Boolean(initialData?.benefits?.c),
    d: Boolean(initialData?.benefits?.d),
    s: Boolean(initialData?.benefits?.s),
    m: Boolean(initialData?.benefits?.m),
  });

  const [costSave, setCostSave] = useState<number>(initialData?.costSave || 0);

  const [photoBefore, setPhotoBefore] = useState<string | null>(
    initialData?.photoBeforeUrl || (initialData as any)?.photo_before_url || initialData?.photoBefore || null
  );
  const [photoAfter, setPhotoAfter] = useState<string | null>(
    initialData?.photoAfterUrl || (initialData as any)?.photo_after_url || initialData?.photoAfter || null
  );
  const [photoBeforeFile, setPhotoBeforeFile] = useState<File | null>(null);
  const [photoAfterFile, setPhotoAfterFile] = useState<File | null>(null);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);
  const [hoveredPhotoTarget, setHoveredPhotoTarget] = useState<'before' | 'after' | null>(null);
  const [focusedPhotoTarget, setFocusedPhotoTarget] = useState<'before' | 'after' | null>(null);
  const [pasteFeedback, setPasteFeedback] = useState<{ target: 'before' | 'after'; message: string; type: 'success' | 'info' } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [benefitsReasons] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setDraftId(initialData.id);
      setDraftSrNo(initialData.srNo);
      setTitle(initialData.title || '');
      setProblemBefore(initialData.problemBefore || '');
      setCounterMeasureAfter(initialData.counterMeasureAfter || '');
      setResult(initialData.result || '');
      setArea(initialData.area || '');
      setMinifactory(initialData.minifactory || '');
      setLocation(initialData.location || '');
      setMachine(initialData.machine || '');
      setSuggestionDate(initialData.suggestionDate || new Date().toISOString().split('T')[0]);
      setClosingTargetDate(initialData.closingTargetDate || '');
      setImplementedDate(initialData.implementedDate || '');
      setIdeaBy(initialData.ideaBy || '');
      setImplementedBy(initialData.implementedBy || '');
      setPreparedBy(initialData.preparedBy || '');
      if (initialData.benefits) {
        setBenefits({
          p: Boolean(initialData.benefits.p),
          q: Boolean(initialData.benefits.q),
          c: Boolean(initialData.benefits.c),
          d: Boolean(initialData.benefits.d),
          s: Boolean(initialData.benefits.s),
          m: Boolean(initialData.benefits.m),
        });
      }
      setCostSave(initialData.costSave || 0);

      const beforeImg = initialData.photoBeforeUrl || (initialData as any)?.photo_before_url || initialData.photoBefore;
      setPhotoBefore(beforeImg || null);
      const afterImg = initialData.photoAfterUrl || (initialData as any)?.photo_after_url || initialData.photoAfter;
      setPhotoAfter(afterImg || null);
      setPhotoBeforeFile(null);
      setPhotoAfterFile(null);
      setLastSavedTime((initialData as any)?.updatedAt || (initialData as any)?.updated_at || null);
    } else {
      setDraftId(undefined);
      setDraftSrNo(undefined);
      setTitle('');
      setProblemBefore('');
      setCounterMeasureAfter('');
      setResult('');
      setArea('');
      setMinifactory('');
      setLocation('');
      setMachine('');
      setSuggestionDate(new Date().toISOString().split('T')[0]);
      setClosingTargetDate('');
      setImplementedDate('');
      setIdeaBy('');
      setImplementedBy('');
      setPreparedBy('');
      setBenefits({ p: false, q: false, c: false, d: false, s: false, m: false });
      setCostSave(0);
      setPhotoBefore(null);
      setPhotoAfter(null);
      setPhotoBeforeFile(null);
      setPhotoAfterFile(null);
      setLastSavedTime(null);
    }
  }, [initialData]);

  const processPhotoFile = (file: File, target: 'before' | 'after', sourceLabel = 'Pasted') => {
    if (!file.type.startsWith('image/')) return false;

    let processedFile = file;
    if (!file.name || file.name === 'image.png' || file.name === 'blob') {
      const ext = file.type.split('/')[1] || 'png';
      processedFile = new File([file], `${target}_kaizen_${Date.now()}.${ext}`, { type: file.type });
    }

    if (target === 'before') setPhotoBeforeFile(processedFile);
    else setPhotoAfterFile(processedFile);

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        if (target === 'before') setPhotoBefore(reader.result);
        else setPhotoAfter(reader.result);
      }
    };
    reader.readAsDataURL(processedFile);

    setPasteFeedback({
      target,
      message: `${sourceLabel} image attached to ${target.toUpperCase()}!`,
      type: 'success',
    });
    setTimeout(() => setPasteFeedback(null), 3000);
    return true;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (file) processPhotoFile(file, target, 'Uploaded');
  };

  const handlePasteImage = (e: React.ClipboardEvent, target: 'before' | 'after') => {
    const items = e.clipboardData?.items;
    if (!items) return false;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          e.stopPropagation();
          processPhotoFile(file, target, 'Pasted');
          return true;
        }
      }
    }
    return false;
  };

  const handlePasteClipboardClick = async (target: 'before' | 'after') => {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          const imageType = item.types.find(t => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const ext = imageType.split('/')[1] || 'png';
            const file = new File([blob], `${target}_clipboard_${Date.now()}.${ext}`, { type: imageType });
            processPhotoFile(file, target, 'Clipboard');
            return;
          }
        }
        setPasteFeedback({ target, message: 'No image found on clipboard. Copy an image first, then paste.', type: 'info' });
        setTimeout(() => setPasteFeedback(null), 3000);
      } else {
        setPasteFeedback({ target, message: 'Press Ctrl+V to paste your copied image.', type: 'info' });
        setTimeout(() => setPasteFeedback(null), 3000);
      }
    } catch {
      setPasteFeedback({ target, message: 'Click this box and press Ctrl+V to paste your image.', type: 'info' });
      setTimeout(() => setPasteFeedback(null), 3000);
    }
  };

  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      const tagName = activeEl?.tagName.toLowerCase();
      const isTextInput = (tagName === 'input' && (activeEl as HTMLInputElement).type !== 'file') ||
        tagName === 'textarea' ||
        (activeEl as HTMLElement)?.isContentEditable;

      if (isTextInput && activeEl?.id !== 'photo-box-before' && activeEl?.id !== 'photo-box-after') {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      let imageFile: File | null = null;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          imageFile = items[i].getAsFile();
          break;
        }
      }
      if (!imageFile) return;

      let target: 'before' | 'after' = 'before';
      if (focusedPhotoTarget) target = focusedPhotoTarget;
      else if (hoveredPhotoTarget) target = hoveredPhotoTarget;
      else if (!photoBefore) target = 'before';
      else if (!photoAfter) target = 'after';

      e.preventDefault();
      processPhotoFile(imageFile, target, 'Pasted');
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [focusedPhotoTarget, hoveredPhotoTarget, photoBefore, photoAfter]);

  const toggleBenefit = (key: keyof typeof benefits) => {
    setBenefits(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveDraftClick = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const draftTitle = title.trim() || 'Untitled Kaizen Draft';
    const effectiveBeforeFile = photoBeforeFile || (photoBefore?.startsWith('data:') ? dataUrlToFile(photoBefore, `draft_before_${Date.now()}`) : undefined) || undefined;
    const effectiveAfterFile = photoAfterFile || (photoAfter?.startsWith('data:') ? dataUrlToFile(photoAfter, `draft_after_${Date.now()}`) : undefined) || undefined;

    const draftPayload: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File } = {
      id: draftId,
      srNo: draftSrNo,
      title: draftTitle,
      problemBefore: problemBefore.trim(),
      counterMeasureAfter: counterMeasureAfter.trim(),
      result: result.trim(),
      area,
      minifactory,
      location,
      machine,
      suggestionDate,
      closingTargetDate: closingTargetDate || undefined,
      implementedDate: implementedDate || undefined,
      costSave,
      benefits,
      ideaBy: ideaBy.trim(),
      implementedBy: implementedBy.trim(),
      preparedBy: preparedBy.trim(),
      status: 'Draft',
      classification: 'Pending',
      remark: '',
      photoBeforeFile: effectiveBeforeFile,
      photoAfterFile: effectiveAfterFile,
    };

    setLastSavedTime(new Date().toISOString());

    if (onSaveDraft) onSaveDraft(draftPayload);
    else if (onAddKaizen) onAddKaizen(draftPayload);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const missingFields: string[] = [];
    if (!title || title.trim().length < 5) missingFields.push('Title (minimum 5 characters)');
    if (!problemBefore || problemBefore.trim().length < 10) missingFields.push('Problem / Before status description (minimum 10 characters)');
    if (!counterMeasureAfter || counterMeasureAfter.trim().length < 10) missingFields.push('Counter Measure / After improvement description (minimum 10 characters)');
    if (!area || !area.trim()) missingFields.push('Shopfloor Area');
    if (!minifactory || !minifactory.trim()) missingFields.push('Mini-Factory');
    if (!location || !location.trim()) missingFields.push('Specific Location in plant');
    if (!suggestionDate) missingFields.push('Suggestion Date');
    if (!ideaBy || !ideaBy.trim()) missingFields.push('Idea By (Originator name)');
    if (!Object.values(benefits).some(Boolean)) missingFields.push('At least one PQCDSM benefit category');
    if (!photoBefore) missingFields.push('BEFORE improvement photo');
    if (!photoAfter) missingFields.push('AFTER improvement photo');

    if (missingFields.length > 0) {
      setError(`All compulsory fields must be completed before final submission:\n• ${missingFields.join('\n• ')}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const effectiveBeforeFile = photoBeforeFile || (photoBefore?.startsWith('data:') ? dataUrlToFile(photoBefore, `submit_before_${Date.now()}`) : undefined) || undefined;
    const effectiveAfterFile = photoAfterFile || (photoAfter?.startsWith('data:') ? dataUrlToFile(photoAfter, `submit_after_${Date.now()}`) : undefined) || undefined;

    const submissionPayload: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File } = {
      id: draftId,
      srNo: draftSrNo,
      title: title.trim(),
      problemBefore: problemBefore.trim(),
      counterMeasureAfter: counterMeasureAfter.trim(),
      result: result.trim(),
      area,
      minifactory,
      location,
      machine,
      suggestionDate,
      closingTargetDate: closingTargetDate || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
      implementedDate: implementedDate || new Date().toISOString().split('T')[0],
      costSave,
      benefits,
      ideaBy: ideaBy.trim(),
      implementedBy: implementedBy.trim(),
      preparedBy: preparedBy.trim(),
      status: 'Pending',
      classification: 'Pending',
      remark: '',
      photoBeforeFile: effectiveBeforeFile,
      photoAfterFile: effectiveAfterFile,
    };

    if (onSubmitKaizen) onSubmitKaizen(submissionPayload);
    else if (onAddKaizen) onAddKaizen(submissionPayload);
  };

  const handleCameraCapture = (img: string) => {
    if (cameraTarget === 'before') setPhotoBefore(img);
    else if (cameraTarget === 'after') setPhotoAfter(img);

    if (cameraTarget) {
      const file = dataUrlToFile(img, `camera_${cameraTarget}_${Date.now()}`);
      if (file) {
        if (cameraTarget === 'before') setPhotoBeforeFile(file);
        else setPhotoAfterFile(file);
      }
    }
  };

  return {
    draftId, draftSrNo, lastSavedTime,
    title, setTitle,
    problemBefore, setProblemBefore,
    counterMeasureAfter, setCounterMeasureAfter,
    result, setResult,
    area, setArea,
    minifactory, setMinifactory,
    location, setLocation,
    machine, setMachine,
    suggestionDate, setSuggestionDate,
    closingTargetDate, setClosingTargetDate,
    implementedDate, setImplementedDate,
    ideaBy, setIdeaBy,
    implementedBy, setImplementedBy,
    preparedBy, setPreparedBy,
    benefits, toggleBenefit, benefitsReasons,
    costSave, setCostSave,
    photoBefore, photoAfter,
    cameraTarget, setCameraTarget,
    hoveredPhotoTarget, setHoveredPhotoTarget,
    focusedPhotoTarget, setFocusedPhotoTarget,
    pasteFeedback,
    error,
    handlePhotoUpload,
    handlePasteImage,
    handlePasteClipboardClick,
    handleSaveDraftClick,
    handleSubmit,
    handleCameraCapture,
  };
}
