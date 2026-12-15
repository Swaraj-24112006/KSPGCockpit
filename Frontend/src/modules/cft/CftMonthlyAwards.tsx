import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { authFetch } from '../../lib/auth';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import type { Kaizen, PpsrReport } from '../../types';
import { Banner, Button, Card, Field, PageHeader, Select, Stat } from '../../ui';
import CftAttendanceCard from './CftAttendanceCard';
import { CertificateDialog, InspectKaizenDialog } from './CftDialogs';
import CftScoringTable from './CftScoringTable';
import CftWinnersTable from './CftWinnersTable';
import {
  AVAILABLE_MONTHS,
  AVAILABLE_YEARS,
  CATEGORY_CONFIGS,
  isFinalSubmittedKaizen,
  mapSessionKaizen,
  resolveKaizenCategory,
  type CategoryConfig,
  type CategoryKey,
  type CertificateData,
  type CftMember,
  type SessionWinnerCategory,
} from './types';

interface CftMonthlyAwardsProps {
  kaizens: Kaizen[];
  ppsrReports?: PpsrReport[];
  onUpdateKaizen?: (id: string, updatedFields: Partial<Kaizen>) => void;
  onUpdatePpsrReport?: (id: string, updatedFields: Partial<PpsrReport>) => void;
}

