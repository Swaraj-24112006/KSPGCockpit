import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { authFetch, getUser } from '../lib/auth';
import { hasModuleAccess } from '../lib/rbac';
import { triggerAnalyticsInvalidation } from '../api/analytics';
import type {
  FiveSAudit,
  Kaizen,
  OpenImpactAction,
  PpsrMeetingLog,
  PpsrReport,
  RedFlag,
  SafetyIncident,
  UserPersona,
} from '../types';
import { normalizeImpactAction, normalizeKaizen, normalizePpsrReport } from './sfcNormalizers';
import { buildKaizenPayload, fetchJsonSafe, fetchPaginatedList, uploadKaizenPhoto } from './sfcHelpers';
interface SfcContextValue {
  persona: UserPersona;
  setPersona: (p: UserPersona) => void;
  kaizens: Kaizen[];
  drafts: Kaizen[];
  myKaizens: Kaizen[];
  editingDraft: Kaizen | null;
  setEditingDraft: (k: Kaizen | null) => void;
  redFlags: RedFlag[];
  setRedFlags: React.Dispatch<React.SetStateAction<RedFlag[]>>;
  fiveSAudits: FiveSAudit[];
  safetyIncidents: SafetyIncident[];
  ppsrReports: PpsrReport[];
  ppsrMeetings: PpsrMeetingLog[];
  ppsrDrafts: PpsrReport[];
  ppsrMySubmitted: PpsrReport[];
  impactActions: OpenImpactAction[];
  isLoading: boolean;
  openRedflagsCount: number;
  inspectKaizen: Kaizen | null;
  setInspectKaizen: (k: Kaizen | null) => void;
  inspectPpsr: PpsrReport | null;
  setInspectPpsr: (p: PpsrReport | null) => void;
  toast: { message: string; type: 'success' | 'info' } | null;
  setToast: (t: { message: string; type: 'success' | 'info' } | null) => void;
  handleSaveDraft: (draftData: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => Promise<void>;
  handleSubmitKaizen: (newKaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => Promise<void>;
  handleDeleteDraft: (id: string) => Promise<void>;
  handleUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => Promise<void>;
  handleAddRedFlag: (rfData: Partial<RedFlag>) => Promise<void>;
  handleUpdateRedFlag: (id: string, rfData: Partial<RedFlag>) => Promise<void>;
  handleAddFiveSAudit: (fsData: Partial<FiveSAudit>) => Promise<void>;
  handleAddSafetyIncident: (sfData: Partial<SafetyIncident>) => Promise<void>;
  handleUpdateSafetyIncident: (id: string, sfData: Partial<SafetyIncident>) => Promise<void>;
  handleAddPpsrReport: (ppsrData: Partial<PpsrReport>) => Promise<boolean>;
  handleUpdatePpsrReport: (id: string, ppsrData: Partial<PpsrReport>) => Promise<boolean>;
  handleClosePpsrReport: (id: string, closingDate: string, remarks?: string) => Promise<boolean>;
  handleSavePpsrDraft: (draftData: Partial<PpsrReport>) => Promise<boolean>;
  handleUpdatePpsrDraft: (id: string, draftData: Partial<PpsrReport>) => Promise<boolean>;
  handleDeletePpsrDraft: (id: string) => Promise<void>;
  fetchPpsrMySubmitted: () => Promise<void>;
  handleAddPpsrMeeting: (mtgData: Partial<PpsrMeetingLog>) => Promise<void>;
  handleAddImpactAction: (actData: Partial<OpenImpactAction>) => Promise<void>;
  handleUpdateImpactAction: (id: string, updates: Partial<OpenImpactAction>) => Promise<void>;
  handleDeleteImpactAction: (id: string) => Promise<void>;
}

const SfcContext = createContext<SfcContextValue | null>(null);


export function SfcProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [persona, setPersonaState] = useState<UserPersona>('manager');
  const [kaizens, setKaizens] = useState<Kaizen[]>([]);
  const [drafts, setDrafts] = useState<Kaizen[]>([]);
  const [myKaizens, setMyKaizens] = useState<Kaizen[]>([]);
  const [editingDraft, setEditingDraft] = useState<Kaizen | null>(null);
  const [redFlags, setRedFlags] = useState<RedFlag[]>([]);
  const [fiveSAudits, setFiveSAudits] = useState<FiveSAudit[]>([]);
  const [safetyIncidents, setSafetyIncidents] = useState<SafetyIncident[]>([]);
  const [ppsrReports, setPpsrReports] = useState<PpsrReport[]>([]);
  const [ppsrMeetings, setPpsrMeetings] = useState<PpsrMeetingLog[]>([]);
  const [ppsrDrafts, setPpsrDrafts] = useState<PpsrReport[]>([]);
  const [ppsrMySubmitted, setPpsrMySubmitted] = useState<PpsrReport[]>([]);
  const [impactActions, setImpactActions] = useState<OpenImpactAction[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [inspectKaizen, setInspectKaizen] = useState<Kaizen | null>(null);
  const [inspectPpsr, setInspectPpsr] = useState<PpsrReport | null>(null);

  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (msg: string) => {
      const lower = String(msg).toLowerCase();
      const isErrorOrWarning = lower.includes('error') || lower.includes('fail') || lower.includes('required') || lower.includes('please');
      setToast({ message: msg, type: isErrorOrWarning ? 'info' : 'success' });
    };
    return () => { window.alert = originalAlert; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  const setPersona = (newPersona: UserPersona) => {
    setPersonaState(newPersona);
    if (newPersona === 'operator') navigate('/sfc/kaizen/form');
    else if (newPersona === 'committee') navigate('/sfc/kaizen/committee');
    else navigate('/sfc/global-dashboard');
  };

  const fetchAllData = async () => {
    try {
      setIsLoading(true);
      const listK = await fetchPaginatedList('/api/v1/kaizens/?all=true');
      if (listK) setKaizens(listK.map(normalizeKaizen));
      const dataD = await fetchJsonSafe('/api/v1/kaizens/drafts/');
      if (dataD) {
        const rawDrafts = Array.isArray(dataD.data) ? dataD.data : Array.isArray(dataD) ? dataD : [];
        setDrafts(rawDrafts.map(normalizeKaizen));
      }
      const listMine = await fetchPaginatedList('/api/v1/kaizens/my-kaizens/?all=true');
      if (listMine) {
        setMyKaizens(listMine.map(normalizeKaizen).filter((k) => k.rawStatus !== 'draft' && k.status !== 'Draft'));
      }
      const dataR = await fetchJsonSafe('/api/redflags');
      if (dataR?.success && Array.isArray(dataR.data)) setRedFlags(dataR.data);
      if (hasModuleAccess(getUser(), 'fives')) {
        const fiveSUrl = `${import.meta.env.VITE_FIVE_S_API_URL || '/api/v1/five-s'}/audits/`;
        const dataF = await fetchJsonSafe(fiveSUrl);
        const rawFiveS = Array.isArray(dataF?.results) ? dataF.results : Array.isArray(dataF) ? dataF : [];
        setFiveSAudits(
          rawFiveS.map((a: any) => ({
            id: String(a.id ?? a.code ?? ''),
            auditDate: String(a.date || ''),
            area: String(a.sub_line || a.zone || ''),
            auditor: String(a.auditor_display_name || a.auditor_username || ''),
            sortScore: 5,
            setInOrderScore: 5,
            shineScore: 5,
            standardizeScore: 5,
            sustainScore: 5,
            totalScore: Number(a.effective_score_pct ?? a.raw_score_pct ?? 0),
            remarks: String(a.critical_gate_note || ''),
            status:
              Number(a.effective_score_pct ?? 0) >= 90
                ? 'Excellent'
                : Number(a.effective_score_pct ?? 0) >= 75
                  ? 'Good'
                  : 'Needs Improvement',
            createdAt: String(a.submitted_at || ''),
          }))
        );
      } else {
        setFiveSAudits([]);
      }
      const dataS = await fetchJsonSafe('/api/safetyincidents');
      if (dataS?.success && Array.isArray(dataS.data)) setSafetyIncidents(dataS.data);

      const listP = await fetchPaginatedList('/api/v1/ppsr/reports/?all=true');
      if (listP) setPpsrReports(listP.map(normalizePpsrReport));
      const dataM = await fetchJsonSafe('/api/v1/ppsr/meetings/');
      if (dataM) {
        const rawMtgs = dataM.results || dataM.data || (Array.isArray(dataM) ? dataM : []);
        setPpsrMeetings(rawMtgs);
      }
      const dataPpsrDrafts = await fetchJsonSafe('/api/v1/ppsr/reports/drafts/');
      if (dataPpsrDrafts) {
        const rawDrafts = Array.isArray(dataPpsrDrafts) ? dataPpsrDrafts : dataPpsrDrafts.results || dataPpsrDrafts.data || [];
        setPpsrDrafts(rawDrafts.map(normalizePpsrReport));
      }
      const dataPpsrSubmitted = await fetchJsonSafe('/api/v1/ppsr/reports/my-submitted/?all=true');
      if (dataPpsrSubmitted) {
        const rawSubmitted = Array.isArray(dataPpsrSubmitted) ? dataPpsrSubmitted : dataPpsrSubmitted.results || dataPpsrSubmitted.data || [];
        setPpsrMySubmitted(rawSubmitted.map(normalizePpsrReport));
      }
      const dataI = await fetchJsonSafe('/api/v1/impact-actions/');
      if (dataI) {
        const rawActions = Array.isArray(dataI) ? dataI : dataI.data || dataI.results || [];
        setImpactActions(rawActions.map(normalizeImpactAction));
      }
    } catch (err) {
      console.error('Error loading SFMS data from backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleSaveDraft = async (draftData: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => {
    try {
      const payload = buildKaizenPayload(draftData, 'Untitled Kaizen Draft');
      let kaizenId = draftData.id;
      const res = await authFetch(kaizenId ? `/api/v1/kaizens/${kaizenId}/` : '/api/v1/kaizens/', {
        method: kaizenId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success || data.id) {
        kaizenId = String(data.data?.id || data.id || kaizenId || '');
        if (kaizenId && draftData.photoBeforeFile) await uploadKaizenPhoto(kaizenId, 'before', draftData.photoBeforeFile).catch(() => {});
        if (kaizenId && draftData.photoAfterFile) await uploadKaizenPhoto(kaizenId, 'after', draftData.photoAfterFile).catch(() => {});
        if (kaizenId) {
          const refreshed = await fetchJsonSafe(`/api/v1/kaizens/${kaizenId}/`);
          const rawSaved = refreshed?.data || data.data || data;
          if (rawSaved?.id) {
            setEditingDraft(normalizeKaizen(rawSaved));
          }
        }
        await fetchAllData();
        const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
        alert(`Draft "${draftData.title || 'Untitled'}" saved successfully at ${now}! You can continue editing anytime from My Drafts.`);
      } else {
        alert(`Error saving draft: ${JSON.stringify(data)}`);
      }
    } catch { alert('Error saving draft.'); }
  };

  const handleSubmitKaizen = async (newKaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => {
    try {
      const payload = buildKaizenPayload(newKaizen);
      let kaizenId = newKaizen.id;
      const res = await authFetch(kaizenId ? `/api/v1/kaizens/${kaizenId}/` : '/api/v1/kaizens/', {
        method: kaizenId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok && !data.success && !data.id) {
        const errMsg = data.details ? Object.values(data.details).join('\n• ') : data.message || JSON.stringify(data);
        alert(`Cannot submit Kaizen:\n• ${errMsg}`);
        return;
      }
      kaizenId = data.data?.id || data.id || kaizenId;
      if (!kaizenId) { alert('Error: Could not determine Kaizen ID for submission.'); return; }
      if (newKaizen.photoBeforeFile) {
        const pRes = await uploadKaizenPhoto(kaizenId, 'before', newKaizen.photoBeforeFile);
        if (!pRes.ok) { const pd = await pRes.json().catch(() => ({})); alert(`Cannot submit Kaizen:\n• ${pd?.error?.message || pd?.message || 'Failed to upload Before photo'}`); return; }
      }
      if (newKaizen.photoAfterFile) {
        const pRes = await uploadKaizenPhoto(kaizenId, 'after', newKaizen.photoAfterFile);
        if (!pRes.ok) { const pd = await pRes.json().catch(() => ({})); alert(`Cannot submit Kaizen:\n• ${pd?.error?.message || pd?.message || 'Failed to upload After photo'}`); return; }
      }
      const submitRes = await authFetch(`/api/v1/kaizens/${kaizenId}/submit/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
      });
      const submitData = await submitRes.json();
      if (submitRes.ok && (submitData.success || submitData.data)) {
        await fetchAllData();
        triggerAnalyticsInvalidation();
        setEditingDraft(null);
        navigate('/sfc/kaizen/submitted');
        alert('🎉 Your Kaizen Sheet was successfully submitted for committee review!');
      } else {
        const errMsg = submitData.details ? Object.values(submitData.details).join('\n• ') : submitData.message || submitData.error?.message || JSON.stringify(submitData);
        alert(`Cannot submit Kaizen:\n• ${errMsg}`);
      }
    } catch { alert('Error submitting Kaizen.'); }
  };

  const handleDeleteDraft = async (id: string) => {
    try {
      const res = await authFetch(`/api/v1/kaizens/${id}/`, { method: 'DELETE' });
      if (res.ok) { setDrafts((prev) => prev.filter((d) => d.id !== id)); alert('Kaizen draft deleted successfully.'); }
      else { const d = await res.json().catch(() => ({})); alert(`Error deleting draft: ${d?.error?.message || d?.message || d?.detail || res.statusText}`); }
    } catch { alert('Error deleting draft.'); }
  };

  const handleUpdateKaizen = async (id: string, updatedFields: Partial<Kaizen>) => {
    try {
      const p: Record<string, any> = {};
      if (updatedFields.title !== undefined) p.title = updatedFields.title;
      if (updatedFields.problemBefore !== undefined) p.problem_before = updatedFields.problemBefore;
      if (updatedFields.counterMeasureAfter !== undefined) p.counter_measure_after = updatedFields.counterMeasureAfter;
      if (updatedFields.result !== undefined) p.result = updatedFields.result;
      if (updatedFields.remark !== undefined) p.remark = updatedFields.remark;
      if (updatedFields.costSave !== undefined) p.cost_save = updatedFields.costSave;
      if (updatedFields.area !== undefined) p.area = updatedFields.area;
      if (updatedFields.minifactory !== undefined) p.mini_factory = updatedFields.minifactory;
      if (updatedFields.location !== undefined) p.location = updatedFields.location;
      if (updatedFields.machine !== undefined) p.machine = updatedFields.machine;
      if (updatedFields.approvedBy !== undefined) p.approved_by = updatedFields.approvedBy;
      if (updatedFields.verifiedBy !== undefined) p.verified_by_name = updatedFields.verifiedBy;
      if (updatedFields.implementedDate !== undefined) p.implementation_date = updatedFields.implementedDate || null;
      if (updatedFields.closingTargetDate !== undefined) p.closing_target_date = updatedFields.closingTargetDate || null;
      if (updatedFields.status !== undefined) {
        const s = updatedFields.status.toLowerCase().replace(' ', '_');
        p.status = s === 'pending' ? 'submitted' : s;
      }
      if (updatedFields.classification !== undefined) p.classification = updatedFields.classification.toLowerCase().replace(' ', '_');
      if (updatedFields.benefits !== undefined) {
        const b = updatedFields.benefits as any;
        p.benefits = {
          productivity: Boolean(b.p ?? b.productivity), quality: Boolean(b.q ?? b.quality), cost: Boolean(b.c ?? b.cost),
          delivery: Boolean(b.d ?? b.delivery), safety: Boolean(b.s ?? b.safety), morale: Boolean(b.m ?? b.morale),
          p: Boolean(b.p ?? b.productivity), q: Boolean(b.q ?? b.quality), c: Boolean(b.c ?? b.cost),
          d: Boolean(b.d ?? b.delivery), s: Boolean(b.s ?? b.safety), m: Boolean(b.m ?? b.morale),
        };
      }
      if (updatedFields.impactAssessment) {
        await authFetch(`/api/v1/kaizens/${id}/impact-assessment/`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updatedFields.impactAssessment),
        }).catch(() => {});
      }
      let patchOk = true;
      let data: any = {};
      if (Object.keys(p).length > 0) {
        const res = await authFetch(`/api/v1/kaizens/${id}/`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
        data = await res.json();
        patchOk = Boolean(res.ok || data.success || data.id);
      }
      if (patchOk) {
        setKaizens((prev) => prev.map((k) => (String(k.id) === String(id) ? normalizeKaizen({ ...k, ...updatedFields }) : k)));
        await fetchAllData();
        triggerAnalyticsInvalidation();
        if (inspectKaizen && String(inspectKaizen.id) === String(id)) {
          setInspectKaizen((prev) => (prev ? normalizeKaizen({ ...prev, ...updatedFields }) : null));
        }
      } else {
        alert(`Error updating Kaizen: ${data?.error?.message || data?.message || JSON.stringify(data)}`);
      }
    } catch (err) { console.error('Error updating Kaizen:', err); }
  };

  const handleAddRedFlag = async (rfData: Partial<RedFlag>) => {
    if (!rfData) return;
    if (rfData.id) {
      setRedFlags((prev) => [rfData as RedFlag, ...(Array.isArray(prev) ? prev.filter((r) => r && r.id !== rfData.id) : [])]);
      return;
    }
    try {
      const res = await authFetch('/api/redflags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rfData) });
      if (!(res.headers.get('content-type') || '').includes('application/json')) return;
      const data = await res.json();
      if (data?.success && data.data) {
        setRedFlags((prev) => [data.data, ...(Array.isArray(prev) ? prev : [])]);
        alert(`Red Flag raised on shopfloor! Serial Number: ${data.data.redFlagNo}. Under responsible team: ${data.data.responsibleDepartment}`);
      }
    } catch (err) { console.error('Error raising Redflag:', err); }
  };

  const handleUpdateRedFlag = async (id: string, rfData: Partial<RedFlag>) => {
    if (!id || !rfData) return;
    setRedFlags((prev) => (Array.isArray(prev) ? prev.map((r) => (r && r.id === id ? { ...r, ...rfData } : r)) : []));
  };

  const handleAddFiveSAudit = async (fsData: Partial<FiveSAudit>) => {
    if (fsData?.id) {
      setFiveSAudits((prev) => [fsData as FiveSAudit, ...prev]);
    }
  };

  const handleAddSafetyIncident = async (sfData: Partial<SafetyIncident>) => {
    try {
      const res = await authFetch('/api/safetyincidents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sfData) });
      const data = await res.json();
      if (data.success) setSafetyIncidents((prev) => [data.data, ...prev]);
    } catch (err) { console.error('Error adding Safety Incident:', err); }
  };

  const handleUpdateSafetyIncident = async (id: string, sfData: Partial<SafetyIncident>) => {
    try {
      const res = await authFetch(`/api/safetyincidents/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sfData) });
      const data = await res.json();
      if (data.success) setSafetyIncidents((prev) => prev.map((s) => (s.id === id ? data.data : s)));
    } catch (err) { console.error('Error updating Safety incident:', err); }
  };

  const fetchPpsrDrafts = async () => {
    try {
      const res = await authFetch('/api/v1/ppsr/reports/drafts/');
      if (!res.ok) return;
      const data = await res.json();
      const results = Array.isArray(data) ? data : data.results || [];
      setPpsrDrafts(results.map(normalizePpsrReport));
    } catch {}
  };

  const fetchPpsrMySubmitted = async () => {
    try {
      const res = await authFetch('/api/v1/ppsr/reports/my-submitted/?all=true');
      if (!res.ok) return;
      const data = await res.json();
      const results = Array.isArray(data) ? data : data.results || [];
      setPpsrMySubmitted(results.map(normalizePpsrReport));
    } catch {}
  };

  const handleAddPpsrReport = async (ppsrData: Partial<PpsrReport>): Promise<boolean> => {
    try {
      const res = await authFetch('/api/v1/ppsr/reports/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ppsrData) });
      if (!res.ok) { const err = await res.json().catch(() => ({})); alert(`Failed to save PPSR: ${err?.detail || JSON.stringify(err)}`); return false; }
      const data = await res.json();
      const report = data.data || (data.id ? data : null);
      if (report) {
        const normalized = normalizePpsrReport(report);
        setPpsrReports((prev) => [normalized, ...prev]);
        setPpsrMySubmitted((prev) => [normalized, ...prev.filter((p) => p.id !== normalized.id)]);
        fetchPpsrMySubmitted();
        triggerAnalyticsInvalidation();
        return true;
      }
      return false;
    } catch {
      alert('Failed to submit PPSR report.');
      return false;
    }
  };

  const handleUpdatePpsrReport = async (id: string, ppsrData: Partial<PpsrReport>): Promise<boolean> => {
    try {
      const res = await authFetch(`/api/v1/ppsr/reports/${id}/`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ppsrData) });
      if (!res.ok) { const err = await res.json().catch(() => ({})); alert(`Failed to update PPSR: ${err?.detail || JSON.stringify(err)}`); return false; }
      const data = await res.json();
      const report = data.data || (data.id ? data : null);
      if (report) {
        const normalized = normalizePpsrReport(report);
        if (normalized.status !== 'Draft') {
          setPpsrReports((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? normalized : p)) : [normalized, ...prev]));
          setPpsrDrafts((prev) => prev.filter((d) => d.id !== id));
          setPpsrMySubmitted((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? normalized : p)) : [normalized, ...prev]));
          fetchPpsrDrafts();
          fetchPpsrMySubmitted();
        } else {
          fetchPpsrDrafts();
        }
        triggerAnalyticsInvalidation();
        return true;
      }
      return false;
    } catch {
      alert('Failed to update PPSR report.');
      return false;
    }
  };

  const handleSavePpsrDraft = async (draftData: Partial<PpsrReport>): Promise<boolean> => {
    try {
      const res = await authFetch('/api/v1/ppsr/reports/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draftData) });
      if (!res.ok) { const err = await res.json().catch(() => ({})); alert(`Failed to save draft: ${err?.detail || JSON.stringify(err)}`); return false; }
      await fetchPpsrDrafts();
      return true;
    } catch {
      alert('Failed to save PPSR draft.');
      return false;
    }
  };

  const handleUpdatePpsrDraft = async (id: string, draftData: Partial<PpsrReport>): Promise<boolean> => {
    try {
      const res = await authFetch(`/api/v1/ppsr/reports/${id}/`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draftData) });
      if (!res.ok) { const err = await res.json().catch(() => ({})); alert(`Failed to update draft: ${err?.detail || JSON.stringify(err)}`); return false; }
      if (draftData.status && draftData.status !== 'Draft') {
        await fetchPpsrDrafts();
        const data = await res.json().catch(() => null);
        const report = data?.data || (data?.id ? data : null);
        if (report) {
          const normalized = normalizePpsrReport(report);
          setPpsrReports((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? normalized : p)) : [normalized, ...prev]));
          setPpsrMySubmitted((prev) => [normalized, ...prev.filter((p) => p.id !== normalized.id)]);
        }
        await fetchPpsrMySubmitted();
        triggerAnalyticsInvalidation();
      } else {
        await fetchPpsrDrafts();
      }
      return true;
    } catch {
      alert('Failed to update PPSR draft.');
      return false;
    }
  };

  const handleDeletePpsrDraft = async (id: string) => {
    try {
      const res = await authFetch(`/api/v1/ppsr/reports/${id}/`, { method: 'DELETE' });
      if (res.ok) setPpsrDrafts((prev) => prev.filter((d) => d.id !== id));
    } catch {}
  };

  const handleClosePpsrReport = async (id: string, closingDate: string, remarks?: string): Promise<boolean> => {
    try {
      const payload: Record<string, string> = { closing_date: closingDate };
      if (remarks !== undefined) payload.remarks = remarks;
      const res = await authFetch(`/api/v1/ppsr/reports/${id}/close/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(`Failed to close PPSR: ${err?.detail || err?.closing_date?.[0] || JSON.stringify(err)}`);
        return false;
      }
      const data = await res.json();
      const report = data.data || (data.id ? data : null);
      if (report) {
        const normalized = normalizePpsrReport(report);
        setPpsrReports((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? normalized : p)) : [normalized, ...prev]));
        setPpsrMySubmitted((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? normalized : p)) : prev));
        fetchPpsrMySubmitted();
        triggerAnalyticsInvalidation();
        return true;
      }
      return false;
    } catch {
      alert('Failed to close PPSR report.');
      return false;
    }
  };

  const handleAddPpsrMeeting = async (mtgData: Partial<PpsrMeetingLog>) => {
    try {
      const res = await authFetch('/api/v1/ppsr/meetings/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(mtgData) });
      if (!res.ok) return;
      const data = await res.json();
      const mtg = data.data || (data.id ? data : null);
      if (mtg) { setPpsrMeetings((prev) => [mtg, ...prev]); triggerAnalyticsInvalidation(); }
    } catch {}
  };

  const handleAddImpactAction = async (actData: Partial<OpenImpactAction>) => {
    try {
      const res = await authFetch('/api/v1/impact-actions/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(actData) });
      const data = await res.json();
      const raw = data.data || (data.id ? data : null);
      if (raw) setImpactActions((prev) => [normalizeImpactAction(raw), ...prev]);
      await fetchAllData();
    } catch {}
  };

  const handleUpdateImpactAction = async (id: string, updates: Partial<OpenImpactAction>) => {
    try {
      const res = await authFetch(`/api/v1/impact-actions/${id}/`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
      const data = await res.json();
      const raw = data.data || (data.id ? data : null);
      if (raw) setImpactActions((prev) => prev.map((a) => (a.id === id ? normalizeImpactAction(raw) : a)));
      await fetchAllData();
    } catch {}
  };

  const handleDeleteImpactAction = async (id: string) => {
    try {
      await authFetch(`/api/v1/impact-actions/${id}/`, { method: 'DELETE' });
      setImpactActions((prev) => prev.filter((a) => a.id !== id));
      await fetchAllData();
    } catch {}
  };

  const openRedflagsCount = redFlags.filter((r) => r.status === 'Open' || r.status === 'In-Progress').length;

  return (
    <SfcContext.Provider
      value={{
        persona, setPersona, kaizens, drafts, myKaizens, editingDraft, setEditingDraft,
        redFlags, setRedFlags, fiveSAudits, safetyIncidents, ppsrReports,
        ppsrMeetings, ppsrDrafts, ppsrMySubmitted, impactActions, isLoading, openRedflagsCount,
        inspectKaizen, setInspectKaizen, inspectPpsr, setInspectPpsr, toast, setToast,
        handleSaveDraft, handleSubmitKaizen, handleDeleteDraft, handleUpdateKaizen,
        handleAddRedFlag, handleUpdateRedFlag, handleAddFiveSAudit,
        handleAddSafetyIncident, handleUpdateSafetyIncident, handleAddPpsrReport,
        handleUpdatePpsrReport, handleClosePpsrReport, handleSavePpsrDraft, handleUpdatePpsrDraft,
        handleDeletePpsrDraft, fetchPpsrMySubmitted, handleAddPpsrMeeting, handleAddImpactAction,
        handleUpdateImpactAction, handleDeleteImpactAction,
      }}
    >
      {children}
    </SfcContext.Provider>
  );
}

export function useSfc() {
  const ctx = useContext(SfcContext);
  if (!ctx) throw new Error('useSfc must be used inside SfcProvider');
  return ctx;
}
