import React, { useState } from 'react';
import { Download, Eye, Maximize2, Search, ShieldCheck, Trophy, UserCheck } from 'lucide-react';
import { Kaizen } from '../../types';
import { formatIndianRupees } from '../../lib/format';
import { Badge, Button, Card, Input, Select, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import KaizenImpactModal from './KaizenImpactModal';
import KaizenPresentationMode from './KaizenPresentationMode';
import { KaizenSpreadsheetReviewModal, KaizenCftVoteModal } from './components/spreadsheet/KaizenSpreadsheetModals';
import { KaizenSpreadsheetMobileCards } from './components/spreadsheet/KaizenSpreadsheetMobileCards';

interface KaizenSpreadsheetProps {
  kaizens: Kaizen[];
  onSelectKaizen: (k: Kaizen) => void;
  onUpdateKaizen?: (id: string, updatedFields: Partial<Kaizen>) => void;
}

function rowStripe(k: Kaizen): 'ok' | 'danger' | 'warn' | undefined {
  if (k.status === 'Rejected') return 'danger';
  if (k.status === 'Pending') return 'warn';
  if (k.status === 'Approved' || k.status === 'Good Point' || k.status === 'Closed') return 'ok';
  return undefined;
}

function statusTone(status: string): 'ok' | 'danger' | 'warn' | 'neutral' {
  if (status === 'Approved' || status === 'Good Point' || status === 'Closed') return 'ok';
  if (status === 'Rejected') return 'danger';
  return 'warn';
}

export default function KaizenSpreadsheet({ kaizens, onSelectKaizen, onUpdateKaizen }: KaizenSpreadsheetProps) {
  const [search, setSearch] = useState('');
  const [filterMinifactory, setFilterMinifactory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterClassification, setFilterClassification] = useState('All');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [impactModalKaizen, setImpactModalKaizen] = useState<Kaizen | null>(null);
  const [presentationKaizen, setPresentationKaizen] = useState<Kaizen | null>(null);
  const [committeeReviewKaizen, setCommitteeReviewKaizen] = useState<Kaizen | null>(null);
  const [cftVoteKaizen, setCftVoteKaizen] = useState<Kaizen | null>(null);

  const [reviewClassification, setReviewClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>('Kaizen');
  const [reviewStatus, setReviewStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>('Approved');
  const [reviewCostSave, setReviewCostSave] = useState<number>(0);
  const [reviewRemark, setReviewRemark] = useState('');
  const [reviewBenefits, setReviewBenefits] = useState({
    p: true, q: true, c: false, d: false, s: false, m: false
  });
  const [reviewSavedMessage, setReviewSavedMessage] = useState(false);

  const [selectedVoter, setSelectedVoter] = useState('Amit Mehta (Kaizen & Quality Lead)');
  const [voteRank, setVoteRank] = useState<1 | 2 | 3>(1);
  const [voteSavedMessage, setVoteSavedMessage] = useState(false);

  const openCommitteeReviewModal = (k: Kaizen) => {
    setCommitteeReviewKaizen(k);
    setReviewClassification(k.classification || 'Kaizen');
    setReviewStatus(
      k.status === 'Pending' || k.status === 'Approved' || k.status === 'Good Point' || k.status === 'Rejected'
        ? k.status
        : 'Approved'
    );
    setReviewCostSave(k.costSave || 0);
    setReviewRemark(k.remark || '');
    setReviewBenefits(k.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
    setReviewSavedMessage(false);
  };

  const handleSaveCommitteeReview = () => {
    if (!committeeReviewKaizen || !onUpdateKaizen) return;
    onUpdateKaizen(committeeReviewKaizen.id, {
      classification: reviewClassification,
      status: reviewStatus,
      costSave: Number(reviewCostSave),
      remark: reviewRemark,
      benefits: reviewBenefits
    });
    setReviewSavedMessage(true);
    setTimeout(() => {
      setReviewSavedMessage(false);
      setCommitteeReviewKaizen(null);
    }, 1200);
  };

  const handleCastCftVote = () => {
    if (!cftVoteKaizen || !onUpdateKaizen) return;
    const currentVotes = cftVoteKaizen.cftVotes || [];
    const existingIndex = currentVotes.findIndex((v) => v.voterName === selectedVoter);
    const updatedVotes = [...currentVotes];
    if (existingIndex >= 0) {
      updatedVotes[existingIndex] = { voterName: selectedVoter, rank: voteRank };
    } else {
      updatedVotes.push({ voterName: selectedVoter, rank: voteRank });
    }

    onUpdateKaizen(cftVoteKaizen.id, { cftVotes: updatedVotes });
    setVoteSavedMessage(true);
    setTimeout(() => {
      setVoteSavedMessage(false);
      setCftVoteKaizen(null);
    }, 1200);
  };

  const filteredKaizens = kaizens.filter((k) => {
    const q = search.toLowerCase();
    const matchesSearch =
      (k.title || '').toLowerCase().includes(q) ||
      (k.srNo || '').toLowerCase().includes(q) ||
      (k.ideaBy || '').toLowerCase().includes(q) ||
      (k.problemBefore || '').toLowerCase().includes(q);

    const matchesMinifactory = filterMinifactory === 'All' || k.minifactory === filterMinifactory;
    const matchesStatus = filterStatus === 'All' || k.status === filterStatus;
    const matchesClassification = filterClassification === 'All' || k.classification === filterClassification;

    return matchesSearch && matchesMinifactory && matchesStatus && matchesClassification;
  });

  const getPQCDSMString = (benefits: Kaizen['benefits']) => {
    if (!benefits) return '-';
    return Object.entries(benefits)
      .filter(([_, active]) => active)
      .map(([key]) => key.toUpperCase())
      .join(', ') || 'None';
  };

  const handleExportCSV = () => {
    const headers = [
      'Kaizen SR. No', 'Month', 'Suggestion date', 'Idea / Kaizen', 'Problem/ Before Status',
      'Counter Measure/ After Improvement', 'Location', 'Station', 'Responsibility',
      'Closing target date', 'Idea Implemented date', 'Manufactory', 'Cost save',
      'Benefits in PQCDSM', 'IDEA By', 'Implemented -By', 'Status', 'Kaizen / Good Point', 'Remark'
    ];

    const rows = filteredKaizens.map((k) => [
      k.srNo, k.month, k.suggestionDate, `"${k.title.replace(/"/g, '""')}"`,
      `"${k.problemBefore.replace(/"/g, '""')}"`, `"${k.counterMeasureAfter.replace(/"/g, '""')}"`,
      k.location, k.machine, k.implementedBy || k.ideaBy, k.closingTargetDate, k.implementedDate,
      k.minifactory, k.costSave, getPQCDSMString(k.benefits), k.ideaBy, k.implementedBy,
      k.status, k.classification, `"${k.remark.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,'
      + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kaizen_Tracking_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            placeholder="Search serial no, title, operators, problem details..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select value={filterMinifactory} onChange={(e) => setFilterMinifactory(e.target.value)}>
              <option value="All">All minifactories</option>
              <option value="MF1">MF1</option>
              <option value="MF2">MF2</option>
              <option value="MF3">MF3</option>
              <option value="Machining">Machining</option>
            </Select>
          </div>

          <div className="w-36">
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Good Point">Good Point</option>
              <option value="Rejected">Rejected</option>
            </Select>
          </div>

          <div className="w-40">
            <Select value={filterClassification} onChange={(e) => setFilterClassification(e.target.value)}>
              <option value="All">All decisions</option>
              <option value="Kaizen">Kaizen only</option>
              <option value="Good Point">Good Point only</option>
              <option value="Pending">Pending review</option>
            </Select>
          </div>

          <Button variant="secondary" icon={Download} onClick={handleExportCSV}>
            Export CSV
          </Button>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="hidden md:block">
          <Table stickyFirstColumn className="min-w-[1950px]">
            <thead>
              <tr>
                <Th className="w-[260px] text-center sticky left-0 z-10 bg-sunken">Tabular actions</Th>
                <Th className="w-[105px]">Kaizen sr. no</Th>
                <Th className="w-[70px]">Month</Th>
                <Th className="w-[95px]">Suggestion date</Th>
                <Th className="w-[170px]">Idea / Kaizen</Th>
                <Th className="w-[210px]">Problem / before status</Th>
                <Th className="w-[210px]">Counter measure / after</Th>
                <Th className="w-[105px]">Location</Th>
                <Th className="w-[105px]">Station</Th>
                <Th className="w-[110px]">Responsibility</Th>
                <Th className="w-[95px]">Closing target date</Th>
                <Th className="w-[95px]">Implemented date</Th>
                <Th className="w-[110px]">Minifactory</Th>
                <Th numeric className="w-[105px]">Cost save (₹)</Th>
                <Th className="w-[105px]">Benefits (PQCDSM)</Th>
                <Th className="w-[105px]">Idea by</Th>
                <Th className="w-[105px]">Implemented by</Th>
                <Th className="w-[90px] text-center">Status</Th>
                <Th className="w-[120px] text-center">Classification</Th>
                <Th className="w-[150px] text-center">5M / safety impact</Th>
                <Th className="w-[160px]">Remark</Th>
              </tr>
            </thead>
            <tbody>
              {filteredKaizens.length === 0 ? (
                <TableEmpty colSpan={21}>
                  No matching Kaizen entries found in database records.
                </TableEmpty>
              ) : (
                filteredKaizens.map((k) => (
                  <Tr
                    key={k.id}
                    status={rowStripe(k)}
                    onClick={() => onSelectKaizen(k)}
                    className="cursor-pointer"
                  >
                    <Td
                      className="sticky left-0 z-10 bg-surface"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Eye}
                          onClick={() => onSelectKaizen(k)}
                          title="Open blowup inspection form"
                        >
                          Blowup
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Maximize2}
                          onClick={() => setPresentationKaizen(k)}
                          title="Launch presentation mode"
                        >
                          Slides
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          icon={UserCheck}
                          onClick={() => openCommitteeReviewModal(k)}
                          title="Conduct committee review & decision"
                        >
                          Review
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Trophy}
                          onClick={() => setCftVoteKaizen(k)}
                          title="Cast CFT monthly best award vote"
                        >
                          Vote
                        </Button>
                      </div>
                    </Td>

                    <Td className="font-code font-semibold text-ink">{k.srNo}</Td>
                    <Td className="text-ink-muted">{k.month}</Td>
                    <Td className="font-code text-ink-muted">{k.suggestionDate}</Td>
                    <Td className="font-semibold text-ink">{k.title}</Td>
                    <Td className="text-ink-muted max-w-[210px] truncate">{k.problemBefore}</Td>
                    <Td className="text-ink-muted max-w-[210px] truncate">{k.counterMeasureAfter}</Td>
                    <Td className="text-ink-muted">{k.location}</Td>
                    <Td className="text-ink-muted">{k.machine}</Td>
                    <Td className="text-ink truncate max-w-[110px]">{k.implementedBy || k.ideaBy}</Td>
                    <Td className="font-code text-ink-muted">{k.closingTargetDate}</Td>
                    <Td className="font-code text-ink-muted">{k.implementedDate}</Td>
                    <Td className="font-medium text-ink">{k.minifactory}</Td>
                    <Td numeric className="font-code font-semibold text-ink">
                      {k.costSave > 0 ? formatIndianRupees(k.costSave) : '-'}
                    </Td>
                    <Td>
                      <Badge tone="neutral">
                        <span className="font-code">{getPQCDSMString(k.benefits)}</span>
                      </Badge>
                    </Td>
                    <Td className="text-ink-muted">{k.ideaBy}</Td>
                    <Td className="text-ink-muted truncate max-w-[105px]">{k.implementedBy}</Td>
                    <Td className="text-center">
                      <Badge tone={statusTone(k.status)}>{k.status}</Badge>
                    </Td>
                    <Td className="text-center">
                      <Badge tone={k.classification === 'Kaizen' ? 'ok' : k.classification === 'Good Point' ? 'warn' : k.classification === 'None' ? 'danger' : 'neutral'}>
                        {k.classification}
                      </Badge>
                    </Td>
                    <Td className="text-center" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant={k.impactAssessment?.overallClosureStatus === 'Fully Closed' ? 'secondary' : 'ghost'}
                        icon={ShieldCheck}
                        onClick={() => setImpactModalKaizen(k)}
                      >
                        {k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                          ? 'Closed'
                          : k.impactAssessment?.overallClosureStatus || '5M impacts'}
                      </Button>
                    </Td>
                    <Td className="text-ink-muted italic max-w-[160px] truncate">{k.remark || '-'}</Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
        </div>

        <KaizenSpreadsheetMobileCards
          filteredKaizens={filteredKaizens}
          expandedRowId={expandedRowId}
          setExpandedRowId={setExpandedRowId}
          getPQCDSMString={getPQCDSMString}
          onSelectKaizen={onSelectKaizen}
          onOpenPresentation={(k) => setPresentationKaizen(k)}
          onOpenCommitteeReview={openCommitteeReviewModal}
          onOpenCftVote={(k) => setCftVoteKaizen(k)}
        />
      </Card>

      {presentationKaizen && (
        <KaizenPresentationMode
          kaizen={presentationKaizen}
          allKaizens={filteredKaizens}
          onClose={() => setPresentationKaizen(null)}
          onUpdateKaizen={(id, updatedFields) => {
            if (onUpdateKaizen) onUpdateKaizen(id, updatedFields);
          }}
          onSelectKaizen={(id) => {
            const found = kaizens.find((item) => item.id === id);
            if (found) setPresentationKaizen(found);
          }}
        />
      )}

      {committeeReviewKaizen && (
        <KaizenSpreadsheetReviewModal
          kaizen={committeeReviewKaizen}
          reviewClassification={reviewClassification}
          setReviewClassification={setReviewClassification}
          reviewStatus={reviewStatus}
          setReviewStatus={setReviewStatus}
          reviewCostSave={reviewCostSave}
          setReviewCostSave={setReviewCostSave}
          reviewBenefits={reviewBenefits}
          setReviewBenefits={setReviewBenefits}
          reviewRemark={reviewRemark}
          setReviewRemark={setReviewRemark}
          reviewSavedMessage={reviewSavedMessage}
          onOpenImpactModal={() => setImpactModalKaizen(committeeReviewKaizen)}
          onClose={() => setCommitteeReviewKaizen(null)}
          onSave={handleSaveCommitteeReview}
        />
      )}

      {cftVoteKaizen && (
        <KaizenCftVoteModal
          kaizen={cftVoteKaizen}
          selectedVoter={selectedVoter}
          setSelectedVoter={setSelectedVoter}
          voteRank={voteRank}
          setVoteRank={setVoteRank}
          voteSavedMessage={voteSavedMessage}
          onClose={() => setCftVoteKaizen(null)}
          onVote={handleCastCftVote}
        />
      )}

      {impactModalKaizen && (
        <KaizenImpactModal
          kaizen={impactModalKaizen}
          mode="closure"
          onClose={() => setImpactModalKaizen(null)}
          onUpdateKaizen={(id, updatedFields) => {
            if (onUpdateKaizen) onUpdateKaizen(id, updatedFields);
          }}
        />
      )}
    </div>
  );
}
