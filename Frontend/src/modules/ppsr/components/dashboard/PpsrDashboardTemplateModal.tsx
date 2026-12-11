import React, { useEffect } from 'react';
import {
  Database,
  X,
  Download,
  Upload,
  Plus,
  RotateCcw,
  Trash2,
  Save
} from 'lucide-react';
import { Card, Badge, Button, Input, Table, Th, Tr, Td } from '../../../../ui';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../../lib/format';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardTemplateModalProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardTemplateModal: React.FC<PpsrDashboardTemplateModalProps> = ({ data, analytics }) => {
  const {
    showTemplateModal,
    setShowTemplateModal,
    draftPre2026,
    setDraftPre2026,
    fileInputRef,
    handleDownloadPre2026Template,
    handleUploadPre2026Csv,
    handleSaveDraftBaseline,
    handleResetDefaultBaseline
  } = data;

  const { live2026Stats } = analytics;

  useEffect(() => {
    if (!showTemplateModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowTemplateModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showTemplateModal, setShowTemplateModal]);

  if (!showTemplateModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      onClick={() => setShowTemplateModal(false)}
    >
      <Card
        padding="none"
        className="w-[96vw] max-w-6xl max-h-[92vh] shadow-overlay flex flex-col overflow-hidden text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line bg-surface flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-md bg-brand-tint text-brand-ink">
              <Database className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">2026 go-live baseline</Badge>
                <span className="text-xs text-ink-muted">
                  Pre-2026 static baseline vs. 2026+ live stream
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-ink mt-0.5 truncate">
                PPSR 8D pre-2026 baseline template &amp; upload manager
              </h2>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close baseline manager"
            onClick={() => setShowTemplateModal(false)}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-canvas">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="flex flex-col justify-between space-y-3">
              <div>
                <Badge tone="neutral">Step 1 · CSV template</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  Download pre-2026 template (.csv)
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  All 8D data prior to 2026 (2021–2025) is stored as a static baseline. Download the template to populate your plant&apos;s pre-2026 yearly figures in Excel.
                </p>
              </div>
              <Button variant="secondary" icon={Download} className="w-full" onClick={handleDownloadPre2026Template}>
                Download CSV template
              </Button>
            </Card>

            <Card className="flex flex-col justify-between space-y-3">
              <div>
                <Badge tone="info">Step 2 · Upload CSV</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  Upload completed pre-2026 CSV
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  Upload your edited CSV file. Year-on-year closure charts, defect rate benchmarks, and historical savings comparisons update immediately.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleUploadPre2026Csv}
                  className="hidden"
                />
                <Button variant="primary" icon={Upload} className="w-full" onClick={() => fileInputRef.current?.click()}>
                  Select &amp; upload CSV file
                </Button>
              </div>
            </Card>

            <Card stripe="ok" className="flex flex-col justify-between space-y-3">
              <div>
                <Badge tone="ok">Step 3 · 2026+ live stream</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  2026+ live shopfloor integration
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  From <strong className="font-semibold text-ink">2026 onwards</strong>, no upload is needed. Every initiated or closed 8D automatically feeds the 2026 live series.
                </p>
              </div>
              <div className="p-3 rounded-md bg-ok-tint border border-ok/30 text-xs flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-ok-ink font-medium block">2026 live 8Ds</span>
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    {live2026Stats.totalLogged} logged ({live2026Stats.closedCount} closed)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-ok-ink font-medium block">2026 live savings</span>
                  <span className="text-sm font-semibold text-ok-ink tabular-nums">
                    {formatIndianRupeesCompact(live2026Stats.costSavedINR)}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="px-4 py-3 bg-sunken border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Interactive pre-2026 baseline editor
                </h3>
                <p className="text-xs text-ink-muted">
                  Edit cells directly below and click &ldquo;Save baseline&rdquo; to apply changes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => {
                    setDraftPre2026(prev => [
                      ...prev,
                      {
                        year: '2020',
                        totalClosed: 22,
                        activeLeaders: 12,
                        avgResidualDefectPct: 1.65,
                        costSavedINR: 2400000,
                        chassisCount: 8,
                        weldingCount: 6,
                        paintAssemblyCount: 5,
                        machiningCount: 3,
                        repeatCasesEliminated: 6,
                        topProblemSolver: 'Sunita Rao'
                      }
                    ]);
                  }}
                >
                  Add year
                </Button>
                <Button size="sm" variant="danger" icon={RotateCcw} onClick={handleResetDefaultBaseline}>
                  Reset default
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <thead>
                  <tr>
                    <Th>Year</Th>
                    <Th>Data mode</Th>
                    <Th numeric>Closed 8Ds</Th>
                    <Th numeric>Active leaders</Th>
                    <Th numeric>Residual defect %</Th>
                    <Th numeric>Cost saved (₹ INR)</Th>
                    <Th numeric>Chassis</Th>
                    <Th numeric>Welding</Th>
                    <Th numeric>Assembly</Th>
                    <Th>Top problem solver</Th>
                    <Th className="text-center">Remove</Th>
                  </tr>
                </thead>
                <tbody>
                  {draftPre2026.map((row, idx) => (
                    <Tr key={`${row.year}-${idx}`}>
                      <Td>
                        <Input
                          type="text"
                          value={row.year}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, year: val } : r));
                          }}
                          className="w-20 font-semibold"
                        />
                      </Td>
                      <Td>
                        <Badge tone="neutral">Static baseline</Badge>
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.totalClosed}
                          onChange={(e) => {
                            const totalClosed = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, totalClosed } : r));
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.activeLeaders}
                          onChange={(e) => {
                            const activeLeaders = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, activeLeaders } : r));
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          step="0.01"
                          value={row.avgResidualDefectPct}
                          onChange={(e) => {
                            const avgResidualDefectPct = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, avgResidualDefectPct } : r));
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.costSavedINR}
                          onChange={(e) => {
                            const costSavedINR = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, costSavedINR } : r));
                          }}
                          className="w-32"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.chassisCount}
                          onChange={(e) => {
                            const chassisCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, chassisCount } : r));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.weldingCount}
                          onChange={(e) => {
                            const weldingCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, weldingCount } : r));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.paintAssemblyCount}
                          onChange={(e) => {
                            const paintAssemblyCount = Number(e.target.value) || 0;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, paintAssemblyCount } : r));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="text"
                          value={row.topProblemSolver}
                          onChange={(e) => {
                            const topProblemSolver = e.target.value;
                            setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, topProblemSolver } : r));
                          }}
                          className="w-40"
                        />
                      </Td>
                      <Td className="text-center">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          aria-label="Remove baseline row"
                          onClick={() => setDraftPre2026(prev => prev.filter((_, i) => i !== idx))}
                        />
                      </Td>
                    </Tr>
                  ))}

                  <Tr status="ok" className="bg-ok-tint/40 font-medium">
                    <Td className="font-semibold text-ok-ink">2026 YTD</Td>
                    <Td>
                      <Badge tone="ok" dot>Live data</Badge>
                    </Td>
                    <Td numeric className="text-ok-ink">
                      {live2026Stats.closedCount} closed ({live2026Stats.totalLogged} total)
                    </Td>
                    <Td numeric>{live2026Stats.activeLeaders} active</Td>
                    <Td numeric>
                      {live2026Stats.avgResidualDefectPct !== null ? `${live2026Stats.avgResidualDefectPct}%` : 'Pending audit'}
                    </Td>
                    <Td numeric className="text-ok-ink font-semibold">{formatIndianRupees(live2026Stats.costSavedINR)}</Td>
                    <Td numeric>{live2026Stats.chassisCount}</Td>
                    <Td numeric>{live2026Stats.weldingCount}</Td>
                    <Td numeric>{live2026Stats.paintAssemblyCount}</Td>
                    <Td>{live2026Stats.topProblemSolver}</Td>
                    <Td className="text-center text-xs text-ok-ink">Live stream</Td>
                  </Tr>
                </tbody>
              </Table>
            </div>
          </Card>
        </div>

        <div className="px-6 py-3.5 bg-surface border-t border-line flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-ink-muted">
            Format: <strong className="font-semibold text-ink">CSV (Excel compatible)</strong> · Saved to browser storage
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setShowTemplateModal(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              icon={Save}
              onClick={() => {
                handleSaveDraftBaseline();
                setShowTemplateModal(false);
              }}
            >
              Save baseline
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
