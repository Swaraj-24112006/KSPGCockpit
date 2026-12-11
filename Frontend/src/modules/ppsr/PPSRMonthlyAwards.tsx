import React, { useState, useEffect } from 'react';
import { PpsrReport } from '../../types';
import { authFetch } from '../../lib/auth';
import { Trophy, CheckCircle2, Users, Calendar, Plus } from 'lucide-react';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import { Badge, Button, Card, EmptyState, Field, Input, Select, Spinner, Stat } from '../../ui';
import { cx } from '../../lib/cx';
import {
  AVAILABLE_MONTHS,
  AVAILABLE_YEARS,
  PPSR_CATEGORY_CONFIGS,
  PpsrCategoryKey,
  PpsrCertificateModalData,
  PpsrCftMember,
} from './components/awards/ppsrAwardsTypes';
import { PpsrAwardsMatrixSection } from './components/awards/PpsrAwardsMatrixSection';
import { PpsrAwardsModals } from './components/awards/PpsrAwardsModals';

export { PPSR_CATEGORY_CONFIGS };
export type { PpsrCftMember, PpsrCategoryKey };

interface PpsrMonthlyAwardsProps {
  ppsrReports: PpsrReport[];
  onUpdatePpsrReport?: (id: string, updatedFields: Partial<PpsrReport>) => void;
}

