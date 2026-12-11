import { useState } from 'react';
import { AuthUser, logout as authLogout } from '../../lib/auth';
import { getRoleBadge, RoleCategory, hasModuleAccess } from '../../lib/rbac';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { PageHeader } from '../../ui';
import { Kaizen, RedFlag, FiveSAudit, SafetyIncident, PpsrReport } from '../../types';
import { formatIndianRupeesCompact } from '../../utils';
import {
  BarChart3,
  Lightbulb,
  Compass,
  Sparkles,
  Flag,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Bell,
  HelpCircle,
  X,
  Cpu,
  Layers,
  Trophy,
  Vote,
  CheckCircle2,
  Activity,
  Building,
  ShieldCheck,
  TrendingUp,
  Award
} from 'lucide-react';
import { buildSfcApps } from './sfcApps';
import { SfcDashboardModals } from './SfcDashboardModals';

export interface SfcDashboardProps {
  currentUser?: AuthUser | null;
  kaizens: Kaizen[];
  redFlags: RedFlag[];
  fiveSAudits: FiveSAudit[];
  safetyIncidents: SafetyIncident[];
  ppsrReports: PpsrReport[];
  onNavigateToModule: (module: 'kaizen' | 'redflag' | 'fives' | 'safety' | 'ppsr' | 'cft-awards', subAction?: string) => void;
  onBackToLanding?: () => void;
  onLogout?: () => void;
  onNavigateToSuperadmin?: () => void;
}

