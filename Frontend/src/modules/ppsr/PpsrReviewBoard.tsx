import React, { useState, useEffect } from 'react';
import { PpsrReport, PpsrMeetingLog } from '../../types';
import {
  FileText,
  X,
  Compass,
  Users,
  Search,
  LayoutList,
  History
} from 'lucide-react';
import PpsrPresentationMode from './PpsrPresentationMode';
import { formatIndianRupees } from '../../lib/format';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import { Badge, Button, Card, EmptyState, Input, Select } from '../../ui';
import { PpsrReviewTable } from './components/review/PpsrReviewTable';
import { PpsrReviewA3View } from './components/review/PpsrReviewA3View';
import { PpsrReviewMeetingLog, PpsrReviewAddMeetingModal } from './components/review/PpsrReviewMeetingLog';
import { PpsrReviewAuditModal } from './components/review/PpsrReviewAuditModal';

interface PpsrReviewBoardProps {
  reports: PpsrReport[];
  onUpdateReport: (id: string, updatedFields: Partial<PpsrReport>) => void;
  onInspectReport?: (report: PpsrReport) => void;
  meetings?: PpsrMeetingLog[];
  onAddMeeting?: (data: Partial<PpsrMeetingLog>) => void;
}

export default function PpsrReviewBoard({
  reports,
  onUpdateReport,
  onInspectReport,
  meetings = [],
  onAddMeeting
}: PpsrReviewBoardProps) {
  const [viewMode, setViewMode] = useState<'table' | 'a3' | 'meeting-log'>('table');
  const [selectedId, setSelectedId] = useState<string>('');
  const [presentingReport, setPresentingReport] = useState<PpsrReport | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterPlant, setFilterPlant] = useState<string>('All');
  const [filterWeek, setFilterWeek] = useState<string>('All');
  const [filterDecision, setFilterDecision] = useState<string>('All');
  const [filterStdStatus] = useState<string>('All');

  const [isPendingCollapsed, setIsPendingCollapsed] = useState(false);
  const [isReviewedCollapsed, setIsReviewedCollapsed] = useState(false);

  const [reviewModalReport, setReviewModalReport] = useState<PpsrReport | null>(null);
  const [committeeDecision, setCommitteeDecision] = useState<'Approved' | 'In Review' | 'Re-work Needed' | 'In-Progress'>('Approved');
  const [status, setStatus] = useState<'Open' | 'In-Progress' | 'Closed'>('In-Progress');
  const [jiraNumber, setJiraNumber] = useState('');
  const [week, setWeek] = useState('');
  const [coach, setCoach] = useState('');
  const [cft, setCft] = useState('');
  const [stdStatusMF, setStdStatusMF] = useState<'Pending' | 'Completed' | 'N/A'>('Pending');
  const [stdDate, setStdDate] = useState('');
  const [responsibility, setResponsibility] = useState('');
  const [ppsrEndDate, setPpsrEndDate] = useState('');
  const [prodQtyBefore, setProdQtyBefore] = useState<number>(0);
  const [rejectedQtyBefore, setRejectedQtyBefore] = useState<number>(0);
  const [prodQtyAfter, setProdQtyAfter] = useState<number>(0);
  const [rejectedQtyAfter, setRejectedQtyAfter] = useState<number>(0);
  const [custDemandQtyMonth, setCustDemandQtyMonth] = useState<number>(0);
  const [custDemandQtyAnnum, setCustDemandQtyAnnum] = useState<number>(0);
  const [perSetRejectionCost, setPerSetRejectionCost] = useState<number>(0);
  const [remarks, setRemarks] = useState('');
  const [effectivityText, setEffectivityText] = useState('');
  const [steeringCommitteeSign, setSteeringCommitteeSign] = useState('Rajesh Patil (Steering Committee)');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showAddMeeting, setShowAddMeeting] = useState(false);
  const [mtgDate, setMtgDate] = useState(new Date().toISOString().split('T')[0]);
  const [mtgChairperson, setMtgChairperson] = useState('Amit Mehta (Plant Quality Head)');
  const [mtgAttendees, setMtgAttendees] = useState('Rajesh Patil, Sunita Rao, Arjun Mehra, Vijay D.');
  const [mtgKeyDiscussionPoints, setMtgKeyDiscussionPoints] = useState('');
  const [mtgSelectedPpsrIds, setMtgSelectedPpsrIds] = useState<string[]>([]);
  const [mtgNextReviewDate, setMtgNextReviewDate] = useState('');
  const [, setIsPdfExporting] = useState(false);

  const selectedReport = reports.find(r => r.id === selectedId) || reports[0];

  useEffect(() => {
    if (selectedReport && !selectedId) {
      setSelectedId(selectedReport.id);
    }
  }, [selectedReport, selectedId]);

  const uniquePlants = Array.from(new Set(reports.map(r => r.plant).filter(Boolean)));
  const uniqueWeeks = Array.from(new Set(reports.map(r => r.week).filter(Boolean)));

  const filteredReports = reports.filter(r => {
    const matchesSearch = searchQuery === '' ||
      r.ppsrNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.leadOwner || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.projectLeader || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.plant || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.lineStation || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.jiraNumber || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === 'All' || r.status === filterStatus;
    const matchesPlant = filterPlant === 'All' || r.plant === filterPlant;
    const matchesWeek = filterWeek === 'All' || r.week === filterWeek;
    const matchesDecision = filterDecision === 'All' || r.committeeDecision === filterDecision;
    const matchesStdStatus = filterStdStatus === 'All' || r.stdStatusMF === filterStdStatus;

    return matchesSearch && matchesStatus && matchesPlant && matchesWeek && matchesDecision && matchesStdStatus;
  });

  const pendingList = reports.filter(r => r.status === 'Open' || r.committeeDecision === 'In Review' || !r.committeeDecision);
  const inProgressList = reports.filter(r => r.status === 'In-Progress');
  const closedList = reports.filter(r => r.status === 'Closed');

  const totalMonthlySavings = reports.reduce((acc, r) => acc + (Number(r.costSavePerMonth) || 0), 0);

  const openReviewModal = (r: PpsrReport) => {
    setReviewModalReport(r);
    setCommitteeDecision((r.committeeDecision as any) || 'Approved');
    setStatus(r.status || 'In-Progress');
    setJiraNumber(r.jiraNumber || '');
    setWeek(r.week || 'WK-28');
    setCoach(r.coach || 'Amit Mehta');
    setCft(r.cft || 'Assembly CFT');
    setStdStatusMF((r.stdStatusMF as any) || 'Pending');
    setStdDate(r.stdDate || '');
    setResponsibility(r.responsibility || r.leadOwner || '');
    setPpsrEndDate(r.ppsrEndDate || '');
    setProdQtyBefore(r.prodQtyBefore ?? 1000);
    setRejectedQtyBefore(r.rejectedQtyBefore ?? 45);
    setProdQtyAfter(r.prodQtyAfter ?? 1000);
    setRejectedQtyAfter(r.rejectedQtyAfter ?? 2);
    setCustDemandQtyMonth(r.custDemandQtyMonth ?? 5000);
    setCustDemandQtyAnnum(r.custDemandQtyAnnum ?? 60000);
    setPerSetRejectionCost(r.perSetRejectionCost ?? 240);
    setRemarks(r.remarks || '');
    setEffectivityText(r.effectivityText || 'Defects eliminated with zero recurring failures verified over 30 shifts.');
    setSteeringCommitteeSign(r.completionSignatures?.steeringCommittee || r.steeringCommitteeSign || 'Rajesh Patil (Steering Committee)');
    setSuccessMessage(null);
  };

  const calcPctBefore = prodQtyBefore > 0 ? Number(((rejectedQtyBefore / prodQtyBefore) * 100).toFixed(2)) : 0;
  const calcPctAfter = prodQtyAfter > 0 ? Number(((rejectedQtyAfter / prodQtyAfter) * 100).toFixed(2)) : 0;
  const calcQtyMonthBefore = Math.round((custDemandQtyMonth * calcPctBefore) / 100);
  const calcQtyMonthAfter = Math.round((custDemandQtyMonth * calcPctAfter) / 100);
  const calcQtyMonthSaved = Math.max(0, calcQtyMonthBefore - calcQtyMonthAfter);
  const calcCostSaveMonth = Math.round(calcQtyMonthSaved * perSetRejectionCost);
  const calcCostSaveAnnum = calcCostSaveMonth * 12;

  const handleSaveReviewModal = () => {
    if (!reviewModalReport) return;

    const alreadyClosed = reviewModalReport.status === 'Closed' && Boolean(reviewModalReport.closingDate);
    let targetStatus: 'Open' | 'In-Progress' | 'Closed' = 'In-Progress';
    if (committeeDecision === 'Approved') {
      targetStatus = alreadyClosed ? 'Closed' : 'In-Progress';
    } else if (committeeDecision === 'Re-work Needed' || committeeDecision === 'In Review' || committeeDecision === 'In-Progress') {
      targetStatus = 'In-Progress';
    } else {
      targetStatus = status;
    }

    const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    onUpdateReport(reviewModalReport.id, {
      status: targetStatus,
      committeeDecision: (committeeDecision === 'In-Progress' ? 'In Review' : committeeDecision) as any,
      committeeDecisionDate: localToday,
      ...(targetStatus === 'Closed' && reviewModalReport.closingDate
        ? { closingDate: reviewModalReport.closingDate }
        : { closingDate: '' }),
      steeringCommitteeSign,
      jiraNumber,
      week,
      coach,
      cft,
      stdStatusMF,
      stdDate,
      responsibility,
      ppsrEndDate,
      prodQtyBefore,
      rejectedQtyBefore,
      pctBefore: calcPctBefore,
      prodQtyAfter,
      rejectedQtyAfter,
      pctAfter: calcPctAfter,
      custDemandQtyMonth,
      custDemandQtyAnnum,
      qtyMonthBeforeRejPct: calcQtyMonthBefore,
      qtyMonthAfterRejPct: calcQtyMonthAfter,
      qtyMonthSavedRejPct: calcQtyMonthSaved,
      perSetRejectionCost,
      costSavePerMonth: calcCostSaveMonth,
      costSavePerAnnum: calcCostSaveAnnum,
      remarks,
      effectivityText,
      completionSignatures: {
        projectLeader: reviewModalReport.leadOwner || 'Project Leader',
        steeringCommittee: steeringCommitteeSign,
        completedOn: new Date().toISOString().split('T')[0]
      }
    });

    setSuccessMessage(
      committeeDecision === 'Approved' && targetStatus !== 'Closed'
        ? `Committee approval logged for PPSR ${reviewModalReport.ppsrNo}. Forwarded to Coordinator Final Closure tab to enter the closing date.`
        : `Steering Committee decision logged for PPSR ${reviewModalReport.ppsrNo}.`
    );
    setTimeout(() => {
      setSuccessMessage(null);
      setReviewModalReport(null);
    }, 1200);
  };

  const handleSaveMeetingMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMeeting) return;
    onAddMeeting({
      meetingDate: mtgDate,
      chairperson: mtgChairperson,
      attendees: mtgAttendees,
      keyDiscussionPoints: mtgKeyDiscussionPoints,
      discussedPpsrIds: mtgSelectedPpsrIds,
      nextReviewDate: mtgNextReviewDate
    });
    setShowAddMeeting(false);
    setMtgKeyDiscussionPoints('');
    setMtgSelectedPpsrIds([]);
  };

  const handleDownloadPdf = async () => {
    if (!selectedReport) return;
    setIsPdfExporting(true);
    await downloadElementAsPdf('ppsr-a3-paper-document', {
      filename: `PPSR_Sheet_${selectedReport.ppsrNo}.pdf`,
      orientation: 'landscape',
      format: 'a3'
    });
    setIsPdfExporting(false);
  };
  void handleDownloadPdf;

  if (reports.length === 0) {
    return (
      <Card padding="md" className="max-w-2xl mx-auto my-8">
        <EmptyState
          title="No PPSR tickets logged"
          body='Switch to "Initiate New PPSR" to log the first problem report for review.'
        />
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info" dot>
            <Users className="w-3.5 h-3.5" />
            <span>Committee review</span>
          </Badge>
          <span className="text-xs text-ink-muted tabular-nums">
            Logged: <strong className="font-semibold text-ink">{reports.length}</strong>
          </span>
          <Badge tone="ok" className="tabular-nums">
            Savings/mo: {formatIndianRupees(totalMonthlySavings)}
          </Badge>
          <Badge tone="warn" className="tabular-nums">
            {pendingList.length} pending review
          </Badge>
          <Badge tone="neutral" className="tabular-nums">
            {reports.filter(r => r.committeeDecision === 'Approved' && r.status !== 'Closed').length} awaiting closure
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="bg-sunken p-0.5 rounded-lg border border-line flex items-center gap-0.5">
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'table' ? 'primary' : 'ghost'}
              icon={LayoutList}
              onClick={() => setViewMode('table')}
            >
              Tabular
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'a3' ? 'primary' : 'ghost'}
              icon={FileText}
              onClick={() => setViewMode('a3')}
            >
              A3 paper
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'meeting-log' ? 'primary' : 'ghost'}
              icon={History}
              onClick={() => setViewMode('meeting-log')}
            >
              Minutes
            </Button>
          </div>

          {selectedReport && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              icon={Compass}
              onClick={() => setPresentingReport(selectedReport)}
            >
              Present mode
            </Button>
          )}
        </div>
      </Card>

      <Card padding="md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PPSR no, title, plant, JIRA, or leader..."
              className="pl-9 pr-8"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink p-0.5"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-auto"
              aria-label="Filter by status"
            >
              <option value="All">All statuses ({reports.length})</option>
              <option value="Open">Open ({reports.filter(r => r.status === 'Open').length})</option>
              <option value="In-Progress">In-progress ({inProgressList.length})</option>
              <option value="Closed">Closed ({closedList.length})</option>
            </Select>

            <Select
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="w-auto"
              aria-label="Filter by plant"
            >
              <option value="All">All plants</option>
              {uniquePlants.map(p => <option key={p} value={p}>{p}</option>)}
            </Select>

            <Select
              value={filterWeek}
              onChange={(e) => setFilterWeek(e.target.value)}
              className="w-auto"
              aria-label="Filter by week"
            >
              <option value="All">All weeks</option>
              {uniqueWeeks.map(w => <option key={w} value={w}>{w}</option>)}
            </Select>

            <Select
              value={filterDecision}
              onChange={(e) => setFilterDecision(e.target.value)}
              className="w-auto"
              aria-label="Filter by committee decision"
            >
              <option value="All">All decisions</option>
              <option value="Approved">Approved</option>
              <option value="In Review">In review</option>
              <option value="Re-work Needed">Re-work needed</option>
            </Select>
          </div>
        </div>
      </Card>

      {viewMode === 'table' && (
        <PpsrReviewTable
          reportsCount={reports.length}
          filteredReports={filteredReports}
          openReviewModal={openReviewModal}
          setPresentingReport={setPresentingReport}
          onSelectA3={(id) => {
            setSelectedId(id);
            setViewMode('a3');
          }}
        />
      )}

      {viewMode === 'a3' && selectedReport && (
        <PpsrReviewA3View
          reportsCount={reports.length}
          selectedReport={selectedReport}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          pendingList={pendingList}
          closedList={closedList}
          isPendingCollapsed={isPendingCollapsed}
          setIsPendingCollapsed={setIsPendingCollapsed}
          isReviewedCollapsed={isReviewedCollapsed}
          setIsReviewedCollapsed={setIsReviewedCollapsed}
          setPresentingReport={setPresentingReport}
          openReviewModal={openReviewModal}
          onInspectReport={onInspectReport}
        />
      )}

      {viewMode === 'meeting-log' && (
        <PpsrReviewMeetingLog
          meetings={meetings}
          reports={reports}
          setShowAddMeeting={setShowAddMeeting}
        />
      )}

      {reviewModalReport && (
        <PpsrReviewAuditModal
          reviewModalReport={reviewModalReport}
          onClose={() => setReviewModalReport(null)}
          committeeDecision={committeeDecision}
          setCommitteeDecision={setCommitteeDecision}
          stdStatusMF={stdStatusMF}
          setStdStatusMF={setStdStatusMF}
          ppsrEndDate={ppsrEndDate}
          setPpsrEndDate={setPpsrEndDate}
          stdDate={stdDate}
          setStdDate={setStdDate}
          jiraNumber={jiraNumber}
          setJiraNumber={setJiraNumber}
          week={week}
          setWeek={setWeek}
          coach={coach}
          setCoach={setCoach}
          cft={cft}
          setCft={setCft}
          prodQtyBefore={prodQtyBefore}
          setProdQtyBefore={setProdQtyBefore}
          rejectedQtyBefore={rejectedQtyBefore}
          setRejectedQtyBefore={setRejectedQtyBefore}
          prodQtyAfter={prodQtyAfter}
          setProdQtyAfter={setProdQtyAfter}
          rejectedQtyAfter={rejectedQtyAfter}
          setRejectedQtyAfter={setRejectedQtyAfter}
          custDemandQtyMonth={custDemandQtyMonth}
          setCustDemandQtyMonth={setCustDemandQtyMonth}
          perSetRejectionCost={perSetRejectionCost}
          setPerSetRejectionCost={setPerSetRejectionCost}
          calcCostSaveMonth={calcCostSaveMonth}
          steeringCommitteeSign={steeringCommitteeSign}
          setSteeringCommitteeSign={setSteeringCommitteeSign}
          remarks={remarks}
          setRemarks={setRemarks}
          successMessage={successMessage}
          handleSaveReviewModal={handleSaveReviewModal}
        />
      )}

      {showAddMeeting && (
        <PpsrReviewAddMeetingModal
          reports={reports}
          mtgDate={mtgDate}
          setMtgDate={setMtgDate}
          mtgNextReviewDate={mtgNextReviewDate}
          setMtgNextReviewDate={setMtgNextReviewDate}
          mtgChairperson={mtgChairperson}
          setMtgChairperson={setMtgChairperson}
          mtgAttendees={mtgAttendees}
          setMtgAttendees={setMtgAttendees}
          mtgSelectedPpsrIds={mtgSelectedPpsrIds}
          setMtgSelectedPpsrIds={setMtgSelectedPpsrIds}
          mtgKeyDiscussionPoints={mtgKeyDiscussionPoints}
          setMtgKeyDiscussionPoints={setMtgKeyDiscussionPoints}
          onClose={() => setShowAddMeeting(false)}
          onSubmit={handleSaveMeetingMinutes}
        />
      )}

      {presentingReport && (
        <PpsrPresentationMode
          report={presentingReport}
          onClose={() => setPresentingReport(null)}
          onUpdateReport={(id, updated) => {
            onUpdateReport(id, updated);
            setPresentingReport(prev => prev ? { ...prev, ...updated } : null);
          }}
          onOpenEditMode={() => {
            setPresentingReport(null);
            openReviewModal(presentingReport);
          }}
        />
      )}
    </div>
  );
}
