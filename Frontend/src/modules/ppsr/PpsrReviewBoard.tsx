import React, { useState, useEffect } from 'react';
import { PpsrReport, PpsrMeetingLog } from '../../types';
import {
  AlertCircle,
  FileText,
  X,
  Compass,
  Users,
  Search,
  LayoutList,
  History
} from 'lucide-react';
import PpsrPresentationMode from './PpsrPresentationMode';
import { formatIndianRupees } from '../../utils';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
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
  const [committeeDecision, setCommitteeDecision] = useState<'Approved' | 'In-Progress' | 'Re-work Needed' | 'Closed'>('Approved');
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
    setCommitteeDecision((r.committeeDecision as any) || (r.status === 'Closed' ? 'Approved' : 'In-Progress'));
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

    let targetStatus: 'Open' | 'In-Progress' | 'Closed' = status;
    if (committeeDecision === 'Approved' || committeeDecision === 'Closed') {
      targetStatus = 'Closed';
    } else if (committeeDecision === 'Re-work Needed') {
      targetStatus = 'In-Progress';
    }

    const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    onUpdateReport(reviewModalReport.id, {
      status: targetStatus,
      committeeDecision,
      committeeDecisionDate: localToday,
      ...(targetStatus === 'Closed' ? { closingDate: reviewModalReport.closingDate || localToday } : { closingDate: '' }),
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

    setSuccessMessage(`Steering Committee Decision logged for PPSR ${reviewModalReport.ppsrNo}!`);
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
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center text-slate-500 max-w-2xl mx-auto my-12 font-medium">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        No PPSR investigation tickets are logged yet. Switch to &quot;Initiate New PPSR&quot; to initiate a problem report.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 1. COMPACT INTRO HEADER & COMMITTEE BANNER */}
      <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xs border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-violet-500/20 text-violet-300 border border-violet-500/30 font-mono text-xs font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-1">
            <Users className="w-3 h-3 text-violet-400" />
            <span>Committee Review</span>
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Logged: <strong className="text-white">{reports.length}</strong>
          </span>
          <span className="text-xs text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            Savings/Mo: {formatIndianRupees(totalMonthlySavings)}
          </span>
          <span className="text-xs text-amber-400 font-mono font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
            {pendingList.length} PENDING
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="bg-slate-950 p-0.5 rounded-xl border border-slate-800 flex items-center space-x-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition flex items-center space-x-1 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-violet-600 text-white font-black shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Tabular</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('a3')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition flex items-center space-x-1 cursor-pointer ${
                viewMode === 'a3'
                  ? 'bg-indigo-600 text-white font-black shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>A3 Paper</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('meeting-log')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition flex items-center space-x-1 cursor-pointer ${
                viewMode === 'meeting-log'
                  ? 'bg-emerald-600 text-white font-black shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Minutes</span>
            </button>
          </div>
          {selectedReport && (
            <button
              type="button"
              onClick={() => setPresentingReport(selectedReport)}
              className="px-2.5 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold font-mono rounded-lg transition flex items-center space-x-1 border border-emerald-500 shadow-xs cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-200" />
              <span>PRESENT</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. COMPACT FILTER BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2.5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PPSR No, Title, Plant, JIRA, Leader..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-1.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-500"
            >
              <option value="All">All Statuses ({reports.length})</option>
              <option value="Open">â³ Open ({reports.filter(r => r.status === 'Open').length})</option>
              <option value="In-Progress">âš™ï¸ In-Progress ({inProgressList.length})</option>
              <option value="Closed">âœ… Closed ({closedList.length})</option>
            </select>

            <select
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-500"
            >
              <option value="All">All Plants</option>
              {uniquePlants.map(p => <option key={p} value={p}>{p}</option>)}
            </select>

            <select
              value={filterWeek}
              onChange={(e) => setFilterWeek(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-500"
            >
              <option value="All">All Weeks</option>
              {uniqueWeeks.map(w => <option key={w} value={w}>{w}</option>)}
            </select>

            <select
              value={filterDecision}
              onChange={(e) => setFilterDecision(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-500"
            >
              <option value="All">All Decisions</option>
              <option value="Approved">ðŸ† Approved</option>
              <option value="In Review">â³ In Review</option>
              <option value="Re-work Needed">âš ï¸ Re-work</option>
            </select>
          </div>
        </div>
      </div>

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
