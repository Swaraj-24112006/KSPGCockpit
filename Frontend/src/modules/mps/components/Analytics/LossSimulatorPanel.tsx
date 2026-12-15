import React from 'react';
import { Check, RefreshCw, Zap } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { ManagementCriticalLossItem } from '../../types';

interface LossSimulatorPanelProps {
  criticalItems: ManagementCriticalLossItem[];
  simulationExtraInward: Record<string, number>;
  setSimulationExtraInward: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  simulatedSummary: {
    revisedLossUnits: number;
    revisedFinancialLoss: number;
    savedUnits: number;
    savedLossINR: number;
  };
}

export const LossSimulatorPanel: React.FC<LossSimulatorPanelProps> = ({
  criticalItems,
  simulationExtraInward,
  setSimulationExtraInward,
  simulatedSummary
}) => {
  return (
    <Card stripe="warn" className="bg-warn-tint/30 space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-3 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-warn-tint text-warn-ink flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-ink">
              Executive supply expediting simulator
            </h3>
            <p className="text-xs text-ink-muted">
              Simulate emergency vendor arrivals or air freight batches to see immediate production loss and revenue recovery.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          onClick={() => setSimulationExtraInward({})}
        >
          Reset simulator
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {criticalItems.map((item) => {
          const currentVal = simulationExtraInward[item.componentCode] || 0;
          const maxNeeded = item.netDeficitQty;

          return (
            <Card key={item.componentCode} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-ink font-code">{item.componentCode}</div>
                  <div className="text-xs text-ink-muted truncate max-w-[180px]">
                    {item.componentDescription}
                  </div>
                </div>
                <Badge tone="danger">
                  Deficit: -{maxNeeded.toLocaleString()} {item.uom}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-muted">Emergency inward</span>
                  <span className="font-semibold text-brand-ink tabular-nums">
                    +{currentVal.toLocaleString()} {item.uom}
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max={Math.max(1000, maxNeeded * 1.2)}
                  step="50"
                  value={currentVal}
                  onChange={(e) =>
                    setSimulationExtraInward((prev) => ({
                      ...prev,
                      [item.componentCode]: Number(e.target.value)
                    }))
                  }
                  className="w-full accent-brand cursor-pointer"
                />

                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="tabular-nums">0</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSimulationExtraInward((prev) => ({
                        ...prev,
                        [item.componentCode]: maxNeeded
                      }))
                    }
                  >
                    100% deficit ({maxNeeded.toLocaleString()})
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card stripe="ok" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-ok-tint text-ok-ink flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs text-ink-muted font-medium">
              Simulated recovery impact
            </div>
            <div className="text-sm text-ink font-medium">
              Authorizing simulated expedites recovers{' '}
              <span className="font-semibold text-ok-ink tabular-nums">
                {simulatedSummary.savedUnits.toLocaleString()} FGs
              </span>{' '}
              and rescues{' '}
              <span className="font-semibold text-ok-ink tabular-nums">
                ₹ {(simulatedSummary.savedLossINR / 100000).toFixed(2)} Lakhs
              </span>{' '}
              in production value.
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right text-xs shrink-0">
          <div className="text-ink-muted">Remaining weekly loss</div>
          <div className="font-semibold text-danger-ink tabular-nums">
            {simulatedSummary.revisedLossUnits.toLocaleString()} units (₹{' '}
            {(simulatedSummary.revisedFinancialLoss / 100000).toFixed(2)} L)
          </div>
        </div>
      </Card>
    </Card>
  );
};
