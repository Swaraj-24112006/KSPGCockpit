import React, { useState, useEffect } from 'react';
import { PpsrReport } from '../../types';
import { authFetch } from '../../lib/auth';
import { Trophy, CheckCircle2, Users, Calendar, Plus, Loader2 } from 'lucide-react';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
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
                showToast('At least 1 CFT member must be present for evaluation');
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
                showToast(`Added ${newMember.name} to PPSR CFT Committee & saved to database!`);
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
        showToast(`Added ${fallbackMember.name} to PPSR CFT Steering Committee & marked present!`);
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-sans text-slate-900" id="ppsr-cft-awards-root">
            {toastMsg && (
                <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-amber-400 border-2 border-amber-500/50 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-bold font-mono animate-bounce">
                    <CheckCircle2 className="w-4 h-4 text-amber-400" />
                    <span>{toastMsg}</span>
                </div>
            )}

            {/* TOP UNIFIED HEADER BAR */}
            <div className="bg-slate-950 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                        <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-500/30">
                            <Trophy className="w-7 h-7" />
                        </div>
                        <div>
                            <div className="flex items-center space-x-2">
                                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-black uppercase font-mono px-2 py-0.5 rounded-md">
                                    PPSR Quality Excellence
                                </span>
                                <span className="text-xs font-mono text-slate-400 font-bold hidden sm:inline">
                                    CFT Steering Committee Evaluation
                                </span>
                            </div>
                            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white mt-0.5">
                                Monthly Best PPSR Awards &amp; CFT Scoring Matrix
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center space-x-3 bg-slate-900 p-2 rounded-2xl border border-slate-800 self-start lg:self-auto">
                        <div className="flex items-center space-x-1.5 px-2">
                            <Calendar className="w-4 h-4 text-amber-400" />
                            <span className="text-xs font-bold text-slate-300">Period:</span>
                        </div>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="bg-slate-800 text-white text-xs font-bold font-mono px-3 py-1.5 rounded-xl border border-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                        >
                            {AVAILABLE_MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="bg-slate-800 text-white text-xs font-bold font-mono px-3 py-1.5 rounded-xl border border-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                        >
                            {AVAILABLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
                    <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                        <span className="text-xs text-slate-400 uppercase font-bold font-mono block">Evaluated PPSRs</span>
                        <span className="text-lg font-black text-amber-400 font-mono mt-0.5 block">{filteredPpsrs.length} Projects</span>
                    </div>
                    <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                        <span className="text-xs text-slate-400 uppercase font-bold font-mono block">CFT Reviewers Present</span>
                        <span className="text-lg font-black text-emerald-400 font-mono mt-0.5 block">{presentMemberIds.length} of {cftMembers.length}</span>
                    </div>
                    <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                        <span className="text-xs text-slate-400 uppercase font-bold font-mono block">Red X Identified</span>
                        <span className="text-lg font-black text-rose-400 font-mono mt-0.5 block">
                            {filteredPpsrs.filter(p => p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.some(c => c.isDefective)).length} Verified
                        </span>
                    </div>
                    <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
                        <span className="text-xs text-slate-400 uppercase font-bold font-mono block">Award Categories</span>
                        <span className="text-lg font-black text-cyan-400 font-mono mt-0.5 block">7 Titles</span>
                    </div>
                </div>
            </div>

            {/* 1. CFT MEMBERS ATTENDANCE & INLINE ADDITION PANEL */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                            <Users className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-black uppercase text-slate-900 font-mono">
                            PPSR CFT Committee Attendance ({presentMemberIds.length}/{cftMembers.length} Present)
                        </h3>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowInlineAddForm(!showInlineAddForm)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-mono font-bold px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Member</span>
                    </button>
                </div>

                {showInlineAddForm && (
                    <form onSubmit={handleAddMemberInline} className="bg-indigo-50/70 border-2 border-indigo-200 rounded-2xl p-4 space-y-3 animate-fade-in">
                        <span className="text-xs font-black uppercase font-mono text-indigo-950 block">
                            Add New Reviewer to PPSR Steering Committee:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                            <input
                                type="text"
                                value={newMemberName}
                                onChange={(e) => setNewMemberName(e.target.value)}
                                placeholder="Reviewer Name (e.g. Ramesh Deshpande)"
                                className="bg-white border-2 border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 outline-none"
                                required
                            />
                            <input
                                type="text"
                                value={newMemberRole}
                                onChange={(e) => setNewMemberRole(e.target.value)}
                                placeholder="Designation / Role (e.g. Plant Head)"
                                className="bg-white border-2 border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 outline-none"
                            />
                            <select
                                value={newMemberDept}
                                onChange={(e) => setNewMemberDept(e.target.value)}
                                className="bg-white border-2 border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold focus:border-indigo-600 outline-none"
                            >
                                <option value="Quality">Quality Assurance</option>
                                <option value="Engineering">Process Engineering</option>
                                <option value="Operations">Operations / Production</option>
                                <option value="Maintenance">Plant Maintenance</option>
                                <option value="Machining">Machining Shop</option>
                            </select>
                        </div>
                        <div className="flex justify-end space-x-2">
                            <button type="button" onClick={() => setShowInlineAddForm(false)} className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-mono font-bold cursor-pointer">
                                Cancel
                            </button>
                            <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-mono font-bold px-4 py-1.5 rounded-xl transition cursor-pointer">
                                Save &amp; Mark Present
                            </button>
                        </div>
                    </form>
                )}

                {isMembersLoading ? (
                    <div className="flex items-center space-x-2 py-3 text-xs font-mono text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                        <span>Loading CFT committee members from database...</span>
                    </div>
                ) : cftMembers.length === 0 ? (
                    <div className="text-xs font-mono text-slate-400 py-2">
                        No active committee members found in database. Use &quot;+ Add Evaluator&quot; to register.
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                        {cftMembers.map((m) => {
                            const isPresent = presentMemberIds.includes(m.id);
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => toggleAttendance(m.id)}
                                    className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-2 transition cursor-pointer border-2 ${isPresent
                                            ? 'bg-emerald-50 text-emerald-950 border-emerald-400 shadow-2xs'
                                            : 'bg-slate-50 text-slate-400 border-slate-200 line-through opacity-60'
                                        }`}
                                >
                                    <span className={`w-2 h-2 rounded-full ${isPresent ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                    <span>{m.name}</span>
                                    <span className="text-xs opacity-75 font-normal">({m.role})</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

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
