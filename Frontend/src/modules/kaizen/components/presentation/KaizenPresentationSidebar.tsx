import React from 'react';
import { Award, ChevronLeft, ChevronRight, Compass, Lightbulb, X } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { Badge, Button, Tabs } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface StepMeta {
  id: number;
  title: string;
  subtitle: string;
}

interface KaizenPresentationSidebarProps {
  kaizen: Kaizen;
  allKaizens: Kaizen[];
  steps: StepMeta[];
  currentStep: number;
  setCurrentStep: (s: number) => void;
  activeLeftTab: 'slides' | 'queue';
  setActiveLeftTab: (t: 'slides' | 'queue') => void;
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  currentKaizenIndex: number;
  onQuickClassify: (classification: 'Kaizen' | 'Good Point', status: 'Approved' | 'Good Point') => void;
  onSelectKaizen?: (id: string) => void;
  onClose: () => void;
}

function decisionTone(cls?: string, status?: string): 'ok' | 'warn' | 'danger' | 'neutral' {
  if (cls === 'Kaizen' || status === 'Approved') return 'ok';
  if (cls === 'Good Point' || status === 'Good Point') return 'warn';
  if (status === 'Rejected') return 'danger';
  return 'neutral';
}

export function KaizenPresentationSidebar({
  kaizen,
  allKaizens,
  steps,
  currentStep,
  setCurrentStep,
  activeLeftTab,
  setActiveLeftTab,
  classification,
  currentKaizenIndex,
  onQuickClassify,
  onSelectKaizen,
  onClose,
}: KaizenPresentationSidebarProps) {
  return (
    <div className="w-full md:w-80 lg:w-96 bg-surface border-r border-line flex flex-col shrink-0 z-20 overflow-hidden">
      <div className="p-4 bg-sunken border-b border-line text-ink shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-brand-tint text-brand-ink border border-brand rounded-md shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-ink block truncate">
                Kaizen review presentation
              </span>
              <span className="text-xs font-code text-ink-muted block truncate">{kaizen.srNo}</span>
            </div>
          </div>

          <Button size="sm" variant="ghost" icon={X} onClick={onClose} title="Close presentation mode (Esc)" />
        </div>

        <h2 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
          {kaizen.title}
        </h2>

        <div className="pt-2 border-t border-line grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-ink-muted block">Idea by</span>
            <span className="font-medium text-ink truncate block">{kaizen.ideaBy}</span>
          </div>
          <div>
            <span className="text-ink-muted block">Minifactory</span>
            <span className="font-medium text-ink truncate block">{kaizen.minifactory}</span>
          </div>
        </div>

        <div className="flex items-center justify-between bg-surface p-2 rounded-md border border-line text-xs">
          <span className="text-ink-muted">Status:</span>
          <Badge tone={decisionTone(kaizen.classification, kaizen.status)} dot>
            {kaizen.classification && kaizen.classification !== 'None' ? kaizen.classification : kaizen.status}
          </Badge>
        </div>
      </div>

      <div className="px-3 bg-surface shrink-0">
        <Tabs
          value={activeLeftTab}
          onChange={(id) => setActiveLeftTab(id as 'slides' | 'queue')}
          tabs={[
            { id: 'slides', label: 'Slides' },
            { id: 'queue', label: 'Queue', count: allKaizens.length }
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'slides' && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-muted block px-1 pt-1">
              Select slide step
            </span>

            {steps.map((step) => {
              const isCurrent = step.id === currentStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={cx(
                    'w-full text-left p-3 rounded-lg transition-colors border cursor-pointer flex items-center justify-between',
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
                      <div className="text-xs font-semibold truncate leading-snug">
                        {step.title.split('. ')[1]}
                      </div>
                      <div className="text-xs text-ink-muted truncate">{step.subtitle}</div>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-line space-y-2 px-1">
              <span className="text-xs font-medium text-ink-muted block">
                Quick committee classification
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant={classification === 'Kaizen' ? 'primary' : 'secondary'}
                  icon={Award}
                  onClick={() => onQuickClassify('Kaizen', 'Approved')}
                >
                  Kaizen
                </Button>
                <Button
                  size="sm"
                  variant={classification === 'Good Point' ? 'primary' : 'secondary'}
                  icon={Lightbulb}
                  onClick={() => onQuickClassify('Good Point', 'Good Point')}
                >
                  Good point
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeLeftTab === 'queue' && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-ink-muted block px-1 pt-1">
              Kaizen queue items
            </span>
            {allKaizens.map((item) => {
              const isSelected = item.id === kaizen.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectKaizen && onSelectKaizen(item.id)}
                  className={cx(
                    'w-full text-left p-3 rounded-lg border transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-brand-tint border-brand text-brand-ink'
                      : 'bg-surface border-line hover:bg-sunken text-ink'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-code text-ink-muted">{item.srNo}</span>
                    <Badge tone={decisionTone(item.classification, item.status)}>
                      {item.classification || item.status}
                    </Badge>
                  </div>
                  <div className="text-xs font-semibold line-clamp-1 mt-1 text-ink">{item.title}</div>
                  <div className="text-xs text-ink-muted truncate mt-0.5">{item.ideaBy}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {allKaizens.length > 1 && (
        <div className="p-3 bg-sunken border-t border-line shrink-0 flex items-center justify-between text-xs">
          <Button
            size="sm"
            variant="secondary"
            icon={ChevronLeft}
            disabled={currentKaizenIndex <= 0}
            onClick={() => {
              if (currentKaizenIndex > 0 && onSelectKaizen) {
                onSelectKaizen(allKaizens[currentKaizenIndex - 1].id);
              }
            }}
          >
            Prev
          </Button>

          <span className="text-xs font-code text-ink-muted tabular-nums">
            {currentKaizenIndex + 1} / {allKaizens.length}
          </span>

          <Button
            size="sm"
            variant="secondary"
            disabled={currentKaizenIndex >= allKaizens.length - 1}
            onClick={() => {
              if (currentKaizenIndex < allKaizens.length - 1 && onSelectKaizen) {
                onSelectKaizen(allKaizens[currentKaizenIndex + 1].id);
              }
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