export default function PpsrMonthlyAwards({
  ppsrReports = [],
}: PpsrMonthlyAwardsProps) {
  const [selectedMonth, setSelectedMonth] = useState('July');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [showInlineAddForm, setShowInlineAddForm] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [newMemberDept, setNewMemberDept] = useState('Quality');

  const [cftMembers, setCftMembers] = useState<PpsrCftMember[]>([]);
  const [presentMemberIds, setPresentMemberIds] = useState<string[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState<boolean>(true);
  const [ratings, setRatings] = useState<Record<string, Record<string, number>>>({});

  useEffect(() => {
    const fetchDbMembers = async () => {
      setIsMembersLoading(true);
      try {
        const res = await authFetch('/api/v1/cft/members/');
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const dbMembers: PpsrCftMember[] = json.data.map((m: any) => ({
            id: String(m.id),
            name: m.name,
            role: m.role,
            department: m.department,
          }));
          setCftMembers(dbMembers);
          setPresentMemberIds(dbMembers.map(m => m.id));
        }
      } catch (err) {
        console.error('Failed to load active CFT members for PPSR:', err);
      } finally {
        setIsMembersLoading(false);
      }
    };
    fetchDbMembers();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [inspectPpsr, setInspectPpsr] = useState<PpsrReport | null>(null);
  const [showCertificateModal, setShowCertificateModal] = useState<PpsrCertificateModalData | null>(null);
  const [isPrintingCert, setIsPrintingCert] = useState(false);

  const handlePrintCertificate = async () => {
    if (!showCertificateModal) return;
    setIsPrintingCert(true);
    const safeWinner = (showCertificateModal.winnerName || 'Winner').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeMonth = (showCertificateModal.month || 'Month').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeYear = (showCertificateModal.year || '').replace(/[^a-zA-Z0-9_-]/g, '_');
    await downloadElementAsPdf('ppsr-certificate-document', {
      filename: `PPSR_Certificate_Excellence_${safeWinner}_${safeMonth}_${safeYear}.pdf`,
      orientation: 'landscape',
      format: 'a4',
      scale: 2
    });
    setIsPrintingCert(false);
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredPpsrs = ppsrReports.filter(p => {
    const s = (p.status || '').toLowerCase();
    if (s === 'draft' || s === 'save draft') return false;
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = (p.ppsrNo || p.id || '').toLowerCase().includes(q);
      const matchTitle = (p.title || '').toLowerCase().includes(q);
      const matchLead = (p.leadOwner || '').toLowerCase().includes(q);
      const matchLine = (p.lineStation || '').toLowerCase().includes(q);
      const matchProd = (p.productComponent || '').toLowerCase().includes(q);
      if (!matchId && !matchTitle && !matchLead && !matchLine && !matchProd) return false;
    }
    return true;
  });

  const getCumulativeScore = (ppsrId: string) => {
    let totalScore = 0;
    let votesCount = 0;
    presentMemberIds.forEach(memberId => {
      const rating = ratings[memberId]?.[ppsrId];
      if (rating && rating > 0) {
        totalScore += rating;
        votesCount += 1;
      }
    });
    return { totalScore, votesCount };
  };

  const toggleAttendance = (memberId: string) => {
    if (presentMemberIds.includes(memberId)) {
      if (presentMemberIds.length === 1) {
        showToast('At least 1 CFT member must be present for evaluation.');
        return;
      }
      setPresentMemberIds(presentMemberIds.filter(id => id !== memberId));
    } else {
      setPresentMemberIds([...presentMemberIds, memberId]);
    }
  };

  const handleRatePpsr = (memberId: string, ppsrId: string, ratingValue: number) => {
    setRatings(prev => ({
      ...prev,
      [memberId]: {
        ...(prev[memberId] || {}),
        [ppsrId]: ratingValue
      }
    }));
  };

  const handleAddMemberInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;

    try {
      const res = await authFetch('/api/v1/cft/members/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMemberName.trim(),
          role: newMemberRole.trim() || 'CFT Evaluator',
          department: newMemberDept
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        const newMember: PpsrCftMember = {
          id: String(json.data.id),
          name: json.data.name,
          role: json.data.role,
          department: json.data.department
        };
        setCftMembers(prev => [...prev, newMember]);
        setPresentMemberIds(prev => [...prev, newMember.id]);
        setNewMemberName('');
        setNewMemberRole('');
        setShowInlineAddForm(false);
        showToast(`Added ${newMember.name} to PPSR CFT Committee.`);
        return;
      }
    } catch (err) {
      console.error('Failed to save CFT member to DB:', err);
    }

    const fallbackMember: PpsrCftMember = {
      id: `cft-${Date.now()}`,
      name: newMemberName.trim(),
      role: newMemberRole.trim() || 'CFT Evaluator',
      department: newMemberDept
    };
    setCftMembers(prev => [...prev, fallbackMember]);
    setPresentMemberIds(prev => [...prev, fallbackMember.id]);
    setNewMemberName('');
    setNewMemberRole('');
    setShowInlineAddForm(false);
    showToast(`Added ${fallbackMember.name} to PPSR CFT Steering Committee.`);
  };

  const verifiedRedXCount = filteredPpsrs.filter(
    p => p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.some(c => c.isDefective)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-6 text-ink" id="ppsr-cft-awards-root">
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-surface text-ink border border-line border-l-4 border-l-ok px-4 py-3 rounded-lg shadow-overlay flex items-center gap-2 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <Card className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-brand-tint text-brand-ink rounded-md">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="info">PPSR quality excellence</Badge>
                <span className="text-xs text-ink-muted hidden sm:inline">
                  CFT steering committee evaluation
                </span>
              </div>
              <h2 className="text-lg font-semibold text-ink mt-0.5">
                Monthly best PPSR awards &amp; CFT scoring matrix
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-sunken/50 p-2 rounded-lg border border-line self-start lg:self-auto">
            <Calendar className="w-4 h-4 text-ink-muted shrink-0" />
            <span className="text-xs font-medium text-ink-muted">Period:</span>
            <div className="w-32">
              <Select
                aria-label="Select award month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {AVAILABLE_MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
              </Select>
            </div>
            <div className="w-24">
              <Select
                aria-label="Select award year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {AVAILABLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </Select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-line">
          <Stat label="Evaluated PPSRs" value={`${filteredPpsrs.length} projects`} />
          <Stat label="CFT reviewers present" value={`${presentMemberIds.length} of ${cftMembers.length}`} tone="ok" />
          <Stat label="Red X identified" value={`${verifiedRedXCount} verified`} tone="neutral" />
          <Stat label="Award categories" value="7 titles" />
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-ink">
              PPSR CFT committee attendance ({presentMemberIds.length}/{cftMembers.length} present)
            </h3>
          </div>

          <Button
            size="sm"
            variant="primary"
            icon={Plus}
            onClick={() => setShowInlineAddForm(!showInlineAddForm)}
          >
            Add member
          </Button>
        </div>

        {showInlineAddForm && (
          <Card className="bg-brand-tint/40 border-brand/30">
            <form onSubmit={handleAddMemberInline} className="space-y-3">
              <span className="text-xs font-semibold text-ink block">
                Add new reviewer to PPSR steering committee
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Reviewer name" required>
                  <Input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Ramesh Deshpande"
                    required
                  />
                </Field>
                <Field label="Designation / role">
                  <Input
                    type="text"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    placeholder="e.g. Plant head"
                  />
                </Field>
                <Field label="Department">
                  <Select
                    value={newMemberDept}
                    onChange={(e) => setNewMemberDept(e.target.value)}
                  >
                    <option value="Quality">Quality Assurance</option>
                    <option value="Engineering">Process Engineering</option>
                    <option value="Operations">Operations / Production</option>
                    <option value="Maintenance">Plant Maintenance</option>
                    <option value="Machining">Machining Shop</option>
                  </Select>
                </Field>
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setShowInlineAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="primary">
                  Save &amp; mark present
                </Button>
              </div>
            </form>
          </Card>
        )}

        {isMembersLoading ? (
          <div className="flex items-center gap-2 py-3 text-xs text-ink-muted">
            <Spinner size="sm" />
            <span>Loading CFT committee members...</span>
          </div>
        ) : cftMembers.length === 0 ? (
          <EmptyState
            title="No committee members found"
            body='Click "Add member" to add a reviewer to the steering committee.'
          />
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {cftMembers.map((m) => {
              const isPresent = presentMemberIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleAttendance(m.id)}
                  className={cx(
                    'px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer border',
                    isPresent
                      ? 'bg-ok-tint text-ok-ink border-ok/40'
                      : 'bg-sunken text-ink-muted border-line line-through opacity-75'
                  )}
                >
                  <span className={cx('w-2 h-2 rounded-full', isPresent ? 'bg-ok' : 'bg-ink-faint')} />
                  <span>{m.name}</span>
                  <span className="text-xs opacity-75">({m.role})</span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <PpsrAwardsMatrixSection
        cftMembers={cftMembers}
        presentMemberIds={presentMemberIds}
        filteredPpsrs={filteredPpsrs}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        ratings={ratings}
        handleRatePpsr={handleRatePpsr}
        getCumulativeScore={getCumulativeScore}
        setInspectPpsr={setInspectPpsr}
        setShowCertificateModal={setShowCertificateModal}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
      />

      <PpsrAwardsModals
        showCertificateModal={showCertificateModal}
        setShowCertificateModal={setShowCertificateModal}
        isPrintingCert={isPrintingCert}
        handlePrintCertificate={handlePrintCertificate}
        cftMembers={cftMembers}
        inspectPpsr={inspectPpsr}
        setInspectPpsr={setInspectPpsr}
      />
    </div>
  );
}
