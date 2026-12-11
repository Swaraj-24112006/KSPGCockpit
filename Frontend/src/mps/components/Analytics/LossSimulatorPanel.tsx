import React from 'react';
import { RefreshCw, Zap } from 'lucide-react';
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
    <div className="bg-amber-50/90 border-2 border-amber-300 rounded-xl p-5 shadow-md space-y-4 animate-in fade-in duration-200">
      <div className="flex items-center justify-between border-b border-amber-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-200/80 text-amber-800 flex items-center justify-center font-bold">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              Executive "What-If" Supply Expediting Simulator
            </h3>
            <p className="text-xs text-slate-600">
              Simulate emergency vendor hot-shot arrivals or air freight batches to see immediate production loss and revenue recovery in real-time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSimulationExtraInward({})}
            className="text-xs text-amber-800 hover:text-amber-950 font-bold underline flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Reset Simulator
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {criticalItems.map((item) => {
          const currentVal = simulationExtraInward[item.componentCode] || 0;
          const maxNeeded = item.netDeficitQty;

          return (
            <div
              key={item.componentCode}
              className="bg-white border border-amber-200 rounded-lg p-3.5 space-y-2.5 shadow-xs"
            >
              <div className="flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900 font-mono">{item.componentCode}</div>
                  <div className="text-xs text-slate-600 truncate max-w-[180px]">
                    {item.componentDescription}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                  Deficit: -{maxNeeded.toLocaleString()} {item.uom}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Emergency Inward:</span>
                  <span className="font-bold text-amber-700 font-mono">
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
                  className="w-full accent-amber-600 cursor-pointer"
                />

                <div className="flex justify-between text-xs text-slate-500">
                  <span>0</span>
                  <button
                    onClick={() =>
                      setSimulationExtraInward((prev) => ({
                        ...prev,
                        [item.componentCode]: maxNeeded
                      }))
                    }
                    className="text-amber-700 hover:underline font-bold"
                  >
                    100% Deficit ({maxNeeded.toLocaleString()})
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-emerald-300 rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-black">
            ✓
          </div>
          <div>
            <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">
              Simulated Recovery Impact
            </div>
            <div className="text-sm text-slate-800 font-medium">
              Authorizing simulated expedites recovers{' '}
              <span className="font-bold text-emerald-700 font-mono">
                {simulatedSummary.savedUnits.toLocaleString()} FGs
              </span>{' '}
              and rescues{' '}
              <span className="font-bold text-emerald-700 font-mono">
                ₹ {(simulatedSummary.savedLossINR / 100000).toFixed(2)} Lakhs
              </span>{' '}
              in production value!
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="text-right">
            <div className="text-slate-500">Remaining Weekly Loss:</div>
            <div className="font-bold text-rose-700 font-mono">
              {simulatedSummary.revisedLossUnits.toLocaleString()} Units (₹{' '}
              {(simulatedSummary.revisedFinancialLoss / 100000).toFixed(2)} L)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
