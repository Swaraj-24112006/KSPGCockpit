import React from 'react';
import { PpsrReport } from '../../../../types';
import { Search, Target, Star, Medal, Printer } from 'lucide-react';
import {
    PPSR_CATEGORY_CONFIGS,
    PpsrCftMember,
    PpsrCertificateModalData,
    getPpsrAwardCategory
} from './ppsrAwardsTypes';

interface PpsrAwardsMatrixSectionProps {
    cftMembers: PpsrCftMember[];
    presentMemberIds: string[];
    filteredPpsrs: PpsrReport[];
    searchQuery: string;
    setSearchQuery: (v: string) => void;
    statusFilter: string;
    setStatusFilter: (v: string) => void;
    ratings: Record<string, Record<string, number>>;
    handleRatePpsr: (memberId: string, ppsrId: string, ratingValue: number) => void;
    getCumulativeScore: (ppsrId: string) => { totalScore: number; votesCount: number };
    setInspectPpsr: (p: PpsrReport) => void;
    setShowCertificateModal: (data: PpsrCertificateModalData) => void;
    selectedMonth: string;
    selectedYear: string;
}

export function PpsrAwardsMatrixSection({
    cftMembers,
    presentMemberIds,
    filteredPpsrs,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    ratings,
    handleRatePpsr,
    getCumulativeScore,
    setInspectPpsr,
    setShowCertificateModal,
    selectedMonth,
    selectedYear,
}: PpsrAwardsMatrixSectionProps) {
    return (
        <>
            {/* 2. REAL-TIME CFT SCORING MATRIX TABLE */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                        <h3 className="text-sm sm:text-base font-black uppercase text-slate-900 font-mono flex items-center gap-2">
                            <span>ðŸ“Š PPSR CFT Member Scoring Matrix ({filteredPpsrs.length} Projects)</span>
                        </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                            <input
                                type="text"
                                placeholder="Filter PPSR ID or title..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-slate-50 border-2 border-slate-200 text-xs font-mono font-bold pl-8 pr-3 py-1.5 rounded-xl outline-none focus:border-indigo-600"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="bg-slate-50 border-2 border-slate-200 text-xs font-mono font-bold px-3 py-1.5 rounded-xl outline-none focus:border-indigo-600 cursor-pointer"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Closed">Closed</option>
                            <option value="Pending Verification">Pending Verification</option>
                            <option value="Open">Open</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono border-2 border-slate-200 rounded-2xl overflow-hidden bg-white">
                        <thead className="bg-slate-900 text-white font-bold border-b-2 border-slate-800">
                            <tr>
                                <th className="p-3 text-left w-64 min-w-[200px]">PPSR Project &amp; Initiator</th>
                                <th className="p-3 text-left w-36">Minifactory / Line</th>
                                <th className="p-3 text-left w-44">Red X Root Cause</th>
                                <th className="p-3 text-center w-24">Status</th>
                                {cftMembers.filter(m => presentMemberIds.includes(m.id)).map(m => (
                                    <th key={m.id} className="p-2 text-center w-28 min-w-[100px] border-l border-slate-800">
                                        <span className="block text-xs truncate" title={m.name}>{m.name.split(' ')[0]}</span>
                                        <span className="block text-xs text-slate-400 font-normal truncate">({m.role.split(' ')[0]})</span>
                                    </th>
                                ))}
                                <th className="p-3 text-center w-24 bg-amber-500 text-slate-950 font-black border-l border-amber-400">
                                    Total Score
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-slate-100">
                            {filteredPpsrs.length === 0 ? (
                                <tr>
                                    <td colSpan={5 + presentMemberIds.length} className="p-8 text-center text-slate-400 font-mono">
                                        No PPSR projects found matching the filter criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredPpsrs.map((p) => {
                                    const { totalScore, votesCount } = getCumulativeScore(p.id);
                                    const bigX = p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.find(c => c.isDefective)?.partName || 'Under Investigation';

                                    return (
                                        <tr key={p.id} className="hover:bg-slate-50/80 transition">
                                            <td className="p-3 font-bold text-slate-900 cursor-pointer" onClick={() => setInspectPpsr(p)}>
                                                <div className="flex items-center space-x-1.5">
                                                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-xs font-black font-mono">
                                                        {p.ppsrNo || p.id}
                                                    </span>
                                                    <span className="hover:text-indigo-600 underline font-bold line-clamp-1">{p.title}</span>
                                                </div>
                                                <span className="text-xs text-slate-500 block mt-0.5">
                                                    Lead: <strong className="text-slate-700">{p.leadOwner || 'CFT Member'}</strong>
                                                </span>
                                            </td>

                                            <td className="p-3 text-slate-600">
                                                <span className="font-bold text-slate-800 block truncate">{p.lineStation || 'MF1'}</span>
                                                <span className="text-xs text-slate-500 block truncate">{p.productComponent || 'Assembly'}</span>
                                            </td>

                                            <td className="p-3">
                                                <div className="flex items-center space-x-1">
                                                    <span className={`text-xs font-black px-2 py-0.5 rounded-lg border flex items-center gap-1 ${bigX !== 'Under Investigation'
                                                            ? 'bg-rose-50 text-rose-900 border-rose-300 font-mono'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200'
                                                        }`}>
                                                        <Target className="w-3 h-3 text-rose-600 shrink-0" />
                                                        <span className="truncate">{bigX}</span>
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="p-3 text-center">
                                                <span className={`text-xs font-black px-2 py-0.5 rounded-lg uppercase ${p.status === 'Closed'
                                                        ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                                                        : 'bg-amber-100 text-amber-950 border border-amber-300'
                                                    }`}>
                                                    {p.status}
                                                </span>
                                            </td>

                                            {cftMembers.filter(m => presentMemberIds.includes(m.id)).map(m => {
                                                const currentVal = ratings[m.id]?.[p.id] || 0;
                                                return (
                                                    <td key={m.id} className="p-2 text-center border-l border-slate-100">
                                                        <div className="flex items-center justify-center space-x-0.5">
                                                            {[1, 2, 3, 4, 5].map((val) => (
                                                                <button
                                                                    key={val}
                                                                    type="button"
                                                                    onClick={() => handleRatePpsr(m.id, p.id, val)}
                                                                    className="p-0.5 hover:scale-125 transition cursor-pointer"
                                                                    title={`Rate ${val}/5`}
                                                                >
                                                                    <Star
                                                                        className={`w-3.5 h-3.5 ${val <= currentVal
                                                                                ? 'text-amber-400 fill-amber-400'
                                                                                : 'text-slate-200'
                                                                            }`}
                                                                    />
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-400 font-mono mt-0.5 block">
                                                            {currentVal > 0 ? `${currentVal}/5` : 'â€”'}
                                                        </span>
                                                    </td>
                                                );
                                            })}

                                            <td className="p-3 text-center bg-amber-50 font-black border-l-2 border-amber-200">
                                                <span className="text-base text-slate-950 block">{totalScore}</span>
                                                <span className="text-xs text-slate-500 block font-normal">({votesCount} votes)</span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 3. DEPARTMENT & AWARD CATEGORY WINNERS LEADERBOARD */}
            <div className="space-y-4">
                <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                        <Medal className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-base font-black uppercase text-slate-900 font-mono">
                            Monthly PPSR Category Winners &amp; Certificate Generation
                        </h3>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {PPSR_CATEGORY_CONFIGS.map((config) => {
                        let categoryPpsrs = [...filteredPpsrs];
                        if (config.key === 'MF1') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF1');
                        if (config.key === 'MF2') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF2');
                        if (config.key === 'MF3') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'MF3');
                        if (config.key === 'Machining') categoryPpsrs = categoryPpsrs.filter(p => getPpsrAwardCategory(p) === 'Machining');
                        if (config.key === 'RedX') {
                            categoryPpsrs = categoryPpsrs.filter(p => !!(p.psqTreeData?.bigXTarget || p.psqTreeData?.swapData?.stage2?.childParts?.some(c => c.isDefective)));
                        }

                        const sorted = [...categoryPpsrs].sort((a, b) => {
                            const scoreA = getCumulativeScore(a.id).totalScore;
                            const scoreB = getCumulativeScore(b.id).totalScore;
                            return scoreB - scoreA;
                        });

                        const winner = sorted[0];
                        const winnerScore = winner ? getCumulativeScore(winner.id).totalScore : 0;
                        const bigX = winner?.psqTreeData?.bigXTarget || winner?.psqTreeData?.swapData?.stage2?.childParts?.find(c => c.isDefective)?.partName || 'Verified Root Cause';

                        return (
                            <div key={config.key} className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-400 transition">
                                <div className="space-y-1">
                                    <div className={`px-3 py-1 rounded-xl font-mono text-xs font-black uppercase tracking-wider inline-block bg-gradient-to-r ${config.badgeBg} shadow-2xs`}>
                                        {config.title}
                                    </div>
                                    <p className="text-xs text-slate-500 font-mono mt-1">{config.subtitle}</p>
                                </div>

                                {winner ? (
                                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                                                1st Rank Winner ðŸ†
                                            </span>
                                            <span className="text-xs font-mono font-black text-amber-600">
                                                Score: {winnerScore} pts
                                            </span>
                                        </div>

                                        <h4 className="text-sm font-black text-slate-900 line-clamp-1 font-mono">
                                            [{winner.ppsrNo || winner.id}] {winner.title}
                                        </h4>

                                        <div className="text-xs font-mono text-slate-600 space-y-0.5">
                                            <div>Lead: <strong className="text-slate-900">{winner.leadOwner || 'CFT Leader'}</strong></div>
                                            <div>Location: <strong className="text-slate-800">{winner.lineStation || 'MF1'}</strong></div>
                                            <div className="text-rose-700 font-bold truncate">Red X: {bigX}</div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setShowCertificateModal({
                                                categoryTitle: config.title,
                                                rankLabel: '1st Rank Excellence Award',
                                                ppsrTitle: winner.title,
                                                winnerName: winner.leadOwner || 'Project Leader & CFT Team',
                                                departmentLocation: `${winner.lineStation || 'Plant Floor'} â€¢ ${winner.productComponent || 'Assembly'}`,
                                                costSaveText: '100% FTQ Restoration',
                                                ticketId: winner.ppsrNo || winner.id,
                                                rootCause: bigX,
                                                totalScore: winnerScore,
                                                month: selectedMonth,
                                                year: selectedYear
                                            })}
                                            className="w-full mt-2 bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs py-2 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                                        >
                                            <Printer className="w-3.5 h-3.5 text-amber-300" />
                                            <span>Print PPSR Certificate</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center text-slate-400 font-mono text-xs">
                                        No evaluated PPSR projects recorded for this category yet.
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}
