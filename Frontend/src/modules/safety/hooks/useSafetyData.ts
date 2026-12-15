import { useEffect, useState } from 'react';
import { authFetch } from '../../../lib/auth';
import {
  AccidentReport,
  NearMissReport,
  SafetyAuditLog,
  SafetyCommitteePolicy,
  SafetyNotification,
  SafetyObservation,
  SafetyReviewDecision,
  SafetyRole,
} from '../types';

export function useSafetyData(
  activeRole: SafetyRole,
  currentUsername: string,
  onNavigateView: (view: 'governance' | 'observations' | 'nearmiss' | 'accidents') => void
) {
  const [observations, setObservations] = useState<SafetyObservation[]>([]);
  const [nearMisses, setNearMisses] = useState<NearMissReport[]>([]);
  const [accidents, setAccidents] = useState<AccidentReport[]>([]);
  const [policy, setPolicy] = useState<SafetyCommitteePolicy>({
    quorumCount: 2,
    approvalRule: 'majority',
    decisionVisibility: 'after_vote',
    eligibleReviewers: [],
  });
  const [notifications, setNotifications] = useState<SafetyNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<SafetyAuditLog[]>([]);
  const [isLoadingSubmodules, setIsLoadingSubmodules] = useState(true);

  const safetyHeaders = (extra?: Record<string, string>) => ({
    'X-Persona-Role': activeRole,
    ...(currentUsername ? { 'X-Actor-Username': currentUsername } : {}),
    ...(extra || {}),
  });

  const fetchSafetySubmodules = async () => {
    try {
      setIsLoadingSubmodules(true);
      const [resObs, resNm, resAcc, resPol, resNotif] = await Promise.all([
        authFetch('/api/safety/observations', { headers: safetyHeaders() }),
        authFetch('/api/safety/nearmiss', { headers: safetyHeaders() }),
        activeRole === 'initiator'
          ? Promise.resolve(null)
          : authFetch('/api/safety/accidents', { headers: safetyHeaders() }),
        authFetch('/api/safety/committee-policy', { headers: safetyHeaders() }),
        authFetch('/api/safety/notifications', { headers: safetyHeaders() }),
      ]);

      if (resObs.ok) {
        const dataObs = await resObs.json();
        if (dataObs.success) setObservations(dataObs.data || []);
      }
      if (resNm.ok) {
        const dataNm = await resNm.json();
        if (dataNm.success) setNearMisses(dataNm.data || []);
      }
      if (resAcc && resAcc.ok) {
        const dataAcc = await resAcc.json();
        if (dataAcc.success) setAccidents(dataAcc.data || []);
      } else {
        setAccidents([]);
      }
      if (resPol.ok) {
        const dataPol = await resPol.json();
        if (dataPol.success && dataPol.data) setPolicy(dataPol.data);
      }
      if (resNotif.ok) {
        const dataNotif = await resNotif.json();
        if (dataNotif.success) setNotifications(dataNotif.data || []);
      }
    } catch (err) {
      console.error('Error fetching safety submodules:', err);
    } finally {
      setIsLoadingSubmodules(false);
    }
  };

  useEffect(() => {
    fetchSafetySubmodules();
  }, [activeRole]);

  const handleAddObservation = async (data: Partial<SafetyObservation>) => {
    const res = await authFetch('/api/safety/observations', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to create safety observation (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setObservations((prev) => [result.data, ...prev]);
      onNavigateView(data.reviewStatus === 'Draft' ? 'governance' : 'observations');
    }
  };

  const handleUpdateObservation = async (id: string, data: Partial<SafetyObservation>) => {
    const res = await authFetch(`/api/safety/observations/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update safety observation (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setObservations((prev) => prev.map((o) => (o.id === id ? result.data : o)));
    }
  };

  const handleAddNearMiss = async (data: Partial<NearMissReport>) => {
    const res = await authFetch('/api/safety/nearmiss', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to log near-miss incident (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setNearMisses((prev) => [result.data, ...prev]);
      onNavigateView(data.reviewStatus === 'Draft' ? 'governance' : 'nearmiss');
    }
  };

  const handleUpdateNearMiss = async (id: string, data: Partial<NearMissReport>) => {
    const res = await authFetch(`/api/safety/nearmiss/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update near-miss incident (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setNearMisses((prev) => prev.map((nm) => (nm.id === id ? result.data : nm)));
    }
  };

  const handleAddAccident = async (data: Partial<AccidentReport>) => {
    const res = await authFetch('/api/safety/accidents', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to record accident report (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setAccidents((prev) => [result.data, ...prev]);
      onNavigateView('accidents');
    }
  };

  const handleUpdateAccident = async (id: string, data: Partial<AccidentReport>) => {
    const res = await authFetch(`/api/safety/accidents/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update accident report (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setAccidents((prev) => prev.map((a) => (a.id === id ? result.data : a)));
    }
  };

  const postGovernanceJson = async (url: string, method: 'POST' | 'PUT', body: Record<string, unknown>) => {
    const res = await authFetch(url, {
      method,
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json;
  };

  const handleSubmitDraft = async (kind: 'observation' | 'nearmiss', id: string) => {
    const url = kind === 'observation' ? `/api/safety/observations/${id}` : `/api/safety/nearmiss/${id}`;
    await postGovernanceJson(url, 'PUT', { submit: true });
    await fetchSafetySubmodules();
  };

  const handleDeleteDraft = async (kind: 'observation' | 'nearmiss', id: string) => {
    const url = kind === 'observation' ? `/api/safety/observations/${id}` : `/api/safety/nearmiss/${id}`;
    const res = await authFetch(url, { method: 'DELETE', headers: safetyHeaders() });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || 'Could not delete draft');
    }
    await fetchSafetySubmodules();
  };

  const handleCastCommitteeDecision = async (payload: {
    recordType: 'observation' | 'nearmiss' | 'accident';
    recordId: string;
    decision: SafetyReviewDecision;
    remarks: string;
  }) => {
    await postGovernanceJson('/api/safety/reviews', 'POST', payload);
    await fetchSafetySubmodules();
  };

  const handleUpdatePolicy = async (payload: Partial<SafetyCommitteePolicy>) => {
    const res = await postGovernanceJson('/api/safety/committee-policy', 'PUT', payload);
    if (res.data) setPolicy(res.data);
    await fetchSafetySubmodules();
  };

  const handleAssignReviewers = async (
    kind: 'observation' | 'nearmiss' | 'accident',
    id: string,
    reviewers: { username: string; name?: string }[]
  ) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/assign-reviewers`, 'POST', { reviewers });
    await fetchSafetySubmodules();
  };

  const handleRequestClarification = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, note: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/clarification`, 'POST', { action: 'request', note });
    await fetchSafetySubmodules();
  };

  const handleRespondClarification = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, response: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/clarification`, 'POST', { action: 'respond', response });
    await fetchSafetySubmodules();
  };

  const handleReopenRecord = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, reason: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/reopen`, 'POST', { reason });
    await fetchSafetySubmodules();
  };

  const handleCloseRecord = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, overrideReason?: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/close`, 'POST', { overrideReason: overrideReason || '' });
    await fetchSafetySubmodules();
  };

  const handleMarkNotificationsRead = async (id?: string) => {
    await postGovernanceJson('/api/safety/notifications', 'POST', id ? { id } : { markAll: true });
    setNotifications((prev) => prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleLoadAuditLogs = async () => {
    const res = await authFetch('/api/safety/audit-logs', { headers: safetyHeaders() });
    if (res.ok) {
      const json = await res.json();
      if (json.success) setAuditLogs(json.data || []);
    }
  };

  return {
    observations,
    nearMisses,
    accidents,
    policy,
    notifications,
    auditLogs,
    isLoadingSubmodules,
    fetchSafetySubmodules,
    handleAddObservation,
    handleUpdateObservation,
    handleAddNearMiss,
    handleUpdateNearMiss,
    handleAddAccident,
    handleUpdateAccident,
    handleSubmitDraft,
    handleDeleteDraft,
    handleCastCommitteeDecision,
    handleUpdatePolicy,
    handleAssignReviewers,
    handleRequestClarification,
    handleRespondClarification,
    handleReopenRecord,
    handleCloseRecord,
    handleMarkNotificationsRead,
    handleLoadAuditLogs,
  };
}
