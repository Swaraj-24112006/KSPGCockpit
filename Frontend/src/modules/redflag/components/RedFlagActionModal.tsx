import React from 'react';
import { Check, Lock, Printer, Save, Tv, X } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../types';
import { Badge, Banner, Button, CameraModal, Select, Tabs, TabItem } from '../../../ui';
import { useRedFlagActionModal } from '../hooks/useRedFlagActionModal';
import { RedFlagActionDetailsTab, RedFlagActionContainmentTab } from './actionModal/RedFlagActionDetailsTab';
import { RedFlagActionEscalationTab, RedFlagActionRcaTab } from './actionModal/RedFlagActionRcaTab';
import { RedFlagActionSustenanceTab } from './actionModal/RedFlagActionSustenanceTab';
import {
  RedFlagActionCommentsTab,
  RedFlagActionGovernanceTab,
  RedFlagEarlyClosureModal
} from './actionModal/RedFlagActionGovernanceTab';

interface RedFlagActionModalProps {
  redFlag: RedFlag;
  onClose: () => void;
  onUpdate: (id: string, updatedData: Partial<RedFlag>) => void;
  onEscalateToPpsr: (id: string) => Promise<void>;
  onConvertToKaizen: (id: string) => Promise<void>;
  onLinkToFiveS: (id: string) => Promise<void>;
  onOpenPrintSheet: (flag: RedFlag) => void;
  currentPersona?: string;
  onNavigateToModule?: (moduleKey: string) => void;
  currentRole?: RedFlagRole;
  onRoleChange?: (role: RedFlagRole) => void;
  onOpenPresentation?: (flag: RedFlag) => void;
}

