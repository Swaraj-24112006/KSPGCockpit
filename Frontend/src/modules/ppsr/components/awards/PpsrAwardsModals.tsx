import React from 'react';
import { PpsrReport } from '../../../../types';
import { Award, FileText, Loader2, Printer, Trophy, X } from 'lucide-react';
import { PpsrCertificateModalData, PpsrCftMember } from './ppsrAwardsTypes';

interface PpsrAwardsModalsProps {
    showCertificateModal: PpsrCertificateModalData | null;
    setShowCertificateModal: (v: PpsrCertificateModalData | null) => void;
    isPrintingCert: boolean;
    handlePrintCertificate: () => void;
    cftMembers: PpsrCftMember[];
    inspectPpsr: PpsrReport | null;
    setInspectPpsr: (v: PpsrReport | null) => void;
}

export function PpsrAwardsModals({
    showCertificateModal,
    setShowCertificateModal,
    isPrintingCert,
    handlePrintCertificate,
    cftMembers,
    inspectPpsr,
    setInspectPpsr,
}: PpsrAwardsModalsProps) {
    return (
        <>
            {/* 4. OFFICIAL PPSR EXCELLENCE CERTIFICATE MODAL */}
            {showCertificateModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" onClick={() => setShowCertificateModal(null)}>
                    <div
                        className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border-4 border-amber-400 overflow-hidden flex flex-col max-h-[95vh] text-slate-900 font-serif"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between font-sans border-b border-slate-800">
                            <span className="text-xs font-bold font-mono text-amber-400 flex items-center gap-1.5">
                                <Trophy className="w-4 h-4" />
                                <span>PPSR EXCELLENCE CERTIFICATE PREVIEW</span>
                            </span>
                            <div className="flex items-center space-x-2">
                                <button
                                    type="button"
                                    disabled={isPrintingCert}
                                    onClick={handlePrintCertificate}
                                    className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs px-3.5 py-1.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
                                    title="Save specific PPSR certificate as PDF"
                                >
                                    {isPrintingCert ? (
                                        <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            <span>Saving PDF...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Printer className="w-3.5 h-3.5" />
                                            <span>Print / Save PDF</span>
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowCertificateModal(null)}
                                    className="text-slate-400 hover:text-white p-1 rounded-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div
                            id="ppsr-certificate-document"
                            className="p-8 sm:p-12 overflow-y-auto space-y-6 text-center bg-white border-8 border-double border-amber-600/30 m-4 rounded-2xl shadow-inner"
                        >
                            <div className="space-y-1">
                                <span className="font-mono text-xs font-black tracking-widest text-slate-600 uppercase block">
                                    PLANT QUALITY ASSURANCE &bull; CFT STEERING COMMITTEE
                                </span>
                                <h1 className="text-2xl sm:text-3xl font-black text-slate-950 uppercase tracking-tight">
                                    Certificate of Excellence
                                </h1>
                                <p className="font-sans text-xs font-bold uppercase tracking-wider text-amber-700">
                                    Practical Problem Solving Report (PPSR) Recognition
                                </p>
                            </div>

                            <div className="flex items-center justify-center space-x-3">
                                <div className="w-24 h-0.5 bg-amber-500"></div>
                                <Award className="w-7 h-7 text-amber-600" />
                                <div className="w-24 h-0.5 bg-amber-500"></div>
                            </div>

                            <div className="space-y-3 font-sans max-w-xl mx-auto text-xs sm:text-sm text-slate-700 leading-relaxed">
                                <p>This Certificate is proudly awarded to:</p>
                                <h2 className="text-xl sm:text-2xl font-black text-slate-950 font-serif border-b-2 border-slate-300 pb-1 max-w-md mx-auto">
                                    {showCertificateModal.winnerName}
                                </h2>

                                <p className="pt-2">
                                    For outstanding problem solving rigor and breakthrough root cause elimination in the category of:
                                </p>
                                <span className="bg-amber-100 text-amber-950 font-black font-mono px-4 py-1 rounded-xl text-xs uppercase tracking-wider inline-block border border-amber-300">
                                    {showCertificateModal.categoryTitle}
                                </span>

                                <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 text-left font-mono text-xs space-y-1 mt-4 shadow-2xs">
                                    <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
                                        <span>PPSR ID: {showCertificateModal.ticketId}</span>
                                        <span>Month: {showCertificateModal.month} {showCertificateModal.year}</span>
                                    </div>
                                    <h4 className="font-black text-slate-900 text-sm">{showCertificateModal.ppsrTitle}</h4>
                                    <div className="text-slate-600 text-xs">Location: <strong>{showCertificateModal.departmentLocation}</strong></div>
                                    <div className="text-rose-700 font-bold text-xs">Verified Red X: {showCertificateModal.rootCause}</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-200 font-sans text-xs">
                                <div className="space-y-1">
                                    <div className="h-9 flex items-end justify-center font-serif italic text-slate-500 font-bold text-xs">
                                        {cftMembers[0]?.name || 'CFT Chairperson'}
                                    </div>
                                    <div className="border-t border-slate-400 pt-1">
                                        <strong className="block font-black text-slate-900 text-xs">CFT Chairperson</strong>
                                        <span className="text-xs text-slate-500">Quality Assurance</span>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <div className="h-9 flex items-end justify-center font-serif italic text-slate-500 font-bold text-xs">
                                        {cftMembers[1]?.name || 'Head of Engineering'}
                                    </div>
                                    <div className="border-t border-slate-400 pt-1">
                                        <strong className="block font-black text-slate-900 text-xs">Head of Engineering</strong>
                                        <span className="text-xs text-slate-500">Technical Steering</span>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <div className="h-9 flex items-end justify-center font-serif italic text-slate-500 font-bold text-xs">
                                        {cftMembers[2]?.name || 'Plant Head'}
                                    </div>
                                    <div className="border-t border-slate-400 pt-1">
                                        <strong className="block font-black text-slate-900 text-xs">Plant Head</strong>
                                        <span className="text-xs text-slate-500">Operations &amp; Quality</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 5. INSPECT PPSR MODAL */}
            {inspectPpsr && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" onClick={() => setInspectPpsr(null)}>
                    <div
                        className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border-2 border-slate-300 overflow-hidden flex flex-col max-h-[90vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
                            <div className="flex items-center space-x-2.5">
                                <FileText className="w-5 h-5 text-indigo-400" />
                                <div>
                                    <span className="text-xs font-mono font-bold text-indigo-300 block uppercase">
                                        INSPECT PPSR DETAILS â€¢ {(inspectPpsr as any).ticketId || inspectPpsr.id}
                                    </span>
                                    <h3 className="text-sm font-black text-white line-clamp-1">{inspectPpsr.title}</h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectPpsr(null)}
                                className="text-slate-400 hover:text-white p-1 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4 font-mono text-xs">
                            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                                <div>Lead Owner: <strong className="text-slate-900">{inspectPpsr.leadOwner || 'CFT Lead'}</strong></div>
                                <div>Location: <strong className="text-slate-900">{inspectPpsr.lineStation}</strong></div>
                                <div>Product: <strong className="text-slate-900">{inspectPpsr.productComponent}</strong></div>
                                <div>Status: <strong className="text-emerald-700">{inspectPpsr.status}</strong></div>
                            </div>

                            <div>
                                <span className="font-black text-slate-500 uppercase text-xs block">Problem Statement:</span>
                                <p className="bg-white border-2 border-slate-200 p-3 rounded-xl text-slate-800 mt-1 font-sans">
                                    {inspectPpsr.problemStatement || inspectPpsr.title}
                                </p>
                            </div>

                            {inspectPpsr.containmentAction && (
                                <div>
                                    <span className="font-black text-slate-500 uppercase text-xs block">Containment Actions:</span>
                                    <p className="bg-white border-2 border-slate-200 p-3 rounded-xl text-slate-800 mt-1 font-sans">
                                        {inspectPpsr.containmentAction}
                                    </p>
                                </div>
                            )}

                            {(inspectPpsr as any).psqTree?.bigXTarget && (
                                <div className="bg-rose-50 border-2 border-rose-300 p-3.5 rounded-2xl">
                                    <span className="font-black text-rose-900 uppercase text-xs block">Verified Red X Root Cause:</span>
                                    <p className="text-rose-950 font-black text-sm mt-0.5">{(inspectPpsr as any).psqTree.bigXTarget}</p>
                                </div>
                            )}
                        </div>

                        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setInspectPpsr(null)}
                                className="bg-slate-900 text-white font-mono font-bold text-xs px-4 py-2 rounded-xl"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
