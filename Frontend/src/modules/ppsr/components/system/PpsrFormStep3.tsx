import React from 'react';
import { Eye, Plus, Star, Target, Trash2, X } from 'lucide-react';
import { PsqTreeData, StandardWorksheetRow } from '../../../../types';
import { Badge, Banner, Button, Card, Field, Input, Select } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import IshikawaFishbone from '../../IshikawaFishbone';
import { PsqEliminationTree } from '../../PsqEliminationTree';
import { normalizeIshikawaCat } from '../../hooks/ppsrWizardHelpers';

interface PpsrFormStep3Props {
  title: string;
  problemStatement: string;
  plant: string;
  lineStation: string;
  productComponent: string;
  amountDefects: string;
  causeLocalizationApproach: 'fishbone' | 'psq' | 'both';
  setCauseLocalizationApproach: (v: 'fishbone' | 'psq' | 'both') => void;
  psqTreeData: PsqTreeData;
  setPsqTreeData: (v: PsqTreeData) => void;
  standardWorksheet: StandardWorksheetRow[];
  setStandardWorksheet: (v: StandardWorksheetRow[]) => void;
  showFishbonePreview: boolean;
  setShowFishbonePreview: React.Dispatch<React.SetStateAction<boolean>>;
  ishikawaPoints: Record<string, string[]>;
  ishikawaRootCauses: Array<{ category: string; text: string }>;
  highlightCategory: string;
  setHighlightCategory: (v: string) => void;
  highlightProblemInput: string;
  setHighlightProblemInput: (v: string) => void;
  handleAddIshikawaPoint: (cat: string) => void;
  handleUpdateIshikawaPoint: (cat: string, idx: number, val: string) => void;
  handleRemoveIshikawaPoint: (cat: string, idx: number) => void;
  handleToggleRootCause: (cat: string, text: string) => void;
  handleAddAndHighlightProblem: () => void;
  rootCauses: Array<{ heading: string; whys: string[] }>;
  handleAddRootCause: () => void;
  handleRemoveRootCause: (idx: number) => void;
  handleUpdateRootCauseHeading: (idx: number, heading: string) => void;
  handleUpdateRootCauseWhy: (rcIdx: number, whyIdx: number, value: string) => void;
}

const ISHIKAWA_CATEGORY_META = [
  { key: 'man', label: 'Man (people)', placeholder: 'e.g. Operator fatigue' },
  { key: 'machine', label: 'Machine (hardware)', placeholder: 'e.g. Ruptured pre-filter' },
  { key: 'material', label: 'Material (stock)', placeholder: 'e.g. High static doors' },
  { key: 'methods', label: 'Methods (SOPs)', placeholder: 'e.g. PMC schedule skipped' },
  { key: 'milieu', label: 'Milieu (environment)', placeholder: 'e.g. Ambient draft' },
  { key: 'measurement', label: 'Measurement', placeholder: 'e.g. Visual inspection only' },
];

