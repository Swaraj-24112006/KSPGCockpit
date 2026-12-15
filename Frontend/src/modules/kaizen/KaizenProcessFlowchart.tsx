import React, { useState } from 'react';
import { Check, Code, Copy, Download, Flame, Info, Layers, Printer } from 'lucide-react';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { Badge, Button, Card } from '../../ui';
import { FLOWCHART_NODES, MERMAID_DIAGRAM_CODE } from './components/flowchart/kaizenFlowchartData';
import { KaizenFlowchartCanvas } from './components/flowchart/KaizenFlowchartCanvas';

export { FLOWCHART_NODES, MERMAID_DIAGRAM_CODE };
export type { FlowchartNode } from './components/flowchart/kaizenFlowchartData';

export default function KaizenProcessFlowchart() {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('process-impact');
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'visual' | 'code'>('visual');
  const [copiedCode, setCopiedCode] = useState(false);

  const selectedNode = FLOWCHART_NODES.find((n) => n.id === selectedNodeId) || FLOWCHART_NODES[0];

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('kaizen-flowchart-canvas', {
      filename: 'Kaizen_Standard_Mermaid_Flowchart.pdf',
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(MERMAID_DIAGRAM_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Card padding="md" className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-tint text-brand-ink rounded-md border border-brand shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Mermaid diagram architecture</Badge>
              <Badge tone="danger">Includes 5M impact point</Badge>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-ink mt-1">
              Standard Kaizen process flowchart
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              End-to-end workflow mapping from idea generation to 5M impact assessment, standardization, and awards.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="bg-sunken p-1 rounded-md border border-line flex items-center gap-1">
            <Button
              size="sm"
              variant={activeTab === 'visual' ? 'primary' : 'ghost'}
              icon={Layers}
              onClick={() => setActiveTab('visual')}
            >
              Visual diagram
            </Button>
            <Button
              size="sm"
              variant={activeTab === 'code' ? 'primary' : 'ghost'}
              icon={Code}
              onClick={() => setActiveTab('code')}
            >
              Mermaid source
            </Button>
          </div>

          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            loading={isPdfExporting}
            onClick={handleDownloadPdf}
          >
            {isPdfExporting ? 'Generating A4 PDF...' : 'Download A4 PDF'}
          </Button>

          <Button
            size="sm"
            variant="primary"
            icon={Printer}
            onClick={() => triggerA4Print('kaizen-flowchart-canvas', 'Kaizen End-to-End Standard Flowchart')}
          >
            Print A4
          </Button>
        </div>
      </Card>

      <Card padding="md" className="text-xs flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold text-ink flex items-center gap-1.5">
          <Info className="w-4 h-4 text-brand" />
          <span>Mermaid diagram shape key:</span>
        </span>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <Badge tone="ok">Start / End</Badge>
            <span className="text-ink-muted">Terminal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="info">Process</Badge>
            <span className="text-ink-muted">Action step</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="neutral">&#123; Decision &#125;</Badge>
            <span className="text-ink-muted">Gate check</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="danger">
              <Flame className="w-3 h-3" />
              <span>5M impact</span>
            </Badge>
            <span className="text-ink font-medium">Process impact point</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="warn">Document</Badge>
            <span className="text-ink-muted">Sheet output</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge tone="neutral">[( Database )]</Badge>
            <span className="text-ink-muted">Master DB</span>
          </div>
        </div>
      </Card>

      {activeTab === 'code' ? (
        <div data-theme="control-room" className="bg-canvas border border-line rounded-lg p-6 space-y-4 text-ink">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-warn" />
              <h3 className="text-sm font-semibold text-ink">
                Native Mermaid.js flowchart source code (.mmd)
              </h3>
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={copiedCode ? Check : Copy}
              onClick={handleCopyCode}
            >
              {copiedCode ? 'Copied to clipboard' : 'Copy Mermaid code'}
            </Button>
          </div>

          <pre className="bg-sunken p-5 rounded-md border border-line text-xs font-code text-ink overflow-x-auto leading-relaxed">
            {MERMAID_DIAGRAM_CODE}
          </pre>
        </div>
      ) : (
        <KaizenFlowchartCanvas
          selectedNodeId={selectedNodeId}
          setSelectedNodeId={setSelectedNodeId}
          selectedNode={selectedNode}
        />
      )}
    </div>
  );
}