export default function SfcDashboard({
  currentUser,
  kaizens,
  redFlags,
  fiveSAudits,
  safetyIncidents,
  ppsrReports,
  onNavigateToModule,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: SfcDashboardProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety'>('all');
  const [deniedModal, setDeniedModal] = useState<{ moduleName: string } | null>(null);

  const handleLaunchApp = (appId: 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety' | 'cft-awards', appName: string) => {
    if (!hasModuleAccess(currentUser, appId)) {
      setDeniedModal({ moduleName: appName });
      return;
    }
    onNavigateToModule(appId);
  };

  const userRole: RoleCategory = currentUser?.role_category || 'initiator';
  const roleBadge = getRoleBadge(userRole);
  const isSuperadmin = Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');

  // Calculations for live metrics
  const approvedKaizens = kaizens.filter(k => k.status === 'Approved' || k.status === 'Good Point').length;
  const pendingKaizens = kaizens.filter(k => k.status === 'Pending').length;
  const totalKaizenSavings = kaizens.reduce((sum, k) => sum + (k.costSave || 0), 0);

  const openRedFlags = redFlags.filter(r => r.status === 'Open' || r.status === 'In-Progress');
  const closedRedFlagsCount = redFlags.filter(r => r.status === 'Closed').length;

  const avgFiveSScore = fiveSAudits.length > 0
    ? Math.round(fiveSAudits.reduce((sum, a) => sum + a.totalScore, 0) / fiveSAudits.length)
    : 0;

  const openSafetyCount = safetyIncidents.filter(s => s.status === 'Open').length;
  const activePpsrCount = ppsrReports.filter(p => p.status !== 'Closed').length;

  const handleLogout = async () => {
    await authLogout();
    onLogout?.();
  };

  const sfcApps = buildSfcApps({
    totalKaizenSavings,
    approvedKaizens,
    pendingKaizens,
    kaizensCount: kaizens.length,
    activePpsrCount,
    avgFiveSScore,
    fiveSAuditsCount: fiveSAudits.length,
    redFlagsCount: redFlags.length,
    openRedFlagsCount: openRedFlags.length,
    closedRedFlagsCount,
    openSafetyCount,
  });

  const filteredApps = activeFilter === 'all'
    ? sfcApps
    : sfcApps.filter((app) => app.id === activeFilter);

  return (
    <div className="text-[#F2F2F2] antialiased min-h-screen flex flex-col relative overflow-x-hidden bg-[#0E1626] selection:bg-[#4C7FFF]/30 selection:text-[#F2F2F2]">
      {/* Dynamic Background Glow Atmosphere (Matching KSPG Cockpit and DWM Dashboard) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-[#191B40] via-[#191B40]/40 to-transparent rounded-full blur-3xl opacity-70" />
        <div className="absolute top-1/3 -left-48 w-[600px] h-[600px] bg-[#191B40]/50 rounded-full blur-[120px] opacity-50" />
        <div className="absolute bottom-10 -right-48 w-[700px] h-[600px] bg-[#191B40]/60 rounded-full blur-[130px] opacity-50" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-radial from-[#191B40]/30 to-transparent rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Top Navigation Shell */}
      <header className="bg-[#191B40]/80 backdrop-blur-2xl border-b border-[#F2F2F2]/10 shadow-[0_4px_30px_rgba(14,22,38,0.7)] flex justify-between items-center w-full px-6 md:px-12 h-16 z-40 sticky top-0">
        {/* Left Branding & Breadcrumb */}
        <div className="flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#191B40] to-[#4C7FFF] border border-[#4C7FFF]/40 flex items-center justify-center text-[#F2F2F2] shadow-lg shadow-[#191B40]/60">
            <BarChart3 className="w-5 h-5 text-[#4C7FFF]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-[#F2F2F2] font-['Hanken_Grotesk']">
                SFC Cockpit
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1.5" />
                ONLINE
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-mono text-[#F2F2F2]/60">
              {onBackToLanding && (
                <>
                  <button
                    onClick={onBackToLanding}
                    className="hover:text-[#4C7FFF] hover:underline transition cursor-pointer"
                  >
                    KSPG Gateway
                  </button>
                  <span>/</span>
                </>
              )}
              <span className="text-[#4C7FFF] font-semibold">Shop Floor Control Intelligence</span>
            </div>
          </div>
        </div>

        {/* Center Nav / Category Filter Buttons */}
        <nav className="hidden lg:flex items-center gap-2 font-mono text-xs font-semibold bg-[#0E1626]/70 p-1 rounded-xl border border-[#F2F2F2]/10">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'all'
                ? 'bg-[#4C7FFF]/20 text-[#4C7FFF] border border-[#4C7FFF]/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Apps ({sfcApps.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter('kaizen')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'kaizen'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 text-emerald-400" />
            <span>Kaizen</span>
          </button>
          <button
            onClick={() => setActiveFilter('ppsr')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'ppsr'
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-violet-400" />
            <span>PPSR 8D</span>
          </button>
          <button
            onClick={() => setActiveFilter('fives')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'fives'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>5S Audits</span>
          </button>
          <button
            onClick={() => setActiveFilter('redflag')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'redflag'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <Flag className="w-3.5 h-3.5 text-rose-400" />
            <span>Red Flag</span>
          </button>
          <button
            onClick={() => setActiveFilter('safety')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeFilter === 'safety'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                : 'text-[#F2F2F2]/60 hover:text-[#F2F2F2]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Safety</span>
          </button>
        </nav>

        {/* Right Controls & User Info */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Back to Cockpit button */}
          {onBackToLanding && (
            <button
              onClick={onBackToLanding}
              className="font-mono text-xs text-[#F2F2F2] border border-[#F2F2F2]/20 bg-[#0E1626] px-3 py-1.5 rounded-xl hover:bg-[#4C7FFF] hover:text-[#F2F2F2] hover:border-[#4C7FFF] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm font-bold"
              title="Return to Main Cockpit"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">COCKPIT</span>
            </button>
          )}

          {/* User Role Badge */}
          {currentUser && (
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0E1626]/80 border border-[#F2F2F2]/10 text-xs shadow-inner">
              <div className="w-6 h-6 rounded-lg bg-[#4C7FFF] text-[#F2F2F2] flex items-center justify-center font-bold text-xs shadow-sm">
                {currentUser.full_name?.[0] || currentUser.username?.[0] || 'U'}
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="font-bold text-[#F2F2F2] text-xs truncate max-w-[120px]">
                  {currentUser.full_name || currentUser.username}
                </span>
                <span className="text-xs font-mono text-[#F2F2F2]/60">
                  {roleBadge.label}
                </span>
              </div>
            </div>
          )}

          {/* SuperAdmin Portal Button (Visible only to SuperAdmins) */}
          {isSuperadmin && onNavigateToSuperadmin && (
            <button
              onClick={onNavigateToSuperadmin}
              className="font-mono text-xs text-rose-300 border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 rounded-xl hover:bg-rose-600 hover:text-[#F2F2F2] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm font-bold"
              title="SuperAdmin Platform Governance"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SUPERADMIN</span>
            </button>
          )}

          {/* Notifications button */}
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="font-mono text-xs text-[#F2F2F2] border border-[#F2F2F2]/20 bg-[#191B40] px-3 py-1.5 rounded-xl hover:bg-[#4C7FFF] hover:text-[#F2F2F2] hover:border-[#4C7FFF] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="System Notifications"
          >
            <Bell className="w-3.5 h-3.5 text-[#4C7FFF]" />
            <span className="hidden sm:inline">ALERTS</span>
          </button>

          {/* Help button */}
          <button
            onClick={() => setShowHelp(true)}
            className="p-2 text-[#F2F2F2]/60 hover:text-[#F2F2F2] hover:bg-[#191B40] rounded-xl transition-colors cursor-pointer border border-transparent hover:border-[#F2F2F2]/10"
            title="SFC Architecture Documentation"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Logout button */}
          {onLogout && (
            <button
              onClick={handleLogout}
              className="font-mono text-xs text-rose-300 border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 rounded-xl hover:bg-rose-600 hover:text-[#F2F2F2] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs font-semibold"
              title="End Session & Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">LOGOUT</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow flex flex-col items-center justify-start relative z-10 px-6 md:px-12 py-10 md:py-14">
        {/* Hero Section */}
        <div className="w-full max-w-[1240px] mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F2F2F2]/10 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold text-[#4C7FFF] uppercase tracking-widest bg-[#4C7FFF]/10 border border-[#4C7FFF]/30 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" />
                SFC ECOSYSTEM • 5 APPLICATIONS
              </span>
              <span className="text-[#F2F2F2]/40 text-xs font-mono hidden sm:inline">• Shop Floor Control Suite</span>
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-[#F2F2F2] font-['Hanken_Grotesk'] tracking-tight">
              Shop Floor Control (SFC) Intelligence
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {onBackToLanding && (
              <button
                onClick={onBackToLanding}
                className="font-mono text-xs font-bold px-4 py-2.5 rounded-xl bg-[#191B40] hover:bg-[#4C7FFF] text-[#F2F2F2] border border-[#F2F2F2]/15 hover:border-[#4C7FFF] transition-all flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>← BACK TO COCKPIT</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Apps Grid (Matching exact style of SFC, DWM, and MPS cards) */}
        <div data-theme="control-room" className="max-w-[1240px] w-full mb-6">
          <PageHeader
            title="Shop Floor Control"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-[1240px] w-full mb-8">
          {filteredApps.map((app) => {
            const AppIcon = app.icon;
            return (
              <div
                key={app.id}
                className={`bg-[#191B40]/90 backdrop-blur-2xl p-7 relative group flex flex-col h-full rounded-2xl border-2 ${app.theme.border} ${app.theme.shadow} ${app.theme.hoverShadow} transition-all duration-300 hover:-translate-y-1`}
              >
                {/* HUD Corner Brackets */}
                <div className={`absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 ${app.theme.hudBorder} rounded-tl`} />
                <div className={`absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 ${app.theme.hudBorder} rounded-tr`} />
                <div className={`absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 ${app.theme.hudBorder} rounded-bl`} />
                <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 ${app.theme.hudBorder} rounded-br`} />

                <div className="flex justify-between items-start mb-5 border-b border-[#F2F2F2]/10 pb-4">
                  <div>
                    <span
                      className={`font-mono text-xs font-bold ${app.theme.badgeText} ${app.theme.badgeBg} px-2.5 py-1 rounded-md border ${app.theme.badgeBorder} mb-2 inline-flex items-center gap-1.5`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${app.theme.pingBg} animate-ping`} />
                      {app.badge}
                    </span>
                    <h2 className="text-xl md:text-2xl font-black text-[#F2F2F2] font-['Hanken_Grotesk'] mt-1">
                      {app.name}
                    </h2>
                    <span className="text-xs font-mono text-[#F2F2F2]/50 tracking-wider uppercase block mt-0.5">
                      {app.categoryLabel}
                    </span>
                  </div>
                  <div
                    className={`p-3 rounded-xl ${app.theme.iconBg} ${app.theme.iconText} border ${app.theme.iconBorder} ${app.theme.iconHoverBg} group-hover:text-[#F2F2F2] transition-colors duration-300 shadow-md`}
                  >
                    <AppIcon className="w-7 h-7" />
                  </div>
                </div>

                <p className="text-[#F2F2F2]/80 text-sm flex-grow mb-6 leading-relaxed">
                  {app.description}
                </p>

                {/* Feature / Stat pill row */}
                <div className="grid grid-cols-2 gap-2 mb-6 font-mono text-xs">
                  {app.pills.map((pill, idx) => (
                    <div
                      key={idx}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0E1626]/70 border border-[#F2F2F2]/10 text-[#F2F2F2]/90 flex items-center gap-1.5 truncate"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${pill.dotColor} shrink-0`} />
                      <span className="truncate">{pill.label}</span>
                    </div>
                  ))}
                </div>

                {/* Launch Button */}
                <button
                  id={`launch-${app.id}-btn`}
                  onClick={() => handleLaunchApp(app.id, app.name)}
                  className={`w-full py-3.5 font-mono text-xs font-bold uppercase tracking-wider rounded-xl bg-gradient-to-r ${app.theme.gradient} ${app.theme.gradientHover} active:scale-[0.99] text-[#F2F2F2] shadow-lg ${app.theme.btnShadow} flex justify-center items-center gap-2 transition-all transform group-hover:translate-x-0.5 cursor-pointer border border-[#F2F2F2]/20`}
                >
                  <span>{app.launchLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Featured Monthly CFT Awards Banner Card */}
        <div className="w-full max-w-[1240px] bg-[#191B40]/90 backdrop-blur-2xl p-6 md:p-8 relative group rounded-2xl border-2 border-amber-500/60 shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(245,158,11,0.2)] hover:shadow-[0_20px_60px_rgba(245,158,11,0.3)] transition-all duration-300">
          {/* HUD Corner Brackets */}
          <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-amber-500 rounded-tl" />
          <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-amber-500 rounded-tr" />
          <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-amber-500 rounded-bl" />
          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-amber-500 rounded-br" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center space-x-2 bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold px-2.5 py-1 rounded-md uppercase tracking-wider font-mono">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Monthly CFT Excellence Awards</span>
              </div>
              <h3 className="text-xl md:text-2xl font-black font-['Hanken_Grotesk'] tracking-tight text-[#F2F2F2]">
                🏆 Monthly Evaluation &amp; Committee Voting Terminal
              </h3>
            </div>

            <button
              type="button"
              onClick={() => handleLaunchApp('cft-awards', 'Monthly CFT Excellence Awards')}
              className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-[0.99] text-[#F2F2F2] font-mono text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/30 transition-all flex items-center justify-center gap-2 border border-[#F2F2F2]/20 shrink-0 cursor-pointer"
            >
              <Vote className="w-4 h-4" />
              <span>OPEN CFT VOTING TERMINAL</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      <SfcDashboardModals
        toastMessage={toastMessage}
        onDismissToast={() => setToastMessage(null)}
        showNotifications={showNotifications}
        onCloseNotifications={() => setShowNotifications(false)}
        showHelp={showHelp}
        onCloseHelp={() => setShowHelp(false)}
        approvedKaizens={approvedKaizens}
        activePpsrCount={activePpsrCount}
        openRedFlagsCount={openRedFlags.length}
        openSafetyCount={openSafetyCount}
        currentUser={currentUser}
        roleLabel={roleBadge.label}
      />
      {/* Modern High-Tech Footer */}
      <footer className="bg-[#191B40]/90 backdrop-blur-md font-mono text-xs border-t border-[#F2F2F2]/10 flex flex-col sm:flex-row justify-between items-center w-full px-6 md:px-12 py-4 z-40 relative gap-3 sm:gap-0">
        <div className="flex items-center gap-2 text-[#F2F2F2]/60">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
          <span>© 2026 KSPG SHOP FLOOR CONTROL (SFC) | 5 SUITE APPS ONLINE</span>
        </div>
        <div className="flex gap-6 text-[#F2F2F2]/60 font-semibold">
          {onBackToLanding && (
            <button onClick={onBackToLanding} className="text-[#4C7FFF] hover:underline cursor-pointer">
              ← BACK TO MAIN COCKPIT
            </button>
          )}
          <span className="hover:text-[#F2F2F2] transition-colors cursor-pointer">SECURITY PROTOCOL</span>
        </div>
      </footer>
      {/* Access Denied Modal */}
      <AccessDeniedModal
        isOpen={Boolean(deniedModal)}
        moduleName={deniedModal?.moduleName || ''}
        onClose={() => setDeniedModal(null)}
      />
    </div>
  );
}

