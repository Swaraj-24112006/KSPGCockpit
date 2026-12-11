import React, { useState } from 'react';
import { PpsrMeetingLog, PpsrReport } from '../../../types';

export function usePpsrSystemMetrics(
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => void,
  onAddMeeting?: (data: Partial<PpsrMeetingLog>) => void
) {
  const [showAddMeeting, setShowAddMeeting] = useState(false);
  const [mtgDate, setMtgDate] = useState(new Date().toISOString().split('T')[0]);
  const [mtgChairperson, setMtgChairperson] = useState('');
  const [mtgAttendees, setMtgAttendees] = useState('');
  const [mtgKeyDiscussionPoints, setMtgKeyDiscussionPoints] = useState('');
  const [mtgSelectedPpsrIds, setMtgSelectedPpsrIds] = useState<string[]>([]);
  const [mtgNextReviewDate, setMtgNextReviewDate] = useState('');

  const [editingReport, setEditingReport] = useState<PpsrReport | null>(null);
  const [editJiraNumber, setEditJiraNumber] = useState('');
  const [editWeek, setEditWeek] = useState('');
  const [editCoach, setEditCoach] = useState('');
  const [editCft, setEditCft] = useState('');
  const [editStdStatusMF, setEditStdStatusMF] = useState<'Pending' | 'Completed' | 'N/A'>('Pending');
  const [editStdDate, setEditStdDate] = useState('');
  const [editResponsibility, setEditResponsibility] = useState('');
  const [editPpsrEndDate, setEditPpsrEndDate] = useState('');
  const [editProdQtyBefore, setEditProdQtyBefore] = useState<number>(0);
  const [editRejectedQtyBefore, setEditRejectedQtyBefore] = useState<number>(0);
  const [editProdQtyAfter, setEditProdQtyAfter] = useState<number>(0);
  const [editRejectedQtyAfter, setEditRejectedQtyAfter] = useState<number>(0);
  const [editPerSetRejectionCost, setEditPerSetRejectionCost] = useState<number>(0);
  const [editRemarks, setEditRemarks] = useState('');
  const [editEffectivityText, setEditEffectivityText] = useState('');
  const [editCustDemandQtyMonth, setEditCustDemandQtyMonth] = useState<number>(0);

  const handleStartEditingReport = (report: PpsrReport) => {
    setEditingReport(report);
    setEditJiraNumber(report.jiraNumber || '');
    setEditWeek(report.week || 'WK-' + (new Date().getMonth() * 4 + 1));
    setEditCoach(report.coach || '');
    setEditCft(report.cft || '');
    setEditStdStatusMF(report.stdStatusMF || 'Pending');
    setEditStdDate(report.stdDate || '');
    setEditResponsibility(report.responsibility || report.projectLeader || '');
    setEditPpsrEndDate(report.ppsrEndDate || '');
    setEditProdQtyBefore(report.prodQtyBefore !== undefined ? report.prodQtyBefore : 1000);
    setEditRejectedQtyBefore(report.rejectedQtyBefore !== undefined ? report.rejectedQtyBefore : 0);
    setEditProdQtyAfter(report.prodQtyAfter !== undefined ? report.prodQtyAfter : 1000);
    setEditRejectedQtyAfter(report.rejectedQtyAfter !== undefined ? report.rejectedQtyAfter : 0);
    setEditPerSetRejectionCost(report.perSetRejectionCost !== undefined ? report.perSetRejectionCost : 100);
    setEditRemarks(report.remarks || '');
    setEditEffectivityText(report.effectivityText || '');
    setEditCustDemandQtyMonth(report.custDemandQtyMonth !== undefined ? report.custDemandQtyMonth : 5000);
  };

  const calculateSpreadsheetFields = (inputs: {
    prodQtyBefore?: number;
    rejectedQtyBefore?: number;
    prodQtyAfter?: number;
    rejectedQtyAfter?: number;
    custDemandQtyMonth?: number;
    perSetRejectionCost?: number;
    createdAt?: string;
    stdDate?: string;
    ppsrEndDate?: string;
  }) => {
    const prodQtyBefore = Number(inputs.prodQtyBefore) || 0;
    const rejectedQtyBefore = Number(inputs.rejectedQtyBefore) || 0;
    const prodQtyAfter = Number(inputs.prodQtyAfter) || 0;
    const rejectedQtyAfter = Number(inputs.rejectedQtyAfter) || 0;
    const custDemandQtyMonth = Number(inputs.custDemandQtyMonth) || 0;
    const perSetRejectionCost = Number(inputs.perSetRejectionCost) || 0;

    const pctBefore = prodQtyBefore > 0 ? Number(((rejectedQtyBefore / prodQtyBefore) * 100).toFixed(2)) : 0;
    const pctAfter = prodQtyAfter > 0 ? Number(((rejectedQtyAfter / prodQtyAfter) * 100).toFixed(2)) : 0;
    const custDemandQtyAnnum = custDemandQtyMonth * 12;
    const qtyMonthBeforeRejPct = Math.round(custDemandQtyMonth * (pctBefore / 100));
    const qtyMonthAfterRejPct = Math.round(custDemandQtyMonth * (pctAfter / 100));
    const qtyMonthSavedRejPct = Math.max(0, qtyMonthBeforeRejPct - qtyMonthAfterRejPct);
    const costSavePerMonth = qtyMonthSavedRejPct * perSetRejectionCost;
    const costSavePerAnnum = costSavePerMonth * 12;

    let effDaysStd = 0;
    if (inputs.createdAt && inputs.stdDate) {
      const start = new Date(inputs.createdAt);
      const end = new Date(inputs.stdDate);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        effDaysStd = Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
      }
    }

    let effDaysClosePpsr = 0;
    if (inputs.createdAt && inputs.ppsrEndDate) {
      const start = new Date(inputs.createdAt);
      const end = new Date(inputs.ppsrEndDate);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        effDaysClosePpsr = Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
      }
    }

    return {
      pctBefore, pctAfter, custDemandQtyAnnum,
      qtyMonthBeforeRejPct, qtyMonthAfterRejPct, qtyMonthSavedRejPct,
      costSavePerMonth, costSavePerAnnum, effDaysStd, effDaysClosePpsr
    };
  };

  const handleSaveSpreadsheetMetrics = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;

    const calc = calculateSpreadsheetFields({
      prodQtyBefore: editProdQtyBefore,
      rejectedQtyBefore: editRejectedQtyBefore,
      prodQtyAfter: editProdQtyAfter,
      rejectedQtyAfter: editRejectedQtyAfter,
      custDemandQtyMonth: editCustDemandQtyMonth,
      perSetRejectionCost: editPerSetRejectionCost,
      createdAt: editingReport.createdAt,
      stdDate: editStdDate,
      ppsrEndDate: editPpsrEndDate
    });

    const updatedData: Partial<PpsrReport> = {
      jiraNumber: editJiraNumber,
      week: editWeek,
      coach: editCoach,
      cft: editCft,
      stdStatusMF: editStdStatusMF,
      stdDate: editStdDate,
      effDaysStd: calc.effDaysStd,
      responsibility: editResponsibility,
      ppsrEndDate: editPpsrEndDate,
      effDaysClosePpsr: calc.effDaysClosePpsr,
      prodQtyBefore: editProdQtyBefore,
      rejectedQtyBefore: editRejectedQtyBefore,
      pctBefore: calc.pctBefore,
      prodQtyAfter: editProdQtyAfter,
      rejectedQtyAfter: editRejectedQtyAfter,
      pctAfter: calc.pctAfter,
      effectivityText: editEffectivityText,
      custDemandQtyMonth: editCustDemandQtyMonth,
      custDemandQtyAnnum: calc.custDemandQtyAnnum,
      qtyMonthBeforeRejPct: calc.qtyMonthBeforeRejPct,
      qtyMonthAfterRejPct: calc.qtyMonthAfterRejPct,
      qtyMonthSavedRejPct: calc.qtyMonthSavedRejPct,
      perSetRejectionCost: editPerSetRejectionCost,
      costSavePerMonth: calc.costSavePerMonth,
      costSavePerAnnum: calc.costSavePerAnnum,
      remarks: editRemarks
    };

    onUpdateReport(editingReport.id, updatedData);
    setEditingReport(null);
  };

  const handleSaveMeetingMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMeeting) return;
    onAddMeeting({
      meetingDate: mtgDate,
      chairperson: mtgChairperson,
      attendees: mtgAttendees,
      keyDiscussionPoints: mtgKeyDiscussionPoints,
      discussedPpsrIds: mtgSelectedPpsrIds,
      nextReviewDate: mtgNextReviewDate
    });
    setShowAddMeeting(false);
    setMtgChairperson('');
    setMtgAttendees('');
    setMtgKeyDiscussionPoints('');
    setMtgSelectedPpsrIds([]);
    setMtgNextReviewDate('');
  };

  return {
    showAddMeeting, setShowAddMeeting,
    mtgDate, setMtgDate, mtgChairperson, setMtgChairperson,
    mtgAttendees, setMtgAttendees, mtgKeyDiscussionPoints, setMtgKeyDiscussionPoints,
    mtgSelectedPpsrIds, setMtgSelectedPpsrIds, mtgNextReviewDate, setMtgNextReviewDate,
    editingReport, setEditingReport,
    editJiraNumber, setEditJiraNumber, editWeek, setEditWeek,
    editCoach, setEditCoach, editCft, setEditCft,
    editStdStatusMF, setEditStdStatusMF, editStdDate, setEditStdDate,
    editResponsibility, setEditResponsibility, editPpsrEndDate, setEditPpsrEndDate,
    editProdQtyBefore, setEditProdQtyBefore, editRejectedQtyBefore, setEditRejectedQtyBefore,
    editProdQtyAfter, setEditProdQtyAfter, editRejectedQtyAfter, setEditRejectedQtyAfter,
    editPerSetRejectionCost, setEditPerSetRejectionCost, editRemarks, setEditRemarks,
    editEffectivityText, setEditEffectivityText, editCustDemandQtyMonth, setEditCustDemandQtyMonth,
    handleStartEditingReport, handleSaveSpreadsheetMetrics, handleSaveMeetingMinutes
  };
}
