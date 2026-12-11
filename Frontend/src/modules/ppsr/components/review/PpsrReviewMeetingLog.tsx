import React from 'react';
import { PpsrMeetingLog, PpsrReport } from '../../../../types';
import { Calendar, History, Plus, X } from 'lucide-react';

interface PpsrReviewMeetingLogProps {
  meetings: PpsrMeetingLog[];
  reports: PpsrReport[];
  setShowAddMeeting: (v: boolean) => void;
}

export function PpsrReviewMeetingLog({
  meetings,
  reports,
  setShowAddMeeting,
}: PpsrReviewMeetingLogProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-2xs space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-sm font-black uppercase tracking-tight font-mono text-slate-800 flex items-center gap-2">
            <span>ðŸ¤ Steering Committee Review Meeting Minutes</span>
          </h3>
        </div>
        <button
          onClick={() => setShowAddMeeting(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider font-mono py-2 px-4 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Log Meeting Minutes</span>
        </button>
      </div>

      <div className="space-y-4">
        {(meetings || []).length === 0 ? (
          <div className="text-center py-12 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
            <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-400 uppercase font-mono">No meeting logs recorded yet</p>
            <p className="text-xs text-slate-400 mt-1">Click the button above to log your first meeting.</p>
          </div>
        ) : (
          (meetings || []).map((mtg, idx) => (
            <div key={mtg.id} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl relative overflow-hidden hover:border-slate-300 transition">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-3 mb-3">
                <div className="flex items-center space-x-2">
                  <span className="bg-slate-200 text-slate-700 text-xs font-black px-2.5 py-1 rounded-md font-mono uppercase">
                    Session #{(meetings || []).length - idx}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-600 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {mtg.meetingDate}
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-400 font-bold uppercase">
                  Next Review: {mtg.nextReviewDate || 'TBD'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-1">
                  <span className="text-xs font-bold text-slate-400 uppercase font-mono block">Chairperson / Lead</span>
                  <span className="text-xs font-black text-slate-700 block">{mtg.chairperson}</span>
                  <span className="text-xs font-bold text-slate-400 uppercase font-mono block pt-1">Attendees</span>
                  <span className="text-xs font-bold text-slate-500 block leading-tight">{mtg.attendees}</span>
                </div>

                <div className="md:col-span-8 space-y-2 border-t md:border-t-0 md:border-l border-slate-200/80 md:pl-4">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase font-mono block">Key Decisions &amp; Action Log</span>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium mt-0.5">{mtg.keyDiscussionPoints}</p>
                  </div>

                  {mtg.discussedPpsrIds && mtg.discussedPpsrIds.length > 0 && (
                    <div className="pt-1">
                      <span className="text-xs font-bold text-slate-400 uppercase font-mono block mb-1">Reviewed PPSRs</span>
                      <div className="flex flex-wrap gap-1.5">
                        {mtg.discussedPpsrIds.map(pid => {
                          const r = reports.find(report => report.id === pid);
                          return r ? (
                            <span key={pid} className="bg-violet-50 text-violet-700 border border-violet-100 text-xs font-black px-2 py-0.5 rounded-md font-mono">
                              {r.ppsrNo}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface PpsrReviewAddMeetingModalProps {
  reports: PpsrReport[];
  mtgDate: string;
  setMtgDate: (v: string) => void;
  mtgNextReviewDate: string;
  setMtgNextReviewDate: (v: string) => void;
  mtgChairperson: string;
  setMtgChairperson: (v: string) => void;
  mtgAttendees: string;
  setMtgAttendees: (v: string) => void;
  mtgSelectedPpsrIds: string[];
  setMtgSelectedPpsrIds: (v: string[]) => void;
  mtgKeyDiscussionPoints: string;
  setMtgKeyDiscussionPoints: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PpsrReviewAddMeetingModal({
  reports,
  mtgDate,
  setMtgDate,
  mtgNextReviewDate,
  setMtgNextReviewDate,
  mtgChairperson,
  setMtgChairperson,
  mtgAttendees,
  setMtgAttendees,
  mtgSelectedPpsrIds,
  setMtgSelectedPpsrIds,
  mtgKeyDiscussionPoints,
  setMtgKeyDiscussionPoints,
  onClose,
  onSubmit,
}: PpsrReviewAddMeetingModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-fade-in">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <span className="font-mono text-xs font-bold text-slate-300">LOG MINUTES OF REVIEW MEETING</span>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition p-1 bg-slate-800 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Meeting Date *</label>
              <input
                type="date"
                required
                value={mtgDate}
                onChange={(e) => setMtgDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Next Review Date</label>
              <input
                type="date"
                value={mtgNextReviewDate}
                onChange={(e) => setMtgNextReviewDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Meeting Chairperson / Lead *</label>
            <input
              type="text"
              required
              value={mtgChairperson}
              onChange={(e) => setMtgChairperson(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Attendees *</label>
            <input
              type="text"
              required
              value={mtgAttendees}
              onChange={(e) => setMtgAttendees(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Associate Reviewed PPSRs</label>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-2 max-h-[110px] overflow-y-auto">
              {reports.map(r => (
                <label key={r.id} className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mtgSelectedPpsrIds.includes(r.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setMtgSelectedPpsrIds([...mtgSelectedPpsrIds, r.id]);
                      } else {
                        setMtgSelectedPpsrIds(mtgSelectedPpsrIds.filter(id => id !== r.id));
                      }
                    }}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <span>{r.ppsrNo}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Key Decisions &amp; Action Plan *</label>
            <textarea
              required
              rows={4}
              placeholder="Record review findings, audit approvals, and next actions..."
              value={mtgKeyDiscussionPoints}
              onChange={(e) => setMtgKeyDiscussionPoints(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 resize-none"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider font-mono px-5 py-2 rounded-xl transition"
            >
              Save Minutes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
