import React from 'react';
import PpsrSystem from './PpsrSystem';
import { PpsrReport, Kaizen, PpsrMeetingLog } from '../../types';
import type { RoleCategory, PpsrSubTab } from '../../lib/rbac';

interface PpsrModuleProps {
  reports: PpsrReport[];
  kaizens: Kaizen[];
  userRole?: RoleCategory;
  onAddReport: (reportData: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateReport: (id: string, updatedFields: Partial<PpsrReport>) => Promise<boolean> | void;
  onCloseReport?: (id: string, closingDate: string, remarks?: string) => Promise<boolean> | void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  activePpsrTab?: PpsrSubTab;
  setActivePpsrTab?: (tab: PpsrSubTab) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  onInspectReport: (report: PpsrReport) => void;
  meetings: PpsrMeetingLog[];
  onAddMeeting: (meetingData: Partial<PpsrMeetingLog>) => void;
  // Draft & operator submitted tracking support
  drafts?: PpsrReport[];
  submittedReports?: PpsrReport[];
  onRefreshSubmitted?: () => Promise<void> | void;
  onSaveDraft?: (data: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateDraft?: (id: string, data: Partial<PpsrReport>) => Promise<boolean> | void;
  onDeleteDraft?: (id: string) => void;
}

export default function PpsrModule({
  reports,
  kaizens,
  onAddReport,
  onUpdateReport,
  onCloseReport,
  onUpdateKaizen,
  activePpsrTab,
  setActivePpsrTab,
  initialAction,
  onClearInitialAction,
  onInspectReport,
  meetings,
  onAddMeeting,
  userRole,
  drafts,
  submittedReports,
  onRefreshSubmitted,
  onSaveDraft,
  onUpdateDraft,
  onDeleteDraft,
}: PpsrModuleProps) {
  return (
    <PpsrSystem
      reports={reports}
      kaizens={kaizens}
      onAddReport={onAddReport}
      onUpdateReport={onUpdateReport}
      onCloseReport={onCloseReport}
      onUpdateKaizen={onUpdateKaizen}
      activePpsrTab={activePpsrTab}
      setActivePpsrTab={setActivePpsrTab}
      initialAction={initialAction}
      onClearInitialAction={onClearInitialAction}
      onInspectReport={onInspectReport}
      meetings={meetings}
      onAddMeeting={onAddMeeting}
      userRole={userRole}
      drafts={drafts}
      submittedReports={submittedReports}
      onRefreshSubmitted={onRefreshSubmitted}
      onSaveDraft={onSaveDraft}
      onUpdateDraft={onUpdateDraft}
      onDeleteDraft={onDeleteDraft}
    />
  );
}
