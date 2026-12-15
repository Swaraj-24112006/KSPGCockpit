import { Badge, Card, Stat } from '../../../../ui';
import { AccidentReport, NearMissReport, SafetyObservation } from '../../types';
import { SlideItem } from '../common/PresentationModeView';

export function buildSafetyPresentationSlides(
  observations: SafetyObservation[],
  nearMisses: NearMissReport[],
  accidents: AccidentReport[]
): SlideItem[] {
  return [
    {
      id: 'safety-slide-kpi',
      title: 'EHS Safety & Zero Harm live scorecard',
      subtitle: 'Heinrich pyramid & integrated proactive stewardship',
      badge: 'Zero Harm',
      content: (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Safe days streak" value={294} tone="ok" hint="Zero lost-time incidents" />
          <Stat label="Safety observations" value={observations.length} hint="Stage 1 & 2 register" />
          <Stat label="Near misses mitigated" value={nearMisses.length} tone="warn" hint="Investigation & CAPA" />
          <Stat label="Accident 5-Why audits" value={accidents.length} tone="danger" hint="Doctor & EHS verified" />
        </div>
      ),
    },
    {
      id: 'safety-slide-obs',
      title: 'Safety observations (Attachment 1 workflow)',
      subtitle: 'Employee hazard identification & coordinator 5-Why resolution',
      badge: 'Submodule 1',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {observations.slice(0, 4).map((obs) => (
            <Card
              key={obs.id}
              className="p-4 space-y-2"
              stripe={obs.category === 'A' ? 'danger' : obs.category === 'B' ? 'warn' : undefined}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-code font-medium text-brand-ink">
                  #{obs.srNo} · {obs.date} · Shift {obs.shift}
                </span>
                <Badge tone={obs.category === 'A' ? 'danger' : obs.category === 'B' ? 'warn' : obs.category === 'C' ? 'info' : 'neutral'}>
                  {obs.category ? `Cat ${obs.category}` : 'Pending cat'}
                </Badge>
              </div>
              <div className="text-sm text-ink font-medium">{obs.beforeCondition}</div>
              <div className="text-xs text-ink-muted">Station: {obs.station} | Minifactory: {obs.minifactory}</div>
              {obs.pca && (
                <div className="text-xs text-ok-ink bg-ok-tint p-2 rounded border border-ok/30">
                  <strong>PCA:</strong> {obs.pca}
                </div>
              )}
            </Card>
          ))}
        </div>
      ),
    },
    {
      id: 'safety-slide-nm',
      title: 'Near-miss incidents (Attachment 2 workflow)',
      subtitle: 'Root cause investigations & horizontal deployment across lines',
      badge: 'Submodule 2',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {nearMisses.slice(0, 4).map((nm) => (
            <Card key={nm.id} className="p-4 space-y-2" stripe={nm.status === 'Closed' ? 'ok' : 'warn'}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-code font-medium text-warn-ink">
                  #{nm.srNo} · {nm.incidentDate} {nm.incidentTime}
                </span>
                <Badge tone="warn">Type: {nm.incidentType}</Badge>
              </div>
              <div className="text-sm text-ink font-medium">{nm.briefDescription}</div>
              <div className="text-xs text-ink-muted">Location: {nm.exactLocation} | Dept: {nm.deptPlant}</div>
              {nm.correctiveActionRecommended && (
                <div className="text-xs text-ok-ink bg-ok-tint p-2 rounded border border-ok/30">
                  <strong>Action:</strong> {nm.correctiveActionRecommended}
                </div>
              )}
            </Card>
          ))}
        </div>
      ),
    },
    {
      id: 'safety-slide-acc',
      title: 'KSPG / EHS accident 5-Why reports (Attachment 3)',
      subtitle: 'Doctor medical assessment + safety coordinator root cause breakdown',
      badge: 'Submodule 3',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accidents.slice(0, 4).map((acc) => (
            <Card key={acc.id} className="p-4 space-y-2" stripe="danger">
              <div className="flex items-center justify-between text-xs">
                <span className="font-code font-medium text-danger-ink">
                  {acc.recordNo} · {acc.department}
                </span>
                <Badge tone={acc.mandaysLost > 0 ? 'danger' : 'warn'}>
                  {acc.mandaysLost} Mandays lost
                </Badge>
              </div>
              <div className="text-sm text-ink font-medium">{acc.briefDescription}</div>
              <div className="text-xs text-ink-muted">
                Injured: {acc.nameOfInjured} ({acc.ticketNo}) | Doctor: {acc.medicalOfficerName}
              </div>
              {acc.rootCauseDescription && (
                <div className="text-xs text-warn-ink bg-warn-tint p-2 rounded border border-warn/30">
                  <strong>5-Why cause:</strong> {acc.rootCauseDescription}
                </div>
              )}
            </Card>
          ))}
        </div>
      ),
    },
  ];
}
