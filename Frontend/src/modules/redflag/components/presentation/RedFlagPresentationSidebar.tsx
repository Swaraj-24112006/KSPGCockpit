import React from 'react';
import { ChevronLeft, ChevronRight, PanelLeftClose, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../../types';
import { Badge, Button, Card, Tabs } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface RedFlagPresentationSidebarProps {
  redFlag: RedFlag;
  flags: RedFlag[];
  allRedFlagsCount: number;
  stages: {
    id: number;
    stageNumber: string;
    title: string;
    subtitle: string;
    role: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
  currentStep: number;
  setCurrentStep: (step: number) => void;
  activeLeftTab: 'slides' | 'queue';
  setActiveLeftTab: (tab: 'slides' | 'queue') => void;
  activeRole: RedFlagRole;
  currentRedFlagIndex: number;
  onSelectFlag: (rf: RedFlag) => void;
  onHidePanel: () => void;
  onClose: () => void;
}

function statusTone(status: string): 'danger' | 'warn' | 'info' | 'ok' {
  if (status === 'Open') return 'danger';
  if (status === 'Contained') return 'warn';
  if (status === 'Under-Sustenance') return 'info';
  return 'ok';
}

export function RedFlagPresentationSidebar({
  redFlag,
  flags,
  allRedFlagsCount,
  stages,
  currentStep,
  setCurrentStep,
  activeLeftTab,
  setActiveLeftTab,
  activeRole,
  currentRedFlagIndex,
  onSelectFlag,
  onHidePanel,
  onClose
}: RedFlagPresentationSidebarProps) {
  return (
    <div className="w-full md:w-80 lg:w-96 bg-surface border-r border-line flex flex-col shrink-0 z-20 overflow-hidden">
      <div className="p-4 bg-sunken border-b border-line text-ink shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-danger-tint text-danger-ink border border-danger rounded-md shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-ink block truncate">
                Red Flag presentation
              </span>
              <span className="text-xs font-code text-ink-muted block truncate">{redFlag.redFlagNo}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              icon={PanelLeftClose}
              onClick={onHidePanel}
              title="Hide left panel"
            />
            <Button
              size="sm"
              variant="ghost"
              icon={X}
              onClick={onClose}
              title="Close presentation (Esc)"
            />
          </div>
        </div>

        <h2 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
          {redFlag.redFlagDescription || 'Shopfloor non-conformance'}
        </h2>

        <div className="pt-2 border-t border-line grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-ink-muted block">Initiator (T0)</span>
            <span className="font-medium text-ink truncate block">{redFlag.raisedBy}</span>
          </div>
          <div>
            <span className="text-ink-muted block">Target person (T1)</span>
            <span className="font-medium text-ink truncate block">{redFlag.targetPerson || redFlag.targetDepartment}</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-surface p-2.5 rounded-md border border-line text-xs">
          <div className="space-y-0.5">
            <span className="text-ink-muted block">Status</span>
            <Badge tone={statusTone(redFlag.status)} dot>
              {redFlag.status}
            </Badge>
          </div>
          <div className="text-right">
            <span className="text-ink-muted block">QA custodian</span>
            <span className="font-medium text-ink truncate max-w-[130px] block">
              {redFlag.qaCustodian || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="px-3 bg-surface shrink-0">
        <Tabs
          value={activeLeftTab}
          onChange={(id) => setActiveLeftTab(id as 'slides' | 'queue')}
          tabs={[
            { id: 'slides', label: '4 stages' },
            { id: 'queue', label: 'Incident queue', count: allRedFlagsCount }
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'slides' && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-muted block px-1 pt-1">
              Select stage slide
            </span>

            {stages.map((step) => {
              const isCurrent = step.id === currentStep;
              const StepIcon = step.icon;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={cx(
                    'w-full text-left p-3 rounded-lg transition-colors border cursor-pointer flex items-start justify-between gap-2',
                    isCurrent
                      ? 'bg-brand-tint text-brand-ink border-brand'
                      : 'bg-surface text-ink border-line hover:bg-sunken'
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={cx(
                        'w-6 h-6 rounded flex items-center justify-center text-xs font-semibold font-code shrink-0',
                        isCurrent ? 'bg-brand text-white' : 'bg-sunken text-ink-muted border border-line'
                      )}
                    >
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate leading-snug">{step.title}</div>
                      <div className="text-xs text-ink-muted truncate">{step.subtitle}</div>
                      <span className="text-xs text-ink-subtle block mt-0.5">Role: {step.role}</span>
                    </div>
                  </div>
                  <StepIcon className={cx('w-4 h-4 shrink-0 mt-0.5', isCurrent ? 'text-brand-ink' : 'text-ink-subtle')} />
                </button>
              );
            })}

            <Card padding="md" className="bg-sunken mt-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-medium text-ink">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-ok" />
                  <span>Role access</span>
                </span>
                <Badge tone="neutral">{activeRole}</Badge>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                {activeRole === 'Initiator' && 'You can raise and document Stage 1. Stages 2-3 route to Target Person; Stage 4 to Quality Custodian.'}
                {activeRole === 'Target Person' && 'Authorized to execute and submit Stage 2 containment and Stage 3 root cause & CAPA.'}
                {activeRole === 'Quality Custodian' && 'Official custody: authorized to verify containment, log 3-month sustenance audits, and close incidents.'}
                {activeRole === 'Plant Head' && 'Full governance and editing access across all four stages.'}
              </p>
            </Card>
          </div>
        )}

        {activeLeftTab === 'queue' && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-ink-muted block px-1 pt-1">
              Red Flag incident queue
            </span>
            {flags.map((item) => {
              const isSelected = item.id === redFlag.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectFlag(item)}
                  className={cx(
                    'w-full text-left p-3 rounded-lg border transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-brand-tint border-brand text-brand-ink'
                      : 'bg-surface border-line hover:bg-sunken text-ink'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-code font-semibold">{item.redFlagNo}</span>
                    <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                  </div>
                  <div className="text-xs font-medium line-clamp-1 mt-1 text-ink">
                    {item.stationName} - {item.lineAreaName}
                  </div>
                  <div className="text-xs text-ink-muted truncate mt-0.5">
                    Target: {item.targetPerson || item.targetDepartment}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {flags.length > 1 && (
        <div className="p-3 bg-sunken border-t border-line shrink-0 flex items-center justify-between text-xs">
          <Button
            size="sm"
            variant="secondary"
            icon={ChevronLeft}
            disabled={currentRedFlagIndex <= 0}
            onClick={() => {
              if (currentRedFlagIndex > 0) onSelectFlag(flags[currentRedFlagIndex - 1]);
            }}
          >
            Prev
          </Button>

          <span className="text-xs font-code text-ink-muted">
            {currentRedFlagIndex + 1} / {flags.length}
          </span>

          <Button
            size="sm"
            variant="secondary"
            disabled={currentRedFlagIndex >= flags.length - 1}
            onClick={() => {
              if (currentRedFlagIndex < flags.length - 1) onSelectFlag(flags[currentRedFlagIndex + 1]);
            }}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
