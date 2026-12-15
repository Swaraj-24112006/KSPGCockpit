import React from 'react';
import {
  ArrowDown,
  CheckCircle2,
  Database,
  FileText,
  Flame,
  HelpCircle,
  Play,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { Badge, Card } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { FlowchartNode } from './kaizenFlowchartData';

interface KaizenFlowchartCanvasProps {
  selectedNodeId: string;
  setSelectedNodeId: (id: string) => void;
  selectedNode: FlowchartNode;
}

function Connector() {
  return (
    <div className="flex flex-col items-center -my-2">
      <div className="w-0.5 h-6 bg-line-strong" />
      <ArrowDown className="w-4 h-4 text-ink-muted -mt-1" />
    </div>
  );
}

export function KaizenFlowchartCanvas({
  selectedNodeId,
  setSelectedNodeId,
  selectedNode,
}: KaizenFlowchartCanvasProps) {
  return (
    <div
      id="kaizen-flowchart-canvas"
      data-theme="control-room"
      className="bg-canvas border border-line rounded-lg p-6 md:p-8 space-y-8 text-ink"
    >
      <div className="hidden print:block border-b border-line pb-4 mb-4">
        <h2 className="text-xl font-semibold text-ink">Shopfloor MS — Kaizen process flowchart</h2>
        <p className="text-xs text-ink-muted">Standard operating procedure mapping including 5M process impact assessment.</p>
      </div>

      <div className="flex flex-col items-center space-y-5 max-w-3xl mx-auto py-2">
        {/* 1. START TERMINAL */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('start')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'start'
              ? 'bg-ok-tint text-ok-ink border-ok'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-ok-tint text-ok-ink rounded-md border border-ok">
              <Play className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-code text-ink-muted block">Terminal symbol</span>
              <h3 className="text-sm font-semibold text-ink">START: Idea identification &amp; Gemba walk</h3>
            </div>
          </div>
          <Badge tone="ok">Operator</Badge>
        </button>

        <Connector />

        {/* 2. STEP 1: LOG KAIZEN */}
        <div className="w-full max-w-md relative">
          <button
            type="button"
            onClick={() => setSelectedNodeId('process-1')}
            className={cx(
              'w-full p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
              selectedNodeId === 'process-1'
                ? 'bg-brand-tint text-brand-ink border-brand'
                : 'bg-surface text-ink border-line hover:bg-sunken'
            )}
          >
            <div className="flex items-center gap-3">
              <Badge tone="info"><span className="font-code">Step 1</span></Badge>
              <div>
                <h3 className="text-sm font-semibold text-ink">1. Log Kaizen idea &amp; draft sheet</h3>
                <p className="text-xs text-ink-muted">Shopfloor portal input</p>
              </div>
            </div>
            <span className="text-xs font-medium text-ink-muted">Initiator</span>
          </button>

          <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-2">
            <div className="w-8 h-0.5 border-t border-dashed border-warn" />
            <button
              type="button"
              onClick={() => setSelectedNodeId('doc-1')}
              className={cx(
                'px-3 py-2 rounded-lg border cursor-pointer text-xs font-code font-medium flex items-center gap-2 shrink-0 transition-colors',
                selectedNodeId === 'doc-1'
                  ? 'bg-warn-tint text-warn-ink border-warn'
                  : 'bg-surface text-ink border-line hover:bg-sunken'
              )}
            >
              <FileText className="w-4 h-4 text-warn" />
              <span>Kaizen sheet draft</span>
            </button>
          </div>
        </div>

        <Connector />

        {/* 3. STEP 2: COUNTERMEASURE */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('process-2')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'process-2'
              ? 'bg-brand-tint text-brand-ink border-brand'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <Badge tone="info"><span className="font-code">Step 2</span></Badge>
            <div>
              <h3 className="text-sm font-semibold text-ink">2. Execute physical countermeasure</h3>
              <p className="text-xs text-ink-muted">Fabricate jig / 5S / poka-yoke</p>
            </div>
          </div>
          <span className="text-xs font-medium text-ink-muted">Maintenance</span>
        </button>

        <Connector />

        {/* 4. DECISION GATEWAY 1 */}
        <div className="w-full max-w-md relative my-1">
          <button
            type="button"
            onClick={() => setSelectedNodeId('decision-1')}
            className={cx(
              'w-full p-4 rounded-lg border-2 cursor-pointer transition-colors space-y-1.5 text-center',
              selectedNodeId === 'decision-1'
                ? 'bg-brand-tint text-brand-ink border-brand'
                : 'bg-surface text-ink border-line hover:bg-sunken'
            )}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
              <HelpCircle className="w-4 h-4 text-brand" />
              <span className="font-code">Decision gateway</span>
            </div>
            <h3 className="text-sm font-semibold text-ink">Is improvement physically verified &amp; safe?</h3>
            <p className="text-xs text-ink-muted">Line leader / supervisor sign-off</p>
          </button>

          <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1.5">
            <div className="w-6 h-0.5 bg-danger" />
            <Badge tone="danger">
              <XCircle className="w-3.5 h-3.5" />
              <span>NO: Refine action</span>
            </Badge>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <Badge tone="ok">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>YES: Verified &amp; safe</span>
          </Badge>
          <div className="w-0.5 h-5 bg-ok" />
          <ArrowDown className="w-4 h-4 text-ok -mt-1" />
        </div>

        {/* 5. DATABASE NODE */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('db-register')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'db-register'
              ? 'bg-brand-tint text-brand-ink border-brand'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-warn-tint text-warn-ink rounded-md border border-warn">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-code text-ink-muted block">Master register</span>
              <h3 className="text-sm font-semibold text-ink">Kaizen master register database</h3>
            </div>
          </div>
          <span className="text-xs text-ink-muted">CFT board</span>
        </button>

        <Connector />

        {/* 6. STEP 3: CFT REVIEW */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('process-3')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'process-3'
              ? 'bg-brand-tint text-brand-ink border-brand'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <Badge tone="warn"><span className="font-code">Step 3</span></Badge>
            <div>
              <h3 className="text-sm font-semibold text-ink">3. CFT committee review &amp; star scoring</h3>
              <p className="text-xs text-ink-muted">1-5 star member rating &amp; cost audit</p>
            </div>
          </div>
          <span className="text-xs text-ink-muted">CFT board</span>
        </button>

        <Connector />

        {/* 7. DECISION GATEWAY 2 */}
        <div className="w-full max-w-md relative my-1">
          <button
            type="button"
            onClick={() => setSelectedNodeId('decision-2')}
            className={cx(
              'w-full p-4 rounded-lg border-2 cursor-pointer transition-colors space-y-1.5 text-center',
              selectedNodeId === 'decision-2'
                ? 'bg-brand-tint text-brand-ink border-brand'
                : 'bg-surface text-ink border-line hover:bg-sunken'
            )}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
              <HelpCircle className="w-4 h-4 text-brand" />
              <span className="font-code">Decision gateway</span>
            </div>
            <h3 className="text-sm font-semibold text-ink">CFT score approved &amp; savings audited?</h3>
            <p className="text-xs text-ink-muted">Threshold &gt; 15 stars</p>
          </button>

          <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1.5">
            <div className="w-6 h-0.5 bg-danger" />
            <button type="button" onClick={() => setSelectedNodeId('end-reject')} className="cursor-pointer shrink-0">
              <Badge tone="danger">
                <XCircle className="w-3.5 h-3.5" />
                <span>NO: Reject &amp; log reason</span>
              </Badge>
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <Badge tone="ok">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>YES: Approved</span>
          </Badge>
          <div className="w-0.5 h-5 bg-ok" />
          <ArrowDown className="w-4 h-4 text-ok -mt-1" />
        </div>

        {/* 8. STEP 4: 5M & PROCESS IMPACT ASSESSMENT */}
        <div className="w-full max-w-md relative">
          <button
            type="button"
            onClick={() => setSelectedNodeId('process-impact')}
            className={cx(
              'w-full p-4 rounded-lg border-2 cursor-pointer transition-colors text-left',
              selectedNodeId === 'process-impact'
                ? 'bg-danger-tint text-danger-ink border-danger'
                : 'bg-surface text-ink border-danger hover:bg-sunken'
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <Badge tone="danger">
                <Flame className="w-3 h-3" />
                <span className="font-code">Process impact point · Step 4</span>
              </Badge>
              <Badge tone="warn">Critical audit</Badge>
            </div>

            <h3 className="text-base font-semibold text-ink">
              4. 5M &amp; process impact assessment
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Check 5M (Man, Machine, Material, Method, Measurement), Safety EHS, PFD drawing &amp; PFMEA RPN updates.
            </p>
          </button>

          <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-2">
            <div className="w-8 h-0.5 border-t border-dashed border-warn" />
            <button
              type="button"
              onClick={() => setSelectedNodeId('doc-impact')}
              className={cx(
                'px-3 py-2 rounded-lg border cursor-pointer text-xs font-code font-medium flex items-center gap-2 shrink-0 transition-colors',
                selectedNodeId === 'doc-impact'
                  ? 'bg-warn-tint text-warn-ink border-warn'
                  : 'bg-surface text-ink border-line hover:bg-sunken'
              )}
            >
              <FileText className="w-4 h-4 text-warn" />
              <span>5M impact sign-off sheet</span>
            </button>
          </div>
        </div>

        <Connector />

        {/* 9. STEP 5: HORIZONTAL DEPLOYMENT */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('process-4')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'process-4'
              ? 'bg-brand-tint text-brand-ink border-brand'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <Badge tone="info"><span className="font-code">Step 5</span></Badge>
            <div>
              <h3 className="text-sm font-semibold text-ink">5. Horizontal deployment &amp; SOP update</h3>
              <p className="text-xs text-ink-muted">Replicate on sister lines &amp; update WI/PM</p>
            </div>
          </div>
          <span className="text-xs text-ink-muted">Quality eng</span>
        </button>

        <Connector />

        {/* 10. STEP 6: MONTHLY AWARDS */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('process-5')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'process-5'
              ? 'bg-brand-tint text-brand-ink border-brand'
              : 'bg-surface text-ink border-line hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <Badge tone="warn"><span className="font-code">Step 6</span></Badge>
            <div>
              <h3 className="text-sm font-semibold text-ink">6. Monthly best Kaizen award recognition</h3>
              <p className="text-xs text-ink-muted">Certificate of excellence &amp; rewards</p>
            </div>
          </div>
          <span className="text-xs text-ink-muted">Plant Head</span>
        </button>

        <Connector />

        {/* 11. END TERMINAL */}
        <button
          type="button"
          onClick={() => setSelectedNodeId('end-success')}
          className={cx(
            'w-full max-w-md p-4 rounded-lg border-2 cursor-pointer transition-colors flex items-center justify-between text-left',
            selectedNodeId === 'end-success'
              ? 'bg-ok-tint text-ok-ink border-ok'
              : 'bg-surface text-ink border-ok hover:bg-sunken'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-ok-tint text-ok-ink rounded-md border border-ok">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-code text-ink-muted block">Terminal symbol</span>
              <h3 className="text-sm font-semibold text-ink">END: Standardized lean culture sustained</h3>
            </div>
          </div>
          <Badge tone="ok">Plant culture</Badge>
        </button>
      </div>

      <Card padding="md" className="bg-sunken space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-code text-brand-ink">Specification inspector</span>
              {selectedNode.isImpactPoint && <Badge tone="danger">Process impact point</Badge>}
            </div>
            <h3 className="text-base font-semibold text-ink mt-0.5">
              {selectedNode.title}
            </h3>
          </div>
          <Badge tone={selectedNode.roleTone}>Role: {selectedNode.role}</Badge>
        </div>

        <p className="text-xs text-ink-muted leading-relaxed">
          {selectedNode.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
          <Card padding="md">
            <span className="text-xs font-semibold text-ink block mb-1.5">Inputs / prerequisites</span>
            <ul className="list-disc list-inside text-ink-muted space-y-1">
              {selectedNode.keyInputs.map((inp, idx) => (
                <li key={idx}>{inp}</li>
              ))}
            </ul>
          </Card>

          <Card padding="md">
            <span className="text-xs font-semibold text-ink block mb-1.5">Outputs / deliverables</span>
            <ul className="list-disc list-inside text-ink-muted space-y-1">
              {selectedNode.keyOutputs.map((out, idx) => (
                <li key={idx}>{out}</li>
              ))}
            </ul>
          </Card>
        </div>
      </Card>
    </div>
  );
}
