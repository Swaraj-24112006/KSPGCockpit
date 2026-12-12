import { useEffect, useState } from 'react';
import { ArrowLeft, FileSpreadsheet, LogOut, Settings } from 'lucide-react';
import { AuthUser, getAccessToken } from '../../lib/auth';
import {
  getDailyMdRoleBadge,
  getUserDailyMdMiniFactory,
  getUserDailyMdRole,
} from '../../lib/rbac';
import { Badge, Button, Dialog, Field } from '../../ui';
import DailyMdReportApp from './DailyMdReportApp';

export interface DailyMdReportModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

const DAILY_MD_API_BASE =
  (import.meta as any)?.env?.VITE_DAILY_MD_API_URL?.replace(/\/+$/, '') || '/api/daily-md';

export default function DailyMdReportModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: DailyMdReportModuleProps) {
  const effectiveRole = getUserDailyMdRole(currentUser);
  const roleBadge = getDailyMdRoleBadge(effectiveRole);
  const scopedMf = getUserDailyMdMiniFactory(currentUser);
  const isCoordinatorOrSuper =
    effectiveRole === 'coordinator' ||
    effectiveRole === 'superadmin' ||
    Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');

  const [showSettings, setShowSettings] = useState(false);
  const [defaultRefDate, setDefaultRefDate] = useState('');
  const [reportingPeriodMonth, setReportingPeriodMonth] = useState('');
  const [lockPeriodUploads, setLockPeriodUploads] = useState(false);
  const [settingsNotes, setSettingsNotes] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!showSettings || !isCoordinatorOrSuper) return;
    const token = getAccessToken();
    fetch(`${DAILY_MD_API_BASE}/system_settings`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.settings) {
          setDefaultRefDate(json.settings.default_ref_date || '');
          setReportingPeriodMonth(json.settings.reporting_period_month || '');
          setLockPeriodUploads(Boolean(json.settings.lock_previous_period_uploads));
          setSettingsNotes(json.settings.notes || '');
        }
      })
      .catch(() => {});
  }, [showSettings, isCoordinatorOrSuper]);

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const token = getAccessToken();
      const res = await fetch(`${DAILY_MD_API_BASE}/system_settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          default_ref_date: defaultRefDate,
          reporting_period_month: reportingPeriodMonth,
          lock_previous_period_uploads: lockPeriodUploads,
          notes: settingsNotes,
        }),
      });
      if (res.ok) {
        setSettingsMsg('System settings saved.');
      } else {
        const err = await res.json().catch(() => null);
        setSettingsMsg(err?.error || 'Failed to save settings.');
      }
    } catch {
      setSettingsMsg('Unable to reach Daily MD Report backend.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Cockpit Integration Header */}
      <header
        data-theme="control-room"
        className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between shrink-0 z-50"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={onBackToLanding}
            title="Return to KSPG Cockpit"
          >
            Back to Cockpit
          </Button>
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-brand shrink-0 hidden sm:inline" strokeWidth={1.75} />
            <h1 className="text-sm font-semibold text-ink truncate">
              Daily MD Report &amp; Executive MIS
            </h1>
          </div>
          <Badge tone={effectiveRole === 'coordinator' || effectiveRole === 'superadmin' ? 'ok' : 'info'}>
            {roleBadge.label}
          </Badge>
          {effectiveRole === 'mf_manager' && scopedMf && (
            <Badge tone="warn">Scope: {scopedMf} only</Badge>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isCoordinatorOrSuper && (
            <Button
              variant="secondary"
              size="sm"
              icon={Settings}
              onClick={() => {
                setSettingsMsg(null);
                setShowSettings(true);
              }}
              title="Configure Daily MD Report system settings"
            >
              Settings
            </Button>
          )}

          {currentUser?.is_superadmin && (
            <Badge tone="danger" className="hidden sm:inline-flex">
              SuperAdmin Master
            </Badge>
          )}

          {onNavigateToSuperadmin && currentUser?.is_superadmin && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateToSuperadmin}
              title="Return to SuperAdmin Control Center"
            >
              SuperAdmin
            </Button>
          )}

          <span className="text-xs text-ink-muted hidden sm:inline">
            {currentUser?.full_name || currentUser?.username}
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon={LogOut}
            onClick={onLogout}
            title="Logout"
            aria-label="Logout"
          />
        </div>
      </header>

      {/* Untouched Daily MD Report Frontend */}
      <DailyMdReportApp />

      {/* Coordinator System Settings Dialog */}
      <Dialog
        open={showSettings}
        onClose={() => setShowSettings(false)}
        title="Daily MD Report system settings"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setShowSettings(false)}>
              Close
            </Button>
            <Button variant="primary" size="sm" loading={savingSettings} onClick={handleSaveSettings}>
              Save settings
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-ink-muted">
            Configure reporting-period rules and default reference date.
          </p>
          <Field label="Default reference date (YYYY-MM-DD)">
            <input
              type="text"
              value={defaultRefDate}
              onChange={(e) => setDefaultRefDate(e.target.value)}
              placeholder="e.g. 2026-12-10"
              className="w-full h-9 rounded-md border border-line bg-surface px-3 text-sm text-ink"
            />
          </Field>
          <Field label="Active reporting period (YYYY-MM)">
            <input
              type="text"
              value={reportingPeriodMonth}
              onChange={(e) => setReportingPeriodMonth(e.target.value)}
              placeholder="e.g. 2026-12"
              className="w-full h-9 rounded-md border border-line bg-surface px-3 text-sm text-ink"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={lockPeriodUploads}
              onChange={(e) => setLockPeriodUploads(e.target.checked)}
            />
            <span>Lock Demand Planner plan uploads for closed reporting periods</span>
          </label>
          <Field label="Administrator notes">
            <textarea
              value={settingsNotes}
              onChange={(e) => setSettingsNotes(e.target.value)}
              rows={2}
              className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink"
            />
          </Field>
          {settingsMsg && <p className="text-xs text-ink-muted">{settingsMsg}</p>}
        </div>
      </Dialog>
    </div>
  );
}
