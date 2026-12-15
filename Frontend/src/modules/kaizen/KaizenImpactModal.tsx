import React, { useState } from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Download,
  FileText,
  Printer,
  Settings,
  ShieldCheck,
  X
} from 'lucide-react';
import { Kaizen, KaizenImpactAssessment, ImpactItem, AllocatedResource } from '../../types';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { Banner, Button, Card } from '../../ui';
import { KaizenImpactSheetBody } from './components/impact/KaizenImpactSheetBody';

interface KaizenImpactModalProps {
  kaizen: Kaizen;
  onClose: () => void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  mode?: 'review' | 'closure';
}

export default function KaizenImpactModal({
  kaizen,
  onClose,
  onUpdateKaizen,
}: KaizenImpactModalProps) {
  const defaultImpacts: KaizenImpactAssessment = kaizen.impactAssessment || {
    decidedInReview: false,
    fiveMChange: {
      required: true,
      description: 'Check 5M (Man, Machine, Material, Method, Measurement) changes & revise standard parameters',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    safetyImpact: {
      required: true,
      description: 'Perform EHS risk assessment & safety SOP check',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    pfdUpdate: {
      required: true,
      description: 'Revise Process Flow Diagram (PFD) drawing',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    pfmeaUpdate: {
      required: true,
      description: 'Update PFMEA failure mode RPN score & control measures',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    allocatedResources: [],
    overallClosureStatus: 'In-Progress'
  };

  const [impactData, setImpactData] = useState<KaizenImpactAssessment>(defaultImpacts);
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [currentWorker, setCurrentWorker] = useState<string>(kaizen.ideaBy || 'Kaizen Initiator');
  const [newResourceName, setNewResourceName] = useState('');
  const [newResourceRole, setNewResourceRole] = useState('Quality Engineer');
  const [newResourceTask, setNewResourceTask] = useState('PFMEA & Quality Inspection Update');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const toggleRequired = (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => {
    setImpactData((prev) => {
      const item = prev[key];
      const newRequired = !item.required;
      return {
        ...prev,
        [key]: {
          ...item,
          required: newRequired,
          status: newRequired ? (item.status === 'Not Required' ? 'Pending' : item.status) : 'Not Required'
        }
      };
    });
  };

  const updateImpactItem = (
    key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate',
    fields: Partial<ImpactItem>
  ) => {
    setImpactData((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...fields }
    }));
  };

  const handleAddResource = () => {
    if (!newResourceName.trim()) return;
    const newRes: AllocatedResource = {
      id: `res-${Date.now()}`,
      name: newResourceName.trim(),
      role: newResourceRole.trim(),
      taskAssigned: newResourceTask.trim()
    };
    setImpactData((prev) => ({
      ...prev,
      allocatedResources: [...prev.allocatedResources, newRes]
    }));
    setNewResourceName('');
    showToast(`Allocated resource ${newRes.name} for ${newRes.taskAssigned}`);
  };

  const handleRemoveResource = (id: string) => {
    setImpactData((prev) => ({
      ...prev,
      allocatedResources: prev.allocatedResources.filter((r) => r.id !== id)
    }));
  };

  const handleCompleteItem = (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => {
    const today = new Date().toISOString().split('T')[0];
    updateImpactItem(key, {
      status: 'Completed',
      completedBy: currentWorker,
      completedDate: today
    });
    showToast(`Marked ${key.toUpperCase()} as completed by ${currentWorker}`);
  };

  const handleSaveAssessment = () => {
    const updated: KaizenImpactAssessment = {
      ...impactData,
      decidedInReview: true,
      reviewedDate: new Date().toISOString().split('T')[0],
      reviewedBy: 'CFT Committee Lead',
      overallClosureStatus: impactData.overallClosureStatus === 'Fully Closed' ? 'Fully Closed' : 'Actions Allocated'
    };

    onUpdateKaizen(kaizen.id, { impactAssessment: updated });
    showToast(`Review decisions and resource allocations saved for Kaizen ${kaizen.srNo}.`);
  };

  const handleSubmitFinalClosure = () => {
    const today = new Date().toISOString().split('T')[0];
    const updated: KaizenImpactAssessment = {
      ...impactData,
      overallClosureStatus: 'Fully Closed',
      closedBy: currentWorker,
      closureDate: today,
      closureRemarks: `All 5M, Safety, PFD, and PFMEA impacts fully audited and completed by ${currentWorker}.`
    };

    onUpdateKaizen(kaizen.id, { impactAssessment: updated });
    showToast(`Kaizen ${kaizen.srNo} process impact closure submitted.`);
    setTimeout(() => onClose(), 1200);
  };

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('fivem-impact-sheet-container', {
      filename: `5M_Impact_Sheet_${kaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const items = [
    { key: 'fiveMChange' as const, label: '5M changes (Man, Machine, Material, Method, Measurement)', icon: Settings },
    { key: 'safetyImpact' as const, label: 'Safety & EHS risk evaluation', icon: ShieldCheck },
    { key: 'pfdUpdate' as const, label: 'Process flow diagram (PFD) revision', icon: FileText },
    { key: 'pfmeaUpdate' as const, label: 'PFMEA RPN score & failure mode update', icon: ClipboardList }
  ];

  const totalRequired = items.filter((i) => impactData[i.key].required).length;
  const totalCompleted = items.filter((i) => impactData[i.key].required && impactData[i.key].status === 'Completed').length;
  const isAllCompleted = totalRequired > 0 && totalCompleted === totalRequired;

  return (
    <div className="fixed inset-0 bg-ink/75 z-50 flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
      <div className="bg-canvas rounded-lg max-w-5xl w-full p-4 sm:p-6 md:p-8 border border-line relative space-y-6 my-4 text-ink">
        {toastMsg && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4">
            <Banner tone="ok">{toastMsg}</Banner>
          </div>
        )}

        <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Button size="sm" variant="secondary" icon={ArrowLeft} onClick={onClose}>
            Back to committee review
          </Button>

          <div className="flex items-center gap-2 flex-wrap justify-end">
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
              onClick={() => triggerA4Print('fivem-impact-sheet-container', `5M Impact Sheet - ${kaizen.srNo}`)}
            >
              Print A4 sheet
            </Button>

            <Button size="sm" variant="ghost" icon={X} onClick={onClose} title="Close modal" />
          </div>
        </Card>

        <KaizenImpactSheetBody
          kaizen={kaizen}
          impactData={impactData}
          items={items}
          totalRequired={totalRequired}
          totalCompleted={totalCompleted}
          isAllCompleted={isAllCompleted}
          newResourceName={newResourceName}
          setNewResourceName={setNewResourceName}
          newResourceRole={newResourceRole}
          setNewResourceRole={setNewResourceRole}
          newResourceTask={newResourceTask}
          setNewResourceTask={setNewResourceTask}
          currentWorker={currentWorker}
          setCurrentWorker={setCurrentWorker}
          toggleRequired={toggleRequired}
          updateImpactItem={updateImpactItem}
          handleAddResource={handleAddResource}
          handleRemoveResource={handleRemoveResource}
          handleCompleteItem={handleCompleteItem}
          handleSaveAssessment={handleSaveAssessment}
          handleSubmitFinalClosure={handleSubmitFinalClosure}
        />

        <div className="flex items-center justify-between pt-2">
          <Button size="sm" variant="secondary" icon={ArrowLeft} onClick={onClose}>
            Back to committee review
          </Button>
          <span className="text-xs text-ink-muted font-code">
            Document ID: {kaizen.srNo}
          </span>
        </div>
      </div>
    </div>
  );
}
