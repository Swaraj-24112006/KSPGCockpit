import { X } from 'lucide-react';
import { Kaizen } from '../../../types';
import { formatIndianRupees } from '../../../utils';
import { Badge, Button, Card, Stat } from '../../../ui';
import { isClosedKaizen } from './dashboardHelpers';

interface EmployeeDossierModalProps {
  inspectedEmployeeObj: any;
  setInspectEmployeeModal: (v: string | null) => void;
  onSelectKaizen: (k: Kaizen) => void;
  setSelectedEmployee: (v: string) => void;
}

export function EmployeeDossierModal({
  inspectedEmployeeObj,
  setInspectEmployeeModal,
  onSelectKaizen,
  setSelectedEmployee,
}: EmployeeDossierModalProps) {
  if (!inspectedEmployeeObj) return null;

  const closedSheets = (inspectedEmployeeObj.kaizenList || []).filter(isClosedKaizen);

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-surface text-ink rounded-lg w-[96vw] max-w-[1536px] h-[94vh] max-h-[94vh] shadow-overlay border border-line flex flex-col overflow-hidden">
        <div
          data-theme="control-room"
          className="bg-canvas text-ink border-b border-line px-6 py-3.5 flex items-center justify-between shrink-0"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="warn">Plant rank #{inspectedEmployeeObj.rank}</Badge>
              <span className="text-xs text-ink-muted">
                Zone: {inspectedEmployeeObj.dept} · {inspectedEmployeeObj.area}
              </span>
            </div>
            <h2 className="text-base font-semibold text-ink mt-0.5 truncate">
              {inspectedEmployeeObj.name} — Continuous improvement portfolio
            </h2>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={X}
            aria-label="Close dossier"
            onClick={() => setInspectEmployeeModal(null)}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-canvas">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat label="Plant rank" value={`#${inspectedEmployeeObj.rank}`} />
            <Stat label="Total Kaizens logged" value={inspectedEmployeeObj.total} />
            <Stat
              label="Implemented sheets"
              value={`${inspectedEmployeeObj.implemented} (${inspectedEmployeeObj.implRate}%)`}
              tone="ok"
            />
            <Stat
              label="Verified savings"
              value={formatIndianRupees(inspectedEmployeeObj.savings)}
              tone="ok"
            />
          </div>

          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
              Closed Kaizen sheets by {inspectedEmployeeObj.name} ({closedSheets.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {closedSheets.map((k: Kaizen) => (
                <Card
                  key={k.id}
                  onClick={() => {
                    setInspectEmployeeModal(null);
                    onSelectKaizen(k);
                  }}
                  className="bg-canvas hover:bg-sunken transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-code text-xs font-semibold text-brand-ink">{k.srNo}</span>
                      <span className="text-xs font-semibold text-ok-ink tabular-nums">
                        {formatIndianRupees(k.costSave || 0)}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-ink mt-1">{k.title}</h4>
                    <p className="text-xs text-ink-muted mt-1 line-clamp-2">{k.problemBefore}</p>
                  </div>
                  <div className="pt-2 border-t border-line flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      {k.minifactory} · {k.area} · {k.machine}
                    </span>
                    <span className="font-medium text-brand-ink">Inspect sheet</span>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        </div>

        <div className="px-6 py-3.5 bg-surface border-t border-line flex items-center justify-between shrink-0 gap-2 flex-wrap">
          <Button
            variant="primary"
            onClick={() => {
              setSelectedEmployee(inspectedEmployeeObj.name);
              setInspectEmployeeModal(null);
            }}
          >
            Filter dashboard by {inspectedEmployeeObj.name}
          </Button>
          <Button variant="secondary" onClick={() => setInspectEmployeeModal(null)}>
            Close dossier
          </Button>
        </div>
      </div>
    </div>
  );
}