export function PpsrFormStep3(props: PpsrFormStep3Props) {
  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line pb-3">
          <h4 className="text-sm font-semibold text-ink">Step 3.1: Cause localization methodology</h4>

          <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
            <Button
              size="sm"
              variant={props.causeLocalizationApproach === 'fishbone' ? 'primary' : 'ghost'}
              onClick={() => props.setCauseLocalizationApproach('fishbone')}
            >
              Ishikawa (6M)
            </Button>
            <Button
              size="sm"
              variant={props.causeLocalizationApproach === 'psq' ? 'primary' : 'ghost'}
              onClick={() => props.setCauseLocalizationApproach('psq')}
            >
              PSQ elimination tree
            </Button>
            <Button
              size="sm"
              variant={props.causeLocalizationApproach === 'both' ? 'primary' : 'ghost'}
              onClick={() => props.setCauseLocalizationApproach('both')}
            >
              Both approaches
            </Button>
          </div>
        </div>

        {(props.causeLocalizationApproach === 'psq' || props.causeLocalizationApproach === 'both') && (
          <div className="pt-1">
            <PsqEliminationTree
              data={props.psqTreeData}
              onChange={props.setPsqTreeData}
              standardWorksheet={props.standardWorksheet}
              onStandardWorksheetChange={props.setStandardWorksheet}
              isEditable={true}
              contextInfo={{
                title: props.title,
                description: props.problemStatement,
                area: props.plant,
                line: props.lineStation,
                station: props.lineStation,
                partName: props.productComponent,
                partNo: props.productComponent,
                rejectionRate: props.amountDefects,
                scrapCost: '2500'
              } as any}
            />
          </div>
        )}
      </Card>

      {(props.causeLocalizationApproach === 'fishbone' || props.causeLocalizationApproach === 'both') && (
        <Card className="bg-sunken/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
            <h4 className="text-sm font-semibold text-ink">Ishikawa 6M localization categories</h4>
            <Button
              size="sm"
              variant="secondary"
              icon={Eye}
              onClick={() => props.setShowFishbonePreview(prev => !prev)}
            >
              {props.showFishbonePreview ? 'Hide fishbone preview' : 'Preview fishbone diagram'}
            </Button>
          </div>

          <Banner tone="info">
            Use <strong>Highlight</strong> on any point below to mark key contributing causes. Highlighted points display with P# notation in Presentation mode and pre-fill Step 3.2.
          </Banner>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {ISHIKAWA_CATEGORY_META.map(cat => {
              const points = props.ishikawaPoints[cat.key] || [];
              return (
                <Card key={cat.key} className="space-y-2.5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{cat.label}</span>
                    <Button size="sm" variant="secondary" icon={Plus} onClick={() => props.handleAddIshikawaPoint(cat.key)}>
                      Point
                    </Button>
                  </div>

                  {points.length === 0 ? (
                    <div className="text-xs text-ink-muted py-3 text-center border border-dashed border-line rounded-md">
                      No points added yet. Click &ldquo;Point&rdquo; above.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {points.map((point, pIdx) => {
                        const rcIndex = props.ishikawaRootCauses.findIndex(
                          rc => normalizeIshikawaCat(rc.category) === cat.key && rc.text.trim().toLowerCase() === point.trim().toLowerCase() && point.trim() !== ''
                        );
                        const isRootCause = rcIndex !== -1;
                        return (
                          <div
                            key={pIdx}
                            className={cx(
                              'flex items-center gap-1.5 rounded-md p-1.5 border transition-colors',
                              isRootCause
                                ? 'bg-danger-tint border-danger/40'
                                : 'bg-surface border-line'
                            )}
                          >
                            <input
                              type="text"
                              value={point}
                              onChange={(e) => props.handleUpdateIshikawaPoint(cat.key, pIdx, e.target.value)}
                              placeholder={cat.placeholder}
                              className="flex-1 min-w-0 bg-transparent border-0 text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => props.handleToggleRootCause(cat.key, point)}
                              className={cx(
                                'px-1.5 py-0.5 rounded-sm text-xs font-medium shrink-0 transition-colors cursor-pointer border',
                                isRootCause
                                  ? 'bg-danger text-white border-danger'
                                  : 'bg-sunken text-ink-muted border-line hover:text-ink'
                              )}
                              title={isRootCause ? 'Unmark highlighted problem' : 'Highlight this point as key cause'}
                            >
                              {isRootCause ? `P${rcIndex + 1}` : 'Mark'}
                            </button>
                            <button
                              type="button"
                              onClick={() => props.handleRemoveIshikawaPoint(cat.key, pIdx)}
                              className="text-ink-muted hover:text-danger-ink transition-colors shrink-0 cursor-pointer"
                              aria-label="Remove point"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          <Card stripe="danger" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-danger-tint text-danger-ink">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-ink block">
                    Highlight problem point for fishbone diagram
                  </span>
                  <span className="text-xs text-ink-muted">
                    Add or select the specific cause driving the issue — reflected with P# notation in Presentation mode.
                  </span>
                </div>
              </div>
              <Badge tone="danger">{props.ishikawaRootCauses.length} highlighted</Badge>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="sm:w-44">
                <Select
                  value={props.highlightCategory}
                  onChange={(e) => props.setHighlightCategory(e.target.value)}
                  aria-label="Problem 6M category"
                >
                  <option value="man">Man (people)</option>
                  <option value="machine">Machine (hardware)</option>
                  <option value="material">Material (stock)</option>
                  <option value="methods">Methods (SOPs)</option>
                  <option value="milieu">Milieu (environment)</option>
                  <option value="measurement">Measurement</option>
                </Select>
              </div>
              <div className="flex-1">
                <Input
                  type="text"
                  value={props.highlightProblemInput}
                  onChange={(e) => props.setHighlightProblemInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      props.handleAddAndHighlightProblem();
                    }
                  }}
                  placeholder="Enter root cause to highlight in Fishbone diagram..."
                />
              </div>
              <Button
                variant="danger"
                icon={Star}
                disabled={!props.highlightProblemInput.trim()}
                onClick={props.handleAddAndHighlightProblem}
              >
                Highlight problem
              </Button>
            </div>

            {Object.entries(props.ishikawaPoints).some(([, arr]) => Array.isArray(arr) && arr.some(p => typeof p === 'string' && p.trim())) && (
              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-medium text-ink-muted block">
                  Quick select from entered 6M points:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['man', 'machine', 'material', 'methods', 'milieu', 'measurement'] as const).flatMap(catKey =>
                    (props.ishikawaPoints[catKey] || [])
                      .filter(pt => pt.trim())
                      .map((pt, idx) => {
                        const rcIdx = props.ishikawaRootCauses.findIndex(
                          rc => normalizeIshikawaCat(rc.category) === catKey && rc.text.trim().toLowerCase() === pt.trim().toLowerCase()
                        );
                        const active = rcIdx !== -1;
                        return (
                          <button
                            key={`${catKey}-${idx}`}
                            type="button"
                            onClick={() => props.handleToggleRootCause(catKey, pt)}
                            className={cx(
                              'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer border',
                              active
                                ? 'bg-danger text-white border-danger font-medium'
                                : 'bg-sunken text-ink-muted border-line hover:text-ink'
                            )}
                          >
                            <span>{active ? `P${rcIdx + 1}` : '+'}</span>
                            <span className="opacity-75">[{catKey}]</span>
                            <span className="max-w-[200px] truncate">{pt}</span>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {props.ishikawaRootCauses.length > 0 && (
              <div className="bg-danger-tint/50 border border-danger/30 rounded-md p-3 space-y-2">
                <span className="text-xs font-semibold text-danger-ink block">
                  Highlighted causes ({props.ishikawaRootCauses.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {props.ishikawaRootCauses.map((rc, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 bg-surface border border-danger/30 text-ink text-xs font-medium px-2.5 py-1 rounded-md">
                      <Badge tone="danger">P{idx + 1}</Badge>
                      <span>[{rc.category}] {rc.text}</span>
                      <button
                        type="button"
                        onClick={() => props.handleToggleRootCause(rc.category, rc.text)}
                        className="text-ink-muted hover:text-danger-ink cursor-pointer"
                        aria-label="Remove highlight"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {props.showFishbonePreview && (
            <div className="pt-2">
              <IshikawaFishbone
                ishikawa={props.ishikawaPoints}
                problemTitle={props.title || 'PPSR problem'}
                rootCauses={props.ishikawaRootCauses}
              />
            </div>
          )}
        </Card>
      )}

      <Card className="bg-sunken/30 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <h4 className="text-sm font-semibold text-ink">Step 3.2: Root cause analysis (5-Whys chain)</h4>
          <Button size="sm" variant="secondary" icon={Plus} onClick={props.handleAddRootCause}>
            Add root cause
          </Button>
        </div>

        <div className="space-y-4">
          {props.rootCauses.map((rc, rcIdx) => (
            <Card key={rcIdx} className="space-y-4 relative">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-8 h-8 rounded-md bg-brand-tint border border-brand/20 text-brand-ink flex items-center justify-center font-semibold text-xs shrink-0">
                    {rcIdx + 1}
                  </div>
                  <div className="flex-1">
                    <Field label="Root cause heading">
                      <Input
                        type="text"
                        value={rc.heading}
                        onChange={(e) => props.handleUpdateRootCauseHeading(rcIdx, e.target.value)}
                        placeholder="e.g. Process / method, Machine / tooling, Detection system..."
                      />
                    </Field>
                  </div>
                </div>
                {props.rootCauses.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    aria-label="Remove root cause"
                    onClick={() => props.handleRemoveRootCause(rcIdx)}
                  />
                )}
              </div>

              <div className="max-w-xl mx-auto space-y-2 pt-2">
                {[
                  'Why 1 (the defect)',
                  'Why 2 (immediate cause)',
                  'Why 3 (process cause)',
                  'Why 4 (technical root)',
                  'Why 5 (systemic root)'
                ].map((label, wIdx) => (
                  <div key={wIdx} className="flex flex-col items-center">
                    <div className="w-full bg-sunken/40 p-3 rounded-md border border-line flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-surface border border-line text-brand-ink flex items-center justify-center font-semibold text-xs shrink-0">
                        W{wIdx + 1}
                      </div>
                      <div className="flex-1">
                        <Field label={label}>
                          <Input
                            type="text"
                            value={rc.whys[wIdx] || ''}
                            onChange={(e) => props.handleUpdateRootCauseWhy(rcIdx, wIdx, e.target.value)}
                            placeholder={
                              wIdx === 0 ? 'e.g. Micro-dust particles on the side door surface' :
                              wIdx === 1 ? 'e.g. Air flow blower introduced ambient particles' :
                              wIdx === 2 ? 'e.g. HEPA intake pre-filter media was torn' :
                              wIdx === 3 ? 'e.g. Filter pressure differential check was skipped' :
                              'e.g. Preventive maintenance schedule omitted the check'
                            }
                          />
                        </Field>
                      </div>
                    </div>
                    {wIdx < 4 && (
                      <div className="my-1 text-xs font-medium text-ink-muted">
                        ↓ Why?
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}
