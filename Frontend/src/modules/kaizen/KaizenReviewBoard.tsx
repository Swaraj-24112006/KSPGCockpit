import React, { useEffect, useState } from 'react';
import { CheckCircle2, Compass, FileText, LayoutList, Search, X } from 'lucide-react';
import { Kaizen } from '../../types';
import { Badge, Button, Card, EmptyState, Field, Input, PhotoZoomModal, Select } from '../../ui';
import KaizenPresentationMode from './KaizenPresentationMode';
import KaizenImpactModal from './KaizenImpactModal';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import { KaizenReviewTable } from './components/review/KaizenReviewTable';
import { KaizenReviewA3Sheet } from './components/review/KaizenReviewA3Sheet';
import { KaizenReviewAuditModal } from './components/review/KaizenReviewAuditModal';

interface KaizenReviewBoardProps {
  kaizens: Kaizen[];
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
}

export default function KaizenReviewBoard({ kaizens, onUpdateKaizen }: KaizenReviewBoardProps) {
  const [viewMode, setViewMode] = useState<'table' | 'a3'>('table');
  const [selectedId, setSelectedId] = useState<string>('');
  const [presentingKaizen, setPresentingKaizen] = useState<Kaizen | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterMonth, setFilterMonth] = useState<string>('All');
  const [filterMinifactory, setFilterMinifactory] = useState<string>('All');
  const [filterClassification, setFilterClassification] = useState<string>('All');

  const [fullViewPhoto, setFullViewPhoto] = useState<{
    type: 'before' | 'after';
    url: string;
    title: string;
  } | null>(null);

  const [impactModalKaizen, setImpactModalKaizen] = useState<Kaizen | null>(null);
  const [impactModalMode, setImpactModalMode] = useState<'review' | 'closure'>('review');

  const [reviewModalKaizen, setReviewModalKaizen] = useState<Kaizen | null>(null);
  const [classification, setClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>('Pending');
  const [status, setStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>('Pending');
  const [remark, setRemark] = useState('');
  const [costSave, setCostSave] = useState<number>(0);
  const [approvedBy, setApprovedBy] = useState('Rajesh Patil (Supervisor)');
  const [verifiedBy, setVerifiedBy] = useState('Amit Mehta (Kaizen Lead)');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [benefits, setBenefits] = useState({ p: false, q: false, c: false, d: false, s: false, m: false });
  const [isPdfExporting, setIsPdfExporting] = useState(false);

  const selectedKaizen = kaizens.find((k) => String(k.id) === String(selectedId)) || kaizens[0];

  const handleDownloadPdf = async () => {
    if (!selectedKaizen) return;
    setIsPdfExporting(true);
    await downloadElementAsPdf('a3-paper-document', {
      filename: `Kaizen_A4_Sheet_${selectedKaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const handleDownloadA3Pdf = async () => {
    if (!selectedKaizen) return;
    setIsPdfExporting(true);
    await downloadElementAsPdf('a3-paper-document', {
      filename: `Kaizen_A3_Sheet_${selectedKaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a3'
    });
    setIsPdfExporting(false);
  };

  useEffect(() => {
    if (selectedKaizen && !selectedId) {
      setSelectedId(String(selectedKaizen.id));
    }
  }, [selectedKaizen, selectedId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullViewPhoto(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const uniqueMonths = Array.from(new Set(kaizens.map((k) => {
    if (k.month) return k.month;
    if (k.suggestionDate) {
      const d = new Date(k.suggestionDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString('default', { month: 'long', year: 'numeric' });
      }
    }
    return '';
  }).filter(Boolean)));

  const uniqueMinifactories = Array.from(new Set(kaizens.map((k) => k.minifactory).filter(Boolean)));

  const filteredKaizens = kaizens.filter((k) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = searchQuery === '' ||
      (k.srNo || '').toLowerCase().includes(q) ||
      (k.title || '').toLowerCase().includes(q) ||
      (k.ideaBy || '').toLowerCase().includes(q) ||
      (k.location || '').toLowerCase().includes(q) ||
      (k.minifactory || '').toLowerCase().includes(q);

    const matchesStatus = filterStatus === 'All' || k.status === filterStatus;
    const kaizenMonth = k.month || '';
    const kaizenDateStr = k.suggestionDate || '';
    const matchesMonth = filterMonth === 'All' ||
      kaizenMonth.toLowerCase().includes(filterMonth.toLowerCase()) ||
      kaizenDateStr.toLowerCase().includes(filterMonth.toLowerCase());
    const matchesMinifactory = filterMinifactory === 'All' || k.minifactory === filterMinifactory;
    const matchesClassification = filterClassification === 'All' || k.classification === filterClassification;

    return matchesSearch && matchesStatus && matchesMonth && matchesMinifactory && matchesClassification;
  });

  const openReviewModal = (k: Kaizen) => {
    setReviewModalKaizen(k);
    setClassification(k.classification || 'Kaizen');
    setStatus(
      k.status === 'Pending' || k.status === 'Approved' || k.status === 'Good Point' || k.status === 'Rejected'
        ? k.status
        : 'Approved'
    );
    setRemark(k.remark || '');
    setCostSave(k.costSave || 0);
    setApprovedBy(k.approvedBy || 'Rajesh Patil (Supervisor)');
    setVerifiedBy(k.verifiedBy || 'Amit Mehta (Kaizen Lead)');
    setBenefits(k.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
    setSuccessMessage(null);
  };

  const handleSaveReviewModal = () => {
    if (!reviewModalKaizen) return;
    let targetStatus = status;
    if (status === 'Pending' && (classification === 'Kaizen' || classification === 'Good Point')) {
      targetStatus = classification === 'Good Point' ? 'Good Point' : 'Approved';
    }

    onUpdateKaizen(reviewModalKaizen.id, {
      classification,
      status: targetStatus,
      remark,
      costSave,
      approvedBy,
      verifiedBy,
      benefits
    });

    setSuccessMessage(`Decision logged for Kaizen ${reviewModalKaizen.srNo}.`);
    setTimeout(() => {
      setSuccessMessage(null);
      setReviewModalKaizen(null);
    }, 1200);
  };

  if (kaizens.length === 0) {
    return (
      <div className="max-w-2xl mx-auto my-12 px-4">
        <EmptyState
          title="No Kaizen reports available to review"
          body="Switch to the Initiator form tab to log Kaizen ideas first."
        />
      </div>
    );
  }

  const pendingList = kaizens.filter((k) => k.status === 'Pending');
  const approvedList = kaizens.filter((k) => k.status === 'Approved' || k.status === 'Good Point');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="warn">CFT committee board</Badge>
            <span className="text-xs font-code text-ink-muted">
              Total logged: {kaizens.length}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-semibold mt-1 text-ink">
            Kaizen committee review &amp; audit portal
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="bg-sunken p-1 rounded-md border border-line flex items-center gap-1">
            <Button
              size="sm"
              variant={viewMode === 'table' ? 'primary' : 'ghost'}
              icon={LayoutList}
              onClick={() => setViewMode('table')}
            >
              Tabular review
            </Button>

            <Button
              size="sm"
              variant={viewMode === 'a3' ? 'primary' : 'ghost'}
              icon={FileText}
              onClick={() => setViewMode('a3')}
            >
              A3 paper view
            </Button>
          </div>

          {selectedKaizen && (
            <Button
              size="sm"
              variant="secondary"
              icon={Compass}
              onClick={() => setPresentingKaizen(selectedKaizen)}
            >
              Presentation mode
            </Button>
          )}

          <Badge tone="warn">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="font-code">{pendingList.length} pending</span>
          </Badge>
        </div>
      </Card>

      <Card padding="md" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by SR no, title, creator name, location..."
              className="pl-9 pr-8"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <Field label="Status">
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="All">All statuses ({kaizens.length})</option>
                <option value="Pending">Pending ({pendingList.length})</option>
                <option value="Approved">Approved ({approvedList.length})</option>
                <option value="Good Point">Good Point</option>
                <option value="Rejected">Rejected</option>
              </Select>
            </Field>

            <Field label="Month / date">
              <Select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
                <option value="All">All months</option>
                {uniqueMonths.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </Field>

            <Field label="Minifactory">
              <Select value={filterMinifactory} onChange={(e) => setFilterMinifactory(e.target.value)}>
                <option value="All">All minifactories</option>
                {uniqueMinifactories.map((mf) => (
                  <option key={mf} value={mf}>{mf}</option>
                ))}
              </Select>
            </Field>

            <Field label="Classification">
              <Select value={filterClassification} onChange={(e) => setFilterClassification(e.target.value)}>
                <option value="All">All classifications</option>
                <option value="Kaizen">Kaizen</option>
                <option value="Good Point">Good Point</option>
                <option value="Pending">Pending</option>
                <option value="None">None / Rejected</option>
              </Select>
            </Field>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs text-ink-muted">
          <div>
            Showing <span className="font-semibold text-ink tabular-nums">{filteredKaizens.length}</span> of{' '}
            <span className="font-semibold text-ink tabular-nums">{kaizens.length}</span> Kaizens in committee queue
          </div>
          {(searchQuery || filterStatus !== 'All' || filterMonth !== 'All' || filterMinifactory !== 'All' || filterClassification !== 'All') && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearchQuery('');
                setFilterStatus('All');
                setFilterMonth('All');
                setFilterMinifactory('All');
                setFilterClassification('All');
              }}
            >
              Reset all filters
            </Button>
          )}
        </div>
      </Card>

      {viewMode === 'table' && (
        <KaizenReviewTable
          filteredKaizens={filteredKaizens}
          onOpenReviewModal={openReviewModal}
          onOpenImpactModal={(k) => {
            setImpactModalKaizen(k);
            setImpactModalMode('review');
          }}
          onOpenA3Sheet={(id) => {
            setSelectedId(id);
            setViewMode('a3');
          }}
          onOpenPresentation={(k) => setPresentingKaizen(k)}
        />
      )}

      {viewMode === 'a3' && selectedKaizen && (
        <KaizenReviewA3Sheet
          kaizens={kaizens}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          selectedKaizen={selectedKaizen}
          isPdfExporting={isPdfExporting}
          onReturnToTable={() => setViewMode('table')}
          onDownloadPdf={handleDownloadPdf}
          onDownloadA3Pdf={handleDownloadA3Pdf}
          onOpenPresentation={() => setPresentingKaizen(selectedKaizen)}
          onZoomPhoto={setFullViewPhoto}
          onOpenReviewModal={() => openReviewModal(selectedKaizen)}
        />
      )}

      {reviewModalKaizen && (
        <KaizenReviewAuditModal
          kaizen={reviewModalKaizen}
          classification={classification}
          setClassification={setClassification}
          status={status}
          setStatus={setStatus}
          costSave={costSave}
          setCostSave={setCostSave}
          benefits={benefits}
          setBenefits={setBenefits}
          verifiedBy={verifiedBy}
          setVerifiedBy={setVerifiedBy}
          approvedBy={approvedBy}
          setApprovedBy={setApprovedBy}
          remark={remark}
          setRemark={setRemark}
          successMessage={successMessage}
          onOpenImpactModal={() => setImpactModalKaizen(reviewModalKaizen)}
          onClose={() => setReviewModalKaizen(null)}
          onSave={handleSaveReviewModal}
        />
      )}

      {fullViewPhoto && (
        <PhotoZoomModal
          photoUrl={fullViewPhoto.url}
          title={fullViewPhoto.title}
          onClose={() => setFullViewPhoto(null)}
        />
      )}

      {presentingKaizen && (
        <KaizenPresentationMode
          kaizen={presentingKaizen}
          allKaizens={filteredKaizens}
          onClose={() => setPresentingKaizen(null)}
          onUpdateKaizen={onUpdateKaizen}
          onSelectKaizen={(id) => {
            const found = kaizens.find((k) => k.id === id);
            if (found) {
              setSelectedId(id);
              setPresentingKaizen(found);
            }
          }}
        />
      )}

      {impactModalKaizen && (
        <KaizenImpactModal
          kaizen={impactModalKaizen}
          mode={impactModalMode}
          onClose={() => setImpactModalKaizen(null)}
          onUpdateKaizen={onUpdateKaizen}
        />
      )}
    </div>
  );
}
