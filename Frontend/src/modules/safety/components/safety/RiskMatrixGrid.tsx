import { evaluateRiskCell, getCellColorStyles, LIKELIHOOD_LEVELS, SEVERITY_LEVELS } from './riskMatrixData';

interface RiskMatrixGridProps {
  compact?: boolean;
  selectedLikelihood: number;
  selectedSeverity: number;
  onCellClick: (likelihood: number, severity: number) => void;
}

export function RiskMatrixGrid({
  compact = false,
  selectedLikelihood,
  selectedSeverity,
  onCellClick,
}: RiskMatrixGridProps) {
  if (compact) {
    return (
      <div className="min-w-[360px]">
        <div className="grid grid-cols-6 gap-1 text-xs font-medium text-ink-muted mb-1 text-center">
          <div className="text-left pl-1">L \ S</div>
          {SEVERITY_LEVELS.map((sev) => (
            <div key={sev.level} className="truncate px-1 py-0.5 bg-sunken rounded">
              S{sev.level} {sev.label.slice(0, 4)}
            </div>
          ))}
        </div>
        {LIKELIHOOD_LEVELS.map((like) => (
          <div key={like.level} className="grid grid-cols-6 gap-1 mb-1 items-center">
            <div className="text-xs font-medium text-ink pr-1 truncate">
              L{like.level} {like.label}
            </div>
            {SEVERITY_LEVELS.map((sev) => {
              const cellScore = like.level * sev.level;
              const isSelected = selectedLikelihood === like.level && selectedSeverity === sev.level;
              const cellEval = evaluateRiskCell(like.level, sev.level);
              return (
                <button
                  key={`${like.level}-${sev.level}`}
                  type="button"
                  onClick={() => onCellClick(like.level, sev.level)}
                  className={`h-10 rounded-md border text-center tabular-nums cursor-pointer flex flex-col items-center justify-center ${getCellColorStyles(
                    cellScore,
                    isSelected
                  )}`}
                  title={`Likelihood ${like.level} (${like.label}) × Severity ${sev.level} (${sev.label}) = Score ${cellScore} (${cellEval.priorityLevel})`}
                >
                  <span className="text-xs font-semibold leading-none">{cellScore}</span>
                  <span className="text-xs leading-none mt-0.5">Cat {cellEval.category}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[540px]">
        <div className="grid grid-cols-6 gap-2 mb-2">
          <div className="bg-sunken rounded-lg p-2.5 flex flex-col justify-between border border-line">
            <div className="text-xs font-medium text-ink-muted text-right">Severity →</div>
            <div className="text-xs font-medium text-ink">↓ Likelihood</div>
          </div>
          {SEVERITY_LEVELS.map((sev) => (
            <div
              key={sev.level}
              className={`rounded-lg p-2.5 border text-center ${
                selectedSeverity === sev.level ? 'bg-brand-tint text-brand-ink border-brand' : 'bg-sunken text-ink border-line'
              }`}
            >
              <div className="text-xs font-semibold">S{sev.level}</div>
              <div className="text-xs font-medium mt-0.5">{sev.label}</div>
              <div className="text-xs mt-1 leading-tight text-ink-muted">{sev.impact}</div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          {LIKELIHOOD_LEVELS.map((like) => (
            <div key={like.level} className="grid grid-cols-6 gap-2 items-stretch">
              <div
                className={`rounded-lg p-2.5 border flex flex-col justify-center ${
                  selectedLikelihood === like.level ? 'bg-brand-tint text-brand-ink border-brand' : 'bg-sunken text-ink border-line'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">L{like.level}</span>
                  <span className="text-xs font-medium">{like.label}</span>
                </div>
                <div className="text-xs mt-1 leading-tight text-ink-muted">{like.freq}</div>
              </div>

              {SEVERITY_LEVELS.map((sev) => {
                const cellScore = like.level * sev.level;
                const isSelected = selectedLikelihood === like.level && selectedSeverity === sev.level;
                const cellResult = evaluateRiskCell(like.level, sev.level);
                return (
                  <button
                    key={`${like.level}-${sev.level}`}
                    type="button"
                    onClick={() => onCellClick(like.level, sev.level)}
                    className={`rounded-lg p-2.5 border cursor-pointer flex flex-col items-center justify-center min-h-[76px] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${getCellColorStyles(
                      cellScore,
                      isSelected
                    )}`}
                  >
                    <div className="text-base font-semibold leading-none">{cellScore}</div>
                    <div className="text-xs font-medium mt-1">{cellResult.priorityLevel}</div>
                    <div className="text-xs mt-0.5">Cat {cellResult.category}</div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