export default function RedFlagActionModal({
  redFlag,
  onClose,
  onUpdate,
  onEscalateToPpsr,
  onConvertToKaizen,
  onLinkToFiveS,
  onOpenPrintSheet,
  onNavigateToModule,
  currentRole = 'Quality Custodian',
  onRoleChange,
  onOpenPresentation
}: RedFlagActionModalProps) {
  const m = useRedFlagActionModal({ redFlag, onUpdate, onEscalateToPpsr, onConvertToKaizen, onLinkToFiveS });

  const tabs: TabItem[] = [
    { id: 'details', label: '1. Initiator' },
    { id: 'containment', label: m.formData.containmentStatus === 'Verified' ? '2. Containment (Verified)' : '2. Containment' },
    { id: 'rca', label: '3. Root cause & CAPA' },
    { id: 'sustenance', label: m.formData.sustenanceAchieved ? '4. Sustenance (Passed)' : '4. Quality & 3M' },
    { id: 'escalation', label: '5. Escalations' },
    { id: 'comments', label: '6. Comments', count: m.commentsList.length },
  ];
  if (m.canReassign || m.canReopen || m.canViewAuditLogs || m.canEarlyClose) {
    tabs.push({ id: 'governance', label: '7. Governance' });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-2 sm:p-4 overflow-hidden">
      <div className="bg-surface rounded-lg w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] flex flex-col overflow-hidden border border-line">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-line bg-sunken text-ink shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Badge tone="danger">RF</Badge>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-code font-semibold text-danger-ink text-sm">{redFlag.redFlagNo}</span>
                <span className="text-ink-subtle">·</span>
                <span className="font-semibold text-sm text-ink truncate">
                  {redFlag.lineAreaName} ({redFlag.stationName})
                </span>
              </div>
              <div className="flex items-center flex-wrap gap-2 text-xs text-ink-muted mt-0.5">
                <span className="font-code">Raised: {redFlag.raisedDate}</span>
                <span>·</span>
                <span>Raised by: <span className="font-medium text-ink">{m.formData.raisedBy}</span> ({m.formData.raisedByDepartment})</span>
                <span>·</span>
                <span>QA custodian: <span className="font-medium text-ink">{m.formData.qaCustodian}</span></span>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {onOpenPresentation && (
              <Button
                size="sm"
                variant="secondary"
                icon={Tv}
                onClick={() => onOpenPresentation(redFlag)}
                title="Open 4-stage executive slide deck for this Red Flag"
              >
                4-stage slides
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              icon={Printer}
              onClick={() => onOpenPrintSheet(redFlag)}
              title="Print standard shopfloor action sheet"
            >
              Print form
            </Button>
            <Button size="sm" variant="ghost" icon={X} onClick={onClose} title="Close dialog" />
          </div>
        </div>

        <div className="bg-surface border-b border-line px-6 py-2 shrink-0 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Tabs
              tabs={tabs}
              value={m.activeTab}
              onChange={(id) => m.setActiveTab(id as typeof m.activeTab)}
              className="border-b-0"
            />
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            {m.showDevRoleSwitch && onRoleChange && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-ink-muted">Dev role:</span>
                <div className="w-40">
                  <Select
                    value={currentRole}
                    onChange={(e) => onRoleChange(e.target.value as RedFlagRole)}
                  >
                    <option value="Initiator">Initiator</option>
                    <option value="Target Person">Action Owner</option>
                    <option value="Quality Custodian">Quality Reviewer</option>
                    <option value="Plant Head">Coordinator</option>
                  </Select>
                </div>
              </div>
            )}

            {m.saveToast && (
              <Badge tone="ok">
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </Badge>
            )}
            {m.canSaveActionDraft && (m.activeTab === 'containment' || m.activeTab === 'rca') && (
              <Button size="sm" variant="secondary" icon={Save} onClick={m.handleSaveDraftInModal}>
                Save draft
              </Button>
            )}
            {m.canSaveCurrentTab ? (
              <Button size="sm" variant="primary" icon={Save} onClick={() => m.handleSaveAll()}>
                Save / submit stage
              </Button>
            ) : (
              <Badge tone="neutral">
                <Lock className="w-3 h-3" />
                <span>Read-only</span>
              </Badge>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-canvas">
          {m.activeTab === 'details' && (
            <RedFlagActionDetailsTab
              formData={m.formData}
              setFormData={m.setFormData}
              onOpenCamera={() => m.setShowCamera('evidence')}
            />
          )}
          {m.activeTab === 'containment' && (
            <RedFlagActionContainmentTab
              formData={m.formData}
              setFormData={m.setFormData}
              canSubmitContainment={m.canSubmitContainment}
              canApproveContainment={m.canApproveContainment}
              canRejectContainment={m.canRejectContainment}
              onOpenCamera={() => m.setShowCamera('closure')}
              onSubmitContainment={() => m.handleSaveAll()}
              onApproveContainment={m.handleApproveContainment}
              onRejectContainment={m.handleRejectContainment}
            />
          )}
          {m.activeTab === 'escalation' && (
            <RedFlagActionEscalationTab
              redFlag={redFlag}
              isEscalating={m.isEscalating}
              onNavigateToModule={onNavigateToModule}
              onEscalatePPSR={m.handleEscalatePPSR}
              onConvertKaizen={m.handleConvertKaizen}
              onLinkFiveS={m.handleLinkFiveS}
            />
          )}
          {m.activeTab === 'rca' && (
            <RedFlagActionRcaTab formData={m.formData} setFormData={m.setFormData} />
          )}
          {m.activeTab === 'sustenance' && (
            <RedFlagActionSustenanceTab
              redFlag={redFlag}
              formData={m.formData}
              setFormData={m.setFormData}
              canStartSustenance={m.canStartSustenance}
              canLogAudit1={m.canLogAudit1}
              canLogAudit2={m.canLogAudit2}
              canLogAudit3={m.canLogAudit3}
              canEarlyClose={m.canEarlyClose}
              canCloseFlag={m.canCloseFlag}
              onStartSustenance={m.handleStartSustenance}
              onUpdateMonthAudit={m.updateMonthAudit}
              onOpenEarlyClose={() => m.setEarlyCloseDialogOpen(true)}
              onCloseFlag={() => m.handleSaveAll('Closed')}
            />
          )}
          {m.activeTab === 'comments' && (
            <RedFlagActionCommentsTab
              redFlag={redFlag}
              commentsList={m.commentsList}
              canComment={m.canComment}
              newCommentType={m.newCommentType}
              setNewCommentType={m.setNewCommentType}
              newCommentBody={m.newCommentBody}
              setNewCommentBody={m.setNewCommentBody}
              isPostingComment={m.isPostingComment}
              serverModuleRole={m.serverModuleRole}
              isCoordinator={m.isCoordinator}
              onPostComment={m.handlePostComment}
            />
          )}
          {m.activeTab === 'governance' && (
            <RedFlagActionGovernanceTab
              redFlag={redFlag}
              departments={m.departments}
              employees={m.employees}
              canReassign={m.canReassign}
              reassignTargetDept={m.reassignTargetDept}
              setReassignTargetDept={m.setReassignTargetDept}
              reassignTargetPerson={m.reassignTargetPerson}
              setReassignTargetPerson={m.setReassignTargetPerson}
              reassignReason={m.reassignReason}
              setReassignReason={m.setReassignReason}
              onCoordinatorReassign={m.handleCoordinatorReassign}
              canReopen={m.canReopen}
              reopenTargetStatus={m.reopenTargetStatus}
              setReopenTargetStatus={m.setReopenTargetStatus}
              reopenReason={m.reopenReason}
              setReopenReason={m.setReopenReason}
              onCoordinatorReopen={m.handleCoordinatorReopen}
              canViewAuditLogs={m.canViewAuditLogs}
              loadingAuditLogs={m.loadingAuditLogs}
              auditLogs={m.auditLogs}
            />
          )}
        </div>
      </div>

      {m.earlyCloseDialogOpen && (
        <RedFlagEarlyClosureModal
          reasonInput={m.earlyCloseReasonInput}
          setReasonInput={m.setEarlyCloseReasonInput}
          onClose={() => m.setEarlyCloseDialogOpen(false)}
          onConfirm={m.handleEarlyClosureSubmit}
        />
      )}

      {m.saveError && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md">
          <Banner
            tone="danger"
            action={<Button size="sm" variant="ghost" icon={X} onClick={() => m.setSaveError(null)} />}
          >
            {m.saveError}
          </Banner>
        </div>
      )}

      {m.showCamera && (
        <CameraModal
          isOpen={true}
          onClose={() => m.setShowCamera(null)}
          onCapture={(dataUrl) => {
            if (m.showCamera === 'evidence') m.setFormData({ ...m.formData, evidencePhoto: dataUrl });
            else m.setFormData({ ...m.formData, countermeasurePhoto: dataUrl, closureEvidence: dataUrl });
            m.setShowCamera(null);
          }}
          title={m.showCamera === 'evidence' ? 'Initiator: Capture point-of-defect photo (T0)' : 'Target person: Capture containment photo (T1)'}
        />
      )}
    </div>
  );
}
