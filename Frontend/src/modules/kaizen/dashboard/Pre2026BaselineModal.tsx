import React from 'react';
import { Database, X, Download, Upload, Plus, RotateCcw, Trash2, Save } from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { Badge, Button, Card, Input, Table, Td, Th, Tr } from '../../../ui';
import { Pre2026HistoricalRow } from './dashboardHelpers';

interface Pre2026BaselineModalProps {
  showTemplateModal: boolean;
  setShowTemplateModal: (v: boolean) => void;
  handleDownloadPre2026Template: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleUploadPre2026Csv: (e: React.ChangeEvent<HTMLInputElement>) => void;
  kaizensCount: number;
  live2026Stats: any;
  draftPre2026: Pre2026HistoricalRow[];
  setDraftPre2026: React.Dispatch<React.SetStateAction<Pre2026HistoricalRow[]>>;
  handleResetDefaultBaseline: () => void;
  top3EmployeeToppers: any[];
  handleSaveDraftBaseline: () => void;
}

export function Pre2026BaselineModal(props: Pre2026BaselineModalProps) {
  const {
    showTemplateModal,
    setShowTemplateModal,
    handleDownloadPre2026Template,
    fileInputRef,
    handleUploadPre2026Csv,
    kaizensCount,
    live2026Stats,
    draftPre2026,
    setDraftPre2026,
    handleResetDefaultBaseline,
    top3EmployeeToppers,
    handleSaveDraftBaseline,
  } = props;

  if (!showTemplateModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-surface text-ink rounded-lg w-[96vw] max-w-[1536px] h-[94vh] max-h-[94vh] shadow-overlay border border-line flex flex-col overflow-hidden">
        <div
          data-theme="control-room"
          className="bg-canvas text-ink border-b border-line px-6 py-3.5 flex items-center justify-between shrink-0"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Database className="w-5 h-5 text-brand shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone="ok">2026 baseline</Badge>
                <span className="text-xs text-ink-muted truncate">
                  Pre-2026 historical template and live 2026+ stream
                </span>
              </div>
              <h2 className="text-base font-semibold text-ink mt-0.5 truncate">
                Pre-2026 historical baseline template and upload manager
              </h2>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close modal"
            onClick={() => setShowTemplateModal(false)}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-canvas">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card stripe="brand" className="flex flex-col justify-between gap-3">
              <div>
                <Badge tone="info">Step 1 · Official CSV template</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  Download pre-2026 CSV template
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  All data prior to 2026 (2021–2025) is treated as a static historical baseline. Download the CSV template to edit yearly figures.
                </p>
              </div>
              <Button variant="secondary" icon={Download} onClick={handleDownloadPre2026Template}>
                Download pre-2026 CSV template
              </Button>
            </Card>

            <Card stripe="brand" className="flex flex-col justify-between gap-3">
              <div>
                <Badge tone="info">Step 2 · Upload pre-2026 data</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  Upload completed pre-2026 CSV
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  Upload your edited CSV file here to update year-on-year charts, per-employee density, and historical savings comparisons.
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
                  Select and upload CSV file
                </Button>
              </div>
            </Card>

            <Card stripe="ok" className="flex flex-col justify-between gap-3">
              <div>
                <Badge tone="ok">Step 3 · 2026+ live stream</Badge>
                <h3 className="text-sm font-semibold mt-2 text-ink">
                  2026+ live shopfloor integration
                </h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  From 2026 onwards, submitted and approved Kaizen sheets automatically feed the 2026 YTD live series.
                </p>
              </div>
              <div className="p-3 rounded-md bg-ok-tint border border-line text-xs flex items-center justify-between gap-3">
                <div>
                  <span className="text-ok-ink font-medium block">Live sheets</span>
                  <span className="text-base font-semibold text-ink tabular-nums">{kaizensCount} records</span>
                </div>
                <div className="text-right">
                  <span className="text-ok-ink font-medium block">Live savings</span>
                  <span className="text-base font-semibold text-ok-ink tabular-nums">
                    {formatIndianRupeesCompact(live2026Stats.costSavedINR)}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-3.5 bg-sunken border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Interactive pre-2026 baseline editor
                </h3>
                <p className="text-xs text-ink-muted">
                  Modify historical rows below and click Save and apply baseline.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => {
                    setDraftPre2026((prev) => [
                      ...prev,
                      {
                        year: '2020',
                        totalImplemented: 95,
                        activeEmployees: 180,
                        perEmployee: 0.53,
                        costSavedINR: 1400000,
                        mf1Count: 30,
                        mf2Count: 25,
                        mf3Count: 18,
                        machiningCount: 10,
                        maintenanceCount: 6,
                        qualityCount: 6,
                        topContributor: 'Ramesh Kumar',
                      },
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
                  <tr className="border-b border-line">
                    <Th>Year</Th>
                    <Th>Data mode</Th>
                    <Th>Total Kaizens</Th>
                    <Th>Employees</Th>
                    <Th>Kaizens / emp</Th>
                    <Th>Cost saved (₹)</Th>
                    <Th>MF1</Th>
                    <Th>MF2</Th>
                    <Th>MF3</Th>
                    <Th>Top contributor</Th>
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
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, year: val } : r)));
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Badge tone="info">Static</Badge>
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.totalImplemented}
                          onChange={(e) => {
                            const totalImplemented = Number(e.target.value) || 0;
                            setDraftPre2026((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      totalImplemented,
                                      perEmployee: Number(
                                        (totalImplemented / Math.max(1, r.activeEmployees)).toFixed(2)
                                      ),
                                    }
                                  : r
                              )
                            );
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.activeEmployees}
                          onChange={(e) => {
                            const activeEmployees = Number(e.target.value) || 1;
                            setDraftPre2026((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      activeEmployees,
                                      perEmployee: Number(
                                        (r.totalImplemented / Math.max(1, activeEmployees)).toFixed(2)
                                      ),
                                    }
                                  : r
                              )
                            );
                          }}
                          className="w-20"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          step="0.01"
                          value={row.perEmployee}
                          onChange={(e) => {
                            const perEmployee = Number(e.target.value) || 0;
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, perEmployee } : r)));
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
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, costSavedINR } : r)));
                          }}
                          className="w-28"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.mf1Count}
                          onChange={(e) => {
                            const mf1Count = Number(e.target.value) || 0;
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, mf1Count } : r)));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.mf2Count}
                          onChange={(e) => {
                            const mf2Count = Number(e.target.value) || 0;
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, mf2Count } : r)));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="number"
                          value={row.mf3Count}
                          onChange={(e) => {
                            const mf3Count = Number(e.target.value) || 0;
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, mf3Count } : r)));
                          }}
                          className="w-16"
                        />
                      </Td>
                      <Td>
                        <Input
                          type="text"
                          value={row.topContributor}
                          onChange={(e) => {
                            const topContributor = e.target.value;
                            setDraftPre2026((prev) => prev.map((r, i) => (i === idx ? { ...r, topContributor } : r)));
                          }}
                          className="w-36"
                        />
                      </Td>
                      <Td className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          aria-label={`Remove year ${row.year}`}
                          onClick={() => setDraftPre2026((prev) => prev.filter((_, i) => i !== idx))}
                        />
                      </Td>
                    </Tr>
                  ))}

                  <Tr status="ok" className="bg-ok-tint font-medium">
                    <Td className="font-semibold text-ok-ink">2026 YTD</Td>
                    <Td>
                      <Badge tone="ok" dot>Live (auto)</Badge>
                    </Td>
                    <Td numeric className="text-ok-ink">{live2026Stats.totalImplemented}</Td>
                    <Td numeric>{live2026Stats.activeEmployees} active</Td>
                    <Td numeric>{live2026Stats.perEmployee}</Td>
                    <Td numeric className="text-ok-ink font-semibold">
                      {formatIndianRupees(live2026Stats.costSavedINR)}
                    </Td>
                    <Td numeric>{live2026Stats.mf1Count}</Td>
                    <Td numeric>{live2026Stats.mf2Count}</Td>
                    <Td numeric>{live2026Stats.mf3Count}</Td>
                    <Td>{top3EmployeeToppers[0]?.name || 'Ramesh Kumar'}</Td>
                    <Td className="text-center text-xs text-ok-ink">Live</Td>
                  </Tr>
                </tbody>
              </Table>
            </div>
          </Card>
        </div>

        <div className="px-6 py-3.5 bg-surface border-t border-line flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <span className="text-xs text-ink-muted">
            Format: CSV (Excel compatible) · Stored locally in browser storage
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
              Save and apply baseline
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