export default function CftMonthlyAwards({ kaizens }: CftMonthlyAwardsProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    () => new Date().toLocaleString('en-US', { month: 'long' }) || 'September'
  );
  const [selectedYear, setSelectedYear] = useState<string>(() => String(new Date().getFullYear() || 2026));
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [cftMembers, setCftMembers] = useState<CftMember[]>([]);
  const [presentMemberIds, setPresentMemberIds] = useState<string[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState(true);
  const [ratings, setRatings] = useState<Record<string, Record<string, number>>>({});
  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, CategoryKey>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [benefitFilter, setBenefitFilter] = useState('All');
  const [inspectKaizen, setInspectKaizen] = useState<Kaizen | null>(null);
  const [certificate, setCertificate] = useState<CertificateData | null>(null);
  const [isPrintingCert, setIsPrintingCert] = useState(false);
  const [notice, setNotice] = useState<{ message: string; tone: 'info' | 'ok' | 'danger' } | null>(null);
  const [categories, setCategories] = useState<CategoryConfig[]>(CATEGORY_CONFIGS);
  const [serverKaizens, setServerKaizens] = useState<Kaizen[] | null>(null);
  const [allSessionKaizens, setAllSessionKaizens] = useState<Kaizen[] | null>(null);
  const [isKaizensLoading, setIsKaizensLoading] = useState(false);
  const [sessionWinners, setSessionWinners] = useState<SessionWinnerCategory[]>([]);

  const showToast = (message: string, tone: 'info' | 'ok' | 'danger' = 'info') => {
    setNotice({ message, tone });
    setTimeout(() => setNotice(null), 4000);
  };

  useEffect(() => {
    const fetchDbMembers = async () => {
      setIsMembersLoading(true);
      try {
        const res = await authFetch('/api/v1/cft/members/');
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const dbMembers: CftMember[] = json.data.map((m: any) => ({
            id: String(m.id),
            name: m.name,
            role: m.role,
            department: m.department,
          }));
          setCftMembers(dbMembers);
          setPresentMemberIds((prev) => (prev.length === 0 ? dbMembers.map((m) => m.id) : prev));
        }
      } catch (err) {
        console.error('Failed to load active CFT members from database:', err);
      } finally {
        setIsMembersLoading(false);
      }
    };
    fetchDbMembers();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await authFetch('/api/v1/cft/categories/');
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setCategories(
            json.data.map((c: any) => ({
              key: (c.key || c.code) as CategoryKey,
              title: c.title || c.name,
              subtitle: c.subtitle || '',
              winnerCount: c.winnerCount || c.winner_count || 1,
            }))
          );
        }
      } catch (err) {
        console.error('Failed to load award categories from backend:', err);
      }
    };
    fetchCategories();
  }, []);

  const fetchAllSessionKaizens = async (currentSessionId: number) => {
    try {
      const res = await authFetch(`/api/v1/cft/sessions/${currentSessionId}/kaizens/`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setAllSessionKaizens(json.data.filter(isFinalSubmittedKaizen).map(mapSessionKaizen));
      }
    } catch (err) {
      console.error('Error fetching all session kaizens:', err);
    }
  };

  useEffect(() => {
    const fetchSessionData = async () => {
      try {
        const res = await authFetch('/api/v1/cft/sessions/get-or-create/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            month: selectedMonth,
            year: parseInt(selectedYear) || 2026,
            openedByName: 'CFT Committee Lead',
          }),
        });
        const json = await res.json();
        if (json.success && json.data) {
          const d = json.data;
          setSessionId(d.id);

          if (d.members && d.members.length > 0) {
            setCftMembers(
              d.members.map((m: any) => ({
                id: String(m.id),
                name: m.name,
                role: m.role,
                department: m.department,
              }))
            );
          }

          if (d.presentIds && Array.isArray(d.presentIds) && d.presentIds.length > 0) {
            setPresentMemberIds(d.presentIds.map((id: any) => String(id)));
          } else if (d.members && d.members.length > 0) {
            setPresentMemberIds((prev) => (prev.length === 0 ? d.members.map((m: any) => String(m.id)) : prev));
          }

          if (d.categoryOverrides) setCategoryOverrides(d.categoryOverrides);

          if (d.allRatings && Array.isArray(d.allRatings)) {
            const rMap: Record<string, Record<string, number>> = {};
            d.allRatings.forEach((r: any) => {
              const mId = String(r.member);
              const kId = String(r.kaizen);
              if (!rMap[mId]) rMap[mId] = {};
              rMap[mId][kId] = r.stars;
            });
            setRatings(rMap);
          }

          fetchAllSessionKaizens(d.id);
        }
      } catch (err) {
        console.error('Error fetching CFT session data from backend:', err);
      }
    };
    fetchSessionData();
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (!sessionId) return;
    const fetchWinners = async () => {
      try {
        const res = await authFetch(`/api/v1/cft/sessions/${sessionId}/winners/`);
        const json = await res.json();
        if (json.success && json.data?.categories) setSessionWinners(json.data.categories);
      } catch (err) {
        console.error('Failed to load session winners:', err);
      }
    };
    fetchWinners();
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    const fetchFilteredKaizens = async () => {
      setIsKaizensLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.append('search', searchQuery.trim());
        if (categoryFilter !== 'All') params.append('category', categoryFilter);
        if (benefitFilter !== 'All') params.append('benefit', benefitFilter);
        const qStr = params.toString() ? `?${params.toString()}` : '';
        const res = await authFetch(`/api/v1/cft/sessions/${sessionId}/kaizens/${qStr}`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setServerKaizens(json.data.filter(isFinalSubmittedKaizen).map(mapSessionKaizen));
        }
      } catch (err) {
        console.error('Error fetching filtered eligible kaizens:', err);
      } finally {
        setIsKaizensLoading(false);
      }
    };
    fetchFilteredKaizens();
  }, [sessionId, searchQuery, categoryFilter, benefitFilter]);

  const closedKaizensForMonth = (allSessionKaizens !== null ? allSessionKaizens : kaizens).filter((k) => {
    if (!isFinalSubmittedKaizen(k)) return false;
    const isAll = selectedMonth === 'All' || selectedMonth === 'All Months';
    return isAll || Boolean(k.month && k.month.toLowerCase().includes(selectedMonth.toLowerCase()));
  });

  const fallbackFilteredKaizens = closedKaizensForMonth.filter((k) => {
    const cat = resolveKaizenCategory(k, categoryOverrides);
    if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
    if (benefitFilter !== 'All') {
      const key = benefitFilter.toLowerCase() as 'p' | 'q' | 'c' | 'd' | 's' | 'm';
      if (!k.benefits?.[key]) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        k.srNo.toLowerCase().includes(q) ||
        k.title.toLowerCase().includes(q) ||
        (k.ideaBy || '').toLowerCase().includes(q) ||
        (k.location || '').toLowerCase().includes(q) ||
        (k.area || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const displayTableKaizens = (serverKaizens !== null ? serverKaizens : fallbackFilteredKaizens).filter(isFinalSubmittedKaizen);

  const getCumulativeScore = (kaizenId: string) => {
    let totalScore = 0;
    let votesCount = 0;
    presentMemberIds.forEach((memberId) => {
      const rating = ratings[memberId]?.[kaizenId];
      if (rating && rating > 0) {
        totalScore += rating;
        votesCount += 1;
      }
    });
    return { totalScore, votesCount };
  };

  const toggleAttendance = async (memberId: string) => {
    let newPresentIds: string[];
    if (presentMemberIds.includes(memberId)) {
      if (presentMemberIds.length === 1) {
        showToast('At least one committee member must remain present to score Kaizens.', 'info');
        return;
      }
      newPresentIds = presentMemberIds.filter((id) => id !== memberId);
    } else {
      newPresentIds = [...presentMemberIds, memberId];
    }
    setPresentMemberIds(newPresentIds);

    if (sessionId) {
      try {
        await authFetch(`/api/v1/cft/sessions/${sessionId}/update-attendance/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ present_member_ids: newPresentIds.map(Number).filter((n) => !isNaN(n)) }),
        });
      } catch (err) {
        console.error('Failed to update attendance on server:', err);
      }
    }
  };

  const handleRateKaizen = async (memberId: string, kaizenId: string, ratingValue: number) => {
    setRatings((prev) => ({
      ...prev,
      [memberId]: { ...(prev[memberId] || {}), [kaizenId]: ratingValue },
    }));

    if (sessionId) {
      try {
        await authFetch(`/api/v1/cft/sessions/${sessionId}/submit-ratings/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ member_id: Number(memberId), ratings: { [kaizenId]: ratingValue } }),
        });
        const calcRes = await authFetch(`/api/v1/cft/sessions/${sessionId}/calculate-winners/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
        const calcJson = await calcRes.json();
        if (calcJson.success && calcJson.data?.categories) setSessionWinners(calcJson.data.categories);
      } catch (err) {
        console.error('Failed to persist star rating or recalculate winners:', err);
      }
    }
  };

  const handleAddMemberInline = async (payload: { name: string; role: string; department: string }) => {
    try {
      const res = await authFetch('/api/v1/cft/members/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success && json.data) {
        const newMember: CftMember = {
          id: String(json.data.id),
          name: json.data.name,
          role: json.data.role,
          department: json.data.department,
        };
        setCftMembers((prev) => [...prev, newMember]);
        const updatedPresent = [...presentMemberIds, newMember.id];
        setPresentMemberIds(updatedPresent);

        if (sessionId) {
          await authFetch(`/api/v1/cft/sessions/${sessionId}/update-attendance/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ present_member_ids: updatedPresent.map(Number).filter((n) => !isNaN(n)) }),
          });
        }
        showToast(`${newMember.name} added to the CFT committee and marked present.`, 'ok');
        return true;
      }
      showToast(`Could not add member: ${json.detail || 'Check the details and try again.'}`, 'danger');
      return false;
    } catch (err) {
      console.error('Failed to create member on backend:', err);
      showToast('Could not connect to the backend to save this member. Check your network and try again.', 'danger');
      return false;
    }
  };

  const handleCategoryOverrideChange = async (kaizenId: string, newCat: CategoryKey) => {
    const updated = { ...categoryOverrides, [kaizenId]: newCat };
    setCategoryOverrides(updated);
    if (sessionId) {
      try {
        await authFetch(`/api/v1/cft/sessions/${sessionId}/update-overrides/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category_overrides: updated }),
        });
        fetchAllSessionKaizens(sessionId);
        const calcRes = await authFetch(`/api/v1/cft/sessions/${sessionId}/calculate-winners/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
        const calcJson = await calcRes.json();
        if (calcJson.success && calcJson.data?.categories) setSessionWinners(calcJson.data.categories);
      } catch (err) {
        console.error('Failed to persist category override or recalculate:', err);
      }
    }
  };

  const handlePrintCertificate = async () => {
    if (!certificate) return;
    setIsPrintingCert(true);
    const safeWinner = (certificate.winnerName || 'Winner').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeMonth = (certificate.month || 'Month').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeYear = (certificate.year || '').replace(/[^a-zA-Z0-9_-]/g, '_');
    await downloadElementAsPdf('cft-certificate-document', {
      filename: `Certificate_Excellence_${safeWinner}_${safeMonth}_${safeYear}.pdf`,
      orientation: 'landscape',
      format: 'a4',
      scale: 2,
    });
    setIsPrintingCert(false);
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <PageHeader
        title="CFT monthly awards"
        description="Evaluate submitted Kaizens with present committee members and record monthly department winners."
        actions={
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print minutes
          </Button>
        }
      />

      {notice && (
        <Banner
          tone={notice.tone}
          action={
            <Button variant="ghost" size="sm" onClick={() => setNotice(null)}>
              Dismiss
            </Button>
          }
        >
          {notice.message}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-stretch">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="Evaluated Kaizens" value={closedKaizensForMonth.length} hint={`${selectedMonth} ${selectedYear}`} />
          <Stat
            label="Committee present"
            value={`${presentMemberIds.length} / ${cftMembers.length}`}
            tone={presentMemberIds.length > 0 ? 'ok' : 'warn'}
          />
          <Stat label="Award categories" value={categories.length} hint="Minifactories and departments" />
          <Stat label="Scoring scale" value="1 to 5" hint="Stars per reviewer" />
        </div>

        <Card className="flex flex-wrap items-end gap-3">
          <Field label="Evaluation month" className="w-40">
            <Select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
          </Field>
          <Field label="Year" className="w-28">
            <Select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
              {AVAILABLE_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </Field>
        </Card>
      </div>

      <CftAttendanceCard
        cftMembers={cftMembers}
        presentMemberIds={presentMemberIds}
        isMembersLoading={isMembersLoading}
        onToggleAttendance={toggleAttendance}
        onAddMember={handleAddMemberInline}
      />

      <CftScoringTable
        kaizens={displayTableKaizens}
        categories={categories}
        cftMembers={cftMembers}
        presentMemberIds={presentMemberIds}
        ratings={ratings}
        categoryOverrides={categoryOverrides}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        searchQuery={searchQuery}
        categoryFilter={categoryFilter}
        benefitFilter={benefitFilter}
        isLoading={isKaizensLoading}
        onSearchChange={setSearchQuery}
        onCategoryFilterChange={setCategoryFilter}
        onBenefitFilterChange={setBenefitFilter}
        onClearFilters={() => {
          setSearchQuery('');
          setCategoryFilter('All');
          setBenefitFilter('All');
        }}
        onCategoryOverrideChange={handleCategoryOverrideChange}
        onRateKaizen={handleRateKaizen}
        onInspectKaizen={setInspectKaizen}
        resolveCategory={(k) => resolveKaizenCategory(k, categoryOverrides)}
        getCumulativeScore={getCumulativeScore}
      />

      <CftWinnersTable
        categories={categories}
        sessionWinners={sessionWinners}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onOpenCertificate={setCertificate}
      />

      <CertificateDialog
        certificate={certificate}
        cftMembers={cftMembers}
        isPrinting={isPrintingCert}
        onPrint={handlePrintCertificate}
        onClose={() => setCertificate(null)}
      />

      <InspectKaizenDialog kaizen={inspectKaizen} onClose={() => setInspectKaizen(null)} />
    </div>
  );
}

