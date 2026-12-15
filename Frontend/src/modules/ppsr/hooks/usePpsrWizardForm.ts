import React, { useState } from 'react';
import { PpsrReport, PsqTreeData, StandardWorksheetRow } from '../../../types';
import { PpsrSubTab, RoleCategory, canAccessPpsrTab } from '../../../lib/rbac';
import { BLANK_PSQ_TREE_DATA } from '../PsqEliminationTree';
import { buildPpsrPayload, normalizeIshikawaCat } from './ppsrWizardHelpers';

interface UsePpsrWizardFormParams {
  resolvedRole: RoleCategory;
  handleSetTab: (tab: PpsrSubTab) => void;
  onAddReport: (data: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => Promise<boolean> | void;
  onSaveDraft?: (data: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateDraft?: (id: string, data: Partial<PpsrReport>) => Promise<boolean> | void;
}

export function usePpsrWizardForm({
  resolvedRole,
  handleSetTab,
  onAddReport,
  onUpdateReport,
  onSaveDraft,
  onUpdateDraft,
}: UsePpsrWizardFormParams) {
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [formStep, setFormStep] = useState(1);
  const [title, setTitle] = useState('');
  const [plant, setPlant] = useState('Pune Assembly & Paint Complex');
  const [lineStation, setLineStation] = useState('');
  const [productComponent, setProductComponent] = useState('');
  const [amountDefects, setAmountDefects] = useState('');
  const [discoveredBy, setDiscoveredBy] = useState('');
  const [discoveredOn, setDiscoveredOn] = useState(new Date().toISOString().split('T')[0]);
  const [repeatCase, setRepeatCase] = useState<'yes' | 'no'>('no');
  const [problemStatement, setProblemStatement] = useState('');
  const [sketchPhoto, setSketchPhoto] = useState('');

  const [initialEvidenceType, setInitialEvidenceType] = useState<'data' | 'photo' | 'both'>('data');
  const [initialDefectTrendData, setInitialDefectTrendData] = useState<Array<{ date: string; defectsCount: number; stage?: string }>>([
    { date: '13-12-2027', defectsCount: 6.2, stage: 'Initial Baseline' },
    { date: '14-12-2027', defectsCount: 3.5, stage: 'Observation' },
    { date: '15-12-2027', defectsCount: 1.1, stage: 'Investigation' },
    { date: '16-12-2027', defectsCount: 0.3, stage: 'Analysis' },
    { date: '18-12-2027', defectsCount: 0.1, stage: 'Pre-countermeasure' }
  ]);
  const [initialSpecUsl, setInitialSpecUsl] = useState<number>(7.25);
  const [initialSpecLsl, setInitialSpecLsl] = useState<number>(5.50);
  const [initialSpecMeasurements, setInitialSpecMeasurements] = useState<number[]>([6.19, 6.39, 8.24, 6.22, 6.19]);

  const handleAddInitialDefectRow = () => {
    const nextNum = initialDefectTrendData.length + 1;
    setInitialDefectTrendData(prev => [...prev, { date: `Day ${nextNum}`, defectsCount: 0, stage: 'Baseline' }]);
  };

  const handleUpdateInitialDefectRow = (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => {
    setInitialDefectTrendData(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleRemoveInitialDefectRow = (index: number) => {
    if (initialDefectTrendData.length > 1) {
      setInitialDefectTrendData(prev => prev.filter((_, i) => i !== index));
    }
  };

  const [whatIs, setWhatIs] = useState('');
  const [whatIsNot, setWhatIsNot] = useState('');
  const [whereIs, setWhereIs] = useState('');
  const [whereIsNot, setWhereIsNot] = useState('');
  const [howIs, setHowIs] = useState('');
  const [howIsNot, setHowIsNot] = useState('');
  const [whenIs, setWhenIs] = useState('');
  const [whenIsNot, setWhenIsNot] = useState('');

  const [containmentActions, setContainmentActions] = useState<Array<{ action: string; responsible: string; date: string; status: 'planned' | 'in-progress' | 'implemented' | 'proven' }>>([
    { action: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'implemented' }
  ]);
  const handleAddContainmentRow = () => {
    setContainmentActions(prev => [...prev, { action: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'implemented' }]);
  };

  const [causeLocalizationApproach, setCauseLocalizationApproach] = useState<'fishbone' | 'psq' | 'both'>('both');
  const [standardWorksheet, setStandardWorksheet] = useState<StandardWorksheetRow[]>([]);
  const [psqTreeData, setPsqTreeData] = useState<PsqTreeData>(BLANK_PSQ_TREE_DATA);
  const [ishikawaPoints, setIshikawaPoints] = useState<Record<string, string[]>>({
    man: [], machine: [], material: [], methods: [], milieu: [], measurement: []
  });
  const [ishikawaRootCauses, setIshikawaRootCauses] = useState<Array<{ category: string; text: string }>>([]);
  const [highlightCategory, setHighlightCategory] = useState<string>('machine');
  const [highlightProblemInput, setHighlightProblemInput] = useState<string>('');
  const [showFishbonePreview, setShowFishbonePreview] = useState<boolean>(false);
  const [rootCauses, setRootCauses] = useState<Array<{ heading: string; whys: string[] }>>([
    { heading: '', whys: ['', '', '', '', ''] }
  ]);

  const handleAddIshikawaPoint = (category: string) => {
    const normCat = normalizeIshikawaCat(category);
    setIshikawaPoints(prev => ({ ...prev, [normCat]: [...(prev[normCat] || []), ''] }));
  };

  const handleUpdateIshikawaPoint = (category: string, index: number, value: string) => {
    const normCat = normalizeIshikawaCat(category);
    const oldText = ishikawaPoints[normCat]?.[index];
    setIshikawaPoints(prev => ({
      ...prev,
      [normCat]: (prev[normCat] || []).map((p, i) => i === index ? value : p)
    }));
    if (oldText) {
      const oldTrim = oldText.trim().toLowerCase();
      setIshikawaRootCauses(prev =>
        prev.map(rc =>
          normalizeIshikawaCat(rc.category) === normCat && rc.text.trim().toLowerCase() === oldTrim
            ? { ...rc, category: normCat, text: value }
            : rc
        )
      );
      setRootCauses(prevRC =>
        prevRC.map(rc => rc.heading === `[${normCat.toUpperCase()}] ${oldText}` ? { ...rc, heading: `[${normCat.toUpperCase()}] ${value}` } : rc)
      );
    }
  };

  const handleRemoveIshikawaPoint = (category: string, index: number) => {
    const normCat = normalizeIshikawaCat(category);
    const removedText = ishikawaPoints[normCat]?.[index];
    setIshikawaPoints(prev => ({
      ...prev,
      [normCat]: (prev[normCat] || []).filter((_, i) => i !== index)
    }));
    if (removedText) {
      const remTrim = removedText.trim().toLowerCase();
      setIshikawaRootCauses(prev =>
        prev.filter(rc => !(normalizeIshikawaCat(rc.category) === normCat && rc.text.trim().toLowerCase() === remTrim))
      );
      setRootCauses(prevRC => {
        const filtered = prevRC.filter(rc => rc.heading !== `[${normCat.toUpperCase()}] ${removedText}`);
        return filtered.length > 0 ? filtered : [{ heading: '', whys: ['', '', '', '', ''] }];
      });
    }
  };

  const handleToggleRootCause = (category: string, text: string) => {
    const cleanText = text.trim();
    if (!cleanText) {
      alert('Please enter the cause description first before highlighting it as a problem point.');
      return;
    }
    const normCat = normalizeIshikawaCat(category);
    const normText = cleanText.toLowerCase();
    const exists = ishikawaRootCauses.some(
      rc => normalizeIshikawaCat(rc.category) === normCat && rc.text.trim().toLowerCase() === normText
    );
    if (exists) {
      setIshikawaRootCauses(prev =>
        prev.filter(rc => !(normalizeIshikawaCat(rc.category) === normCat && rc.text.trim().toLowerCase() === normText))
      );
      setRootCauses(prevRC => {
        const filtered = prevRC.filter(rc => rc.heading !== `[${normCat.toUpperCase()}] ${cleanText}` && rc.heading !== `[${normCat.toUpperCase()}] ${text}`);
        return filtered.length > 0 ? filtered : [{ heading: '', whys: ['', '', '', '', ''] }];
      });
    } else {
      setIshikawaRootCauses(prev => [...prev, { category: normCat, text: cleanText }]);
      setRootCauses(prevRC => {
        const hasEmpty = prevRC.length === 1 && !prevRC[0].heading && prevRC[0].whys.every(w => !w);
        if (hasEmpty) {
          return [{ heading: `[${normCat.toUpperCase()}] ${cleanText}`, whys: ['', '', '', '', ''] }];
        }
        return [...prevRC, { heading: `[${normCat.toUpperCase()}] ${cleanText}`, whys: ['', '', '', '', ''] }];
      });
    }
  };

  const handleAddAndHighlightProblem = () => {
    const cleanText = highlightProblemInput.trim();
    if (!cleanText) return;
    const normCat = normalizeIshikawaCat(highlightCategory);
    const existingList = ishikawaPoints[normCat] || [];
    const alreadyInPoints = existingList.some(p => p.trim().toLowerCase() === cleanText.toLowerCase());
    if (!alreadyInPoints) {
      setIshikawaPoints(prev => ({
        ...prev,
        [normCat]: [...(prev[normCat] || []), cleanText]
      }));
    }
    const alreadyHighlighted = ishikawaRootCauses.some(
      rc => normalizeIshikawaCat(rc.category) === normCat && rc.text.trim().toLowerCase() === cleanText.toLowerCase()
    );
    if (!alreadyHighlighted) {
      handleToggleRootCause(normCat, cleanText);
    }
    setHighlightProblemInput('');
  };

  const handleAddRootCause = () => {
    setRootCauses(prev => [...prev, { heading: '', whys: ['', '', '', '', ''] }]);
  };

  const handleRemoveRootCause = (index: number) => {
    if (rootCauses.length > 1) {
      const removed = rootCauses[index];
      setRootCauses(prev => prev.filter((_, i) => i !== index));
      if (removed?.heading) {
        setIshikawaRootCauses(prev =>
          prev.filter(rc => `[${rc.category.toUpperCase()}] ${rc.text}` !== removed.heading)
        );
      }
    }
  };

  const handleUpdateRootCauseHeading = (index: number, heading: string) => {
    setRootCauses(prev => prev.map((rc, i) => i === index ? { ...rc, heading } : rc));
  };

  const handleUpdateRootCauseWhy = (rcIndex: number, whyIndex: number, value: string) => {
    setRootCauses(prev => prev.map((rc, i) =>
      i === rcIndex ? { ...rc, whys: rc.whys.map((w, wi) => wi === whyIndex ? value : w) } : rc
    ));
  };

  const [correctiveActions, setCorrectiveActions] = useState<Array<{ measure: string; responsible: string; deadline: string; status: 'planned' | 'in-progress' | 'completed' | 'proven' }>>([
    { measure: '', responsible: '', deadline: new Date().toISOString().split('T')[0], status: 'completed' }
  ]);
  const handleAddCorrectiveRow = () => {
    setCorrectiveActions(prev => [...prev, { measure: '', responsible: '', deadline: new Date().toISOString().split('T')[0], status: 'completed' }]);
  };

  const [effectivenessEvidence, setEffectivenessEvidence] = useState('');
  const [evidenceType, setEvidenceType] = useState<'data' | 'photo' | 'both'>('data');
  const [defectTrendData, setDefectTrendData] = useState<Array<{ date: string; defectsCount: number; stage?: string }>>([
    { date: 'Day 1 (Initial)', defectsCount: 6.2, stage: 'Initial Baseline' },
    { date: 'Day 2 (Manual)', defectsCount: 3.5, stage: 'Manual Jig Adjustment' },
    { date: 'Day 3 (Fluid Revert)', defectsCount: 1.1, stage: 'Fluid Revert' },
    { date: 'Day 4 (PLC Cycle)', defectsCount: 0.3, stage: 'PLC Cycle' },
    { date: 'Day 5 (Current)', defectsCount: 0.1, stage: 'Current Standardized' },
  ]);
  const [effSpecUsl, setEffSpecUsl] = useState<number>(7.25);
  const [effSpecLsl, setEffSpecLsl] = useState<number>(5.50);
  const [effSpecMeasurements, setEffSpecMeasurements] = useState<number[]>([6.19, 6.39, 8.24, 6.22, 6.19]);

  const handleAddDefectRow = () => {
    const nextNum = defectTrendData.length + 1;
    setDefectTrendData(prev => [...prev, { date: `Day ${nextNum}`, defectsCount: 0, stage: 'Verification' }]);
  };

  const handleUpdateDefectRow = (index: number, field: 'date' | 'defectsCount' | 'stage', val: any) => {
    setDefectTrendData(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleRemoveDefectRow = (index: number) => {
    if (defectTrendData.length > 1) {
      setDefectTrendData(prev => prev.filter((_, i) => i !== index));
    }
  };

  const [standardizationActions, setStandardizationActions] = useState<Array<{ measure: string; responsible: string; date: string; status: 'completed' }>>([
    { measure: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'completed' }
  ]);
  const handleAddStandardizationRow = () => {
    setStandardizationActions(prev => [...prev, { measure: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'completed' }]);
  };

  const [readAcrossActions, setReadAcrossActions] = useState<Array<{ proposal: string; responsible: string; deadline: string }>>([
    { proposal: '', responsible: '', deadline: new Date().toISOString().split('T')[0] }
  ]);
  const handleAddReadAcrossRow = () => {
    setReadAcrossActions(prev => [...prev, { proposal: '', responsible: '', deadline: new Date().toISOString().split('T')[0] }]);
  };

  const [readAcrossExplanation, setReadAcrossExplanation] = useState('');
  const [leadOwner, setLeadOwner] = useState('');
  const [steeringCommittee, setSteeringCommittee] = useState('Rajesh Patil (Supervisor)');

  const buildPayload = () => buildPpsrPayload({
    title, problemStatement, leadOwner, discoveredOn, discoveredBy, repeatCase, sketchPhoto,
    plant, lineStation, productComponent, amountDefects, initialEvidenceType,
    initialDefectTrendData, initialSpecUsl, initialSpecLsl, initialSpecMeasurements,
    whatIs, whatIsNot, whereIs, whereIsNot, howIs, howIsNot, whenIs, whenIsNot,
    containmentActions, ishikawaPoints, ishikawaRootCauses, causeLocalizationApproach,
    standardWorksheet, psqTreeData, rootCauses, correctiveActions, effectivenessEvidence,
    evidenceType, defectTrendData, effSpecUsl, effSpecLsl, effSpecMeasurements,
    standardizationActions, readAcrossActions, readAcrossExplanation, steeringCommittee
  });

  const resetFormState = () => {
    setTitle(''); setLineStation(''); setProductComponent(''); setAmountDefects('');
    setProblemStatement('');
    setWhatIs(''); setWhatIsNot(''); setWhereIs(''); setWhereIsNot('');
    setHowIs(''); setHowIsNot(''); setWhenIs(''); setWhenIsNot('');
    setIshikawaPoints({ man: [], machine: [], material: [], methods: [], milieu: [], measurement: [] });
    setIshikawaRootCauses([]); setHighlightCategory('machine'); setHighlightProblemInput('');
    setShowFishbonePreview(false);
    setRootCauses([{ heading: '', whys: ['', '', '', '', ''] }]);
    setContainmentActions([{ action: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'implemented' }]);
    setCorrectiveActions([{ measure: '', responsible: '', deadline: new Date().toISOString().split('T')[0], status: 'completed' }]);
    setStandardizationActions([{ measure: '', responsible: '', date: new Date().toISOString().split('T')[0], status: 'completed' }]);
    setReadAcrossActions([{ proposal: '', responsible: '', deadline: new Date().toISOString().split('T')[0] }]);
    setReadAcrossExplanation(''); setStandardWorksheet([]); setPsqTreeData(BLANK_PSQ_TREE_DATA);
    setEffectivenessEvidence('');
    setInitialSpecUsl(7.25); setInitialSpecLsl(5.50); setInitialSpecMeasurements([]);
    setEffSpecUsl(7.25); setEffSpecLsl(5.50); setEffSpecMeasurements([]);
    setLeadOwner(''); setPlant('Pune Assembly & Paint Complex'); setDiscoveredBy('');
    setDiscoveredOn(new Date().toISOString().split('T')[0]); setRepeatCase('no'); setSketchPhoto('');
    setFormStep(1); setEditingDraftId(null);
  };

  const handleSaveDraft = async () => {
    const draftPayload: Partial<PpsrReport> = { ...buildPayload(), status: 'Draft', lastSavedStep: formStep };
    if (editingDraftId) {
      const ok = await onUpdateDraft?.(editingDraftId, draftPayload);
      if (ok === false) return;
      alert('Draft updated successfully!');
    } else {
      const ok = await onSaveDraft?.(draftPayload);
      if (ok === false) return;
      alert('Draft saved successfully!');
    }
    resetFormState();
    handleSetTab('drafts');
  };

  const handleContinueEditing = (draft: PpsrReport) => {
    setEditingDraftId(draft.id);
    setTitle(draft.title || '');
    setProblemStatement(draft.problemStatement || '');
    setLeadOwner(draft.leadOwner || '');
    setPlant(draft.plant || 'Pune Assembly & Paint Complex');
    setLineStation(draft.lineStation || '');
    setProductComponent(draft.productComponent || '');
    setAmountDefects(draft.amountDefects || '');
    setDiscoveredBy(draft.discoveredBy || '');
    setDiscoveredOn(draft.discoveredOn || new Date().toISOString().split('T')[0]);
    setRepeatCase(draft.repeatCase || 'no');
    setSketchPhoto(draft.sketchPhoto || '');

    if (draft.factsAnalysis) {
      setWhatIs(draft.factsAnalysis.whatIs || ''); setWhatIsNot(draft.factsAnalysis.whatIsNot || '');
      setWhereIs(draft.factsAnalysis.whereIs || ''); setWhereIsNot(draft.factsAnalysis.whereIsNot || '');
      setHowIs(draft.factsAnalysis.howIs || ''); setHowIsNot(draft.factsAnalysis.howIsNot || '');
      setWhenIs(draft.factsAnalysis.whenIs || ''); setWhenIsNot(draft.factsAnalysis.whenIsNot || '');
    }

    const rawDraftIsh = (draft.ishikawa || (draft as any).fishbone) as Record<string, any> | undefined;
    if (rawDraftIsh && typeof rawDraftIsh === 'object') {
      setIshikawaPoints({
        man: Array.isArray(rawDraftIsh.man) ? rawDraftIsh.man : [],
        machine: Array.isArray(rawDraftIsh.machine) ? rawDraftIsh.machine : [],
        material: Array.isArray(rawDraftIsh.material) ? rawDraftIsh.material : [],
        methods: Array.isArray(rawDraftIsh.methods || rawDraftIsh.method) ? (rawDraftIsh.methods || rawDraftIsh.method) : [],
        milieu: Array.isArray(rawDraftIsh.milieu || rawDraftIsh.environment) ? (rawDraftIsh.milieu || rawDraftIsh.environment) : [],
        measurement: Array.isArray(rawDraftIsh.measurement || rawDraftIsh.measurements) ? (rawDraftIsh.measurement || rawDraftIsh.measurements) : [],
      });
    }
    const rawDraftRCs = draft.ishikawaRootCauses || (draft as any).ishikawa_root_causes;
    if (Array.isArray(rawDraftRCs)) {
      setIshikawaRootCauses(rawDraftRCs.filter((rc: any) => rc && rc.text).map((rc: any) => ({
        category: normalizeIshikawaCat(rc.category),
        text: String(rc.text).trim(),
      })));
    }
    if (draft.fiveWhysList && draft.fiveWhysList.length > 0) {
      setRootCauses(draft.fiveWhysList.map(fw => ({
        heading: fw.heading || '',
        whys: [...(fw.whys || []), '', '', '', '', ''].slice(0, 5)
      })));
    }
    if (draft.containmentActionsList && draft.containmentActionsList.length > 0) {
      setContainmentActions(draft.containmentActionsList.map(c => ({
        action: c.action || '', responsible: c.responsible || '',
        date: c.date || new Date().toISOString().split('T')[0], status: (c.status as any) || 'implemented'
      })));
    }
    if (draft.correctiveActionsList && draft.correctiveActionsList.length > 0) {
      setCorrectiveActions(draft.correctiveActionsList.map(ca => ({
        measure: ca.measure || '', responsible: ca.responsible || '',
        deadline: ca.deadline || new Date().toISOString().split('T')[0], status: (ca.status as any) || 'completed'
      })));
    }
    if (draft.standardizationList && draft.standardizationList.length > 0) {
      setStandardizationActions(draft.standardizationList.map(s => ({
        measure: s.measure || '', responsible: s.responsible || '',
        date: s.date || new Date().toISOString().split('T')[0], status: 'completed' as const
      })));
    }
    if (draft.readAcrossList && draft.readAcrossList.length > 0) {
      setReadAcrossActions(draft.readAcrossList.map(r => ({
        proposal: r.proposal || '', responsible: r.responsible || '',
        deadline: r.deadline || new Date().toISOString().split('T')[0]
      })));
    }
    setReadAcrossExplanation(draft.readAcrossExplanation || '');
    setEffectivenessEvidence(draft.effectivenessEvidence || '');
    if (draft.initialSpecLimitGraph) {
      setInitialSpecUsl(draft.initialSpecLimitGraph.usl);
      setInitialSpecLsl(draft.initialSpecLimitGraph.lsl);
      setInitialSpecMeasurements(draft.initialSpecLimitGraph.measurements || []);
    }
    if (draft.effectivenessSpecLimitGraph) {
      setEffSpecUsl(draft.effectivenessSpecLimitGraph.usl);
      setEffSpecLsl(draft.effectivenessSpecLimitGraph.lsl);
      setEffSpecMeasurements(draft.effectivenessSpecLimitGraph.measurements || []);
    }
    if (draft.initialDefectTrendData && draft.initialDefectTrendData.length > 0) {
      setInitialDefectTrendData(draft.initialDefectTrendData);
    }
    if (draft.defectTrendData && draft.defectTrendData.length > 0) {
      setDefectTrendData(draft.defectTrendData);
    }
    if (draft.psqTreeData) setPsqTreeData(draft.psqTreeData);
    if (draft.standardWorksheet) setStandardWorksheet(draft.standardWorksheet);
    if (draft.causeLocalizationApproach) setCauseLocalizationApproach(draft.causeLocalizationApproach as any);

    setFormStep(draft.lastSavedStep || 1);
    handleSetTab('initiate');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !problemStatement || !leadOwner) {
      alert("Please enter a Title, Problem description and Lead Owner (Project Leader) to initiate the BE report.");
      return;
    }
    const ppsrPayload: Partial<PpsrReport> = { ...buildPayload(), status: 'Open' };
    if (editingDraftId) {
      const ok = await onUpdateReport(editingDraftId, ppsrPayload);
      if (ok === false) return;
      alert('SUCCESS: Draft submitted! PPSR report initiated and logged to server.');
    } else {
      const ok = await onAddReport(ppsrPayload);
      if (ok === false) return;
      alert('SUCCESS: Practical Problem Solving Report (PPSR) initiated and logged to server!');
    }
    resetFormState();
    if (canAccessPpsrTab(resolvedRole, 'submitted')) {
      handleSetTab('submitted');
    } else if (canAccessPpsrTab(resolvedRole, 'register')) {
      handleSetTab('register');
    } else {
      handleSetTab('initiate');
    }
  };

  return {
    editingDraftId, formStep, setFormStep,
    title, setTitle, plant, setPlant, lineStation, setLineStation,
    productComponent, setProductComponent, amountDefects, setAmountDefects,
    discoveredBy, setDiscoveredBy, discoveredOn, setDiscoveredOn,
    repeatCase, setRepeatCase, problemStatement, setProblemStatement,
    sketchPhoto, setSketchPhoto, initialEvidenceType, setInitialEvidenceType,
    initialDefectTrendData, handleAddInitialDefectRow, handleUpdateInitialDefectRow, handleRemoveInitialDefectRow,
    initialSpecUsl, setInitialSpecUsl, initialSpecLsl, setInitialSpecLsl, initialSpecMeasurements, setInitialSpecMeasurements,
    whatIs, setWhatIs, whatIsNot, setWhatIsNot, whereIs, setWhereIs, whereIsNot, setWhereIsNot,
    howIs, setHowIs, howIsNot, setHowIsNot, whenIs, setWhenIs, whenIsNot, setWhenIsNot,
    containmentActions, setContainmentActions, handleAddContainmentRow,
    causeLocalizationApproach, setCauseLocalizationApproach,
    standardWorksheet, setStandardWorksheet, psqTreeData, setPsqTreeData,
    ishikawaPoints, ishikawaRootCauses, highlightCategory, setHighlightCategory,
    highlightProblemInput, setHighlightProblemInput, showFishbonePreview, setShowFishbonePreview,
    handleAddIshikawaPoint, handleUpdateIshikawaPoint, handleRemoveIshikawaPoint,
    handleToggleRootCause, handleAddAndHighlightProblem,
    rootCauses, handleAddRootCause, handleRemoveRootCause, handleUpdateRootCauseHeading, handleUpdateRootCauseWhy,
    correctiveActions, setCorrectiveActions, handleAddCorrectiveRow,
    effectivenessEvidence, setEffectivenessEvidence, evidenceType, setEvidenceType,
    defectTrendData, handleAddDefectRow, handleUpdateDefectRow, handleRemoveDefectRow,
    effSpecUsl, setEffSpecUsl, effSpecLsl, setEffSpecLsl, effSpecMeasurements, setEffSpecMeasurements,
    standardizationActions, setStandardizationActions, handleAddStandardizationRow,
    readAcrossActions, setReadAcrossActions, handleAddReadAcrossRow,
    readAcrossExplanation, setReadAcrossExplanation, leadOwner, setLeadOwner,
    steeringCommittee, setSteeringCommittee,
    resetFormState, handleSaveDraft, handleContinueEditing, handleFormSubmit
  };
}
