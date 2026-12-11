import { Bell, CheckCircle2, Cpu, Flag, HelpCircle, X } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';

interface SfcDashboardModalsProps {
  toastMessage: string | null;
  onDismissToast: () => void;
  showNotifications: boolean;
  onCloseNotifications: () => void;
  showHelp: boolean;
  onCloseHelp: () => void;
  approvedKaizens: number;
  activePpsrCount: number;
  openRedFlagsCount: number;
  openSafetyCount: number;
  currentUser?: AuthUser | null;
  roleLabel: string;
}

export function SfcDashboardModals({
  toastMessage,
  onDismissToast,
  showNotifications,
  onCloseNotifications,
  showHelp,
  onCloseHelp,
  approvedKaizens,
  activePpsrCount,
  openRedFlagsCount,
  openSafetyCount,
  currentUser,
  roleLabel,
}: SfcDashboardModalsProps) {
  return (
    <>
      {toastMessage && (
        <div className="fixed bottom-16 right-8 z-50 bg-[#191B40] text-[#F2F2F2] px-5 py-3.5 rounded-2xl shadow-2xl border border-[#4C7FFF]/40 flex items-center gap-3 animate-fade-in text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-[#4C7FFF] animate-ping" />
          <span>{toastMessage}</span>
          <button onClick={() => onDismissToast()} className="text-[#F2F2F2]/60 hover:text-[#F2F2F2] ml-2 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Notifications Drawer / Modal */}
      {showNotifications && (
        <div className="fixed inset-0 bg-[#0E1626]/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#191B40] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#F2F2F2]/15 text-[#F2F2F2]">
            <div className="flex justify-between items-center pb-4 border-b border-[#F2F2F2]/10">
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5 text-[#4C7FFF]" />
                <h3 className="font-bold text-[#F2F2F2] text-base font-['Hanken_Grotesk']">
                  SFC System Status
                </h3>
              </div>
              <button onClick={() => onCloseNotifications()} className="text-[#F2F2F2]/60 hover:text-[#F2F2F2] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-4 space-y-3 font-mono text-xs">
              <div className="p-3.5 bg-[#0E1626]/90 border border-emerald-500/30 rounded-2xl text-emerald-300">
                <div className="font-bold mb-0.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Kaizen &amp; PPSR Engines: Operational</span>
                </div>
                <div className="text-xs text-[#F2F2F2]/70 mt-1">
                  {approvedKaizens} Kaizens approved • {activePpsrCount} active PPSR problem solvers.
                </div>
              </div>
              <div className="p-3.5 bg-[#0E1626]/90 border border-rose-500/30 rounded-2xl text-rose-300">
                <div className="font-bold mb-0.5 flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-rose-400" />
                  <span>Quality Red Flags &amp; Safety</span>
                </div>
                <div className="text-xs text-[#F2F2F2]/70 mt-1">
                  {openRedFlagsCount} open quality alerts • {openSafetyCount} active safety hazards.
                </div>
              </div>
              <div className="p-3.5 bg-[#0E1626]/90 border border-[#4C7FFF]/30 rounded-2xl text-[#4C7FFF]">
                <div className="font-bold mb-0.5 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-[#4C7FFF]" />
                  <span>Single Sign-On Valid</span>
                </div>
                <div className="text-xs text-[#F2F2F2]/70 mt-1">
                  Authenticated as {currentUser?.username || 'User'} ({roleLabel}).
                </div>
              </div>
            </div>
            <button
              onClick={() => onCloseNotifications()}
              className="w-full py-3 bg-[#0E1626] text-[#F2F2F2] border border-[#F2F2F2]/20 hover:bg-[#4C7FFF] hover:border-[#4C7FFF] rounded-xl font-bold text-xs transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 bg-[#0E1626]/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#191B40] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#F2F2F2]/15 text-[#F2F2F2]">
            <div className="flex justify-between items-center pb-4 border-b border-[#F2F2F2]/10">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-[#4C7FFF]" />
                <h3 className="font-bold text-[#F2F2F2] text-base font-['Hanken_Grotesk']">
                  SFC Intelligence Architecture
                </h3>
              </div>
              <button onClick={() => onCloseHelp()} className="text-[#F2F2F2]/60 hover:text-[#F2F2F2] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm text-[#F2F2F2]/80 leading-relaxed font-sans">
              <ul className="list-disc list-inside space-y-2 text-xs font-mono bg-[#0E1626]/80 p-3.5 rounded-2xl border border-[#F2F2F2]/10 text-[#F2F2F2]/90">
                <li>
                  <strong className="text-emerald-400">Kaizen:</strong> Continuous improvement suggestions, financial savings tracking, and committee audits.
                </li>
                <li>
                  <strong className="text-violet-400">PPSR:</strong> Practical Problem Solving Reports with 5-Whys root-cause and 8D containment.
                </li>
                <li>
                  <strong className="text-sky-400">5S Audits:</strong> Digital workplace organization across Sort, Set in Order, Shine, Standardize, Sustain.
                </li>
                <li>
                  <strong className="text-rose-400">Red Flag:</strong> Rapid line-stop alert escalation and defect containment resolution.
                </li>
                <li>
                  <strong className="text-amber-400">Safety:</strong> Unsafe acts &amp; conditions logging, near-misses, and zero-injury streak tracking.
                </li>
              </ul>
            </div>
            <button
              onClick={() => onCloseHelp()}
              className="w-full py-3 bg-[#4C7FFF] hover:bg-[#366CEC] text-[#F2F2F2] rounded-xl font-bold text-xs transition cursor-pointer shadow-lg shadow-[#4C7FFF]/20"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
