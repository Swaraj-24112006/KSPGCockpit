import React from 'react';
import {
  AlertTriangle,
  Box,
  Building2,
  Database,
  Tag,
  Truck
} from 'lucide-react';
import { AuditActionType, AuditLogEntry } from '../../types';

export function exportAuditLogsCsv(processedLogs: AuditLogEntry[]) {
  const headers = [
    'Log ID',
    'Timestamp (UTC+5:30)',
    'Stage',
    'Event Action',
    'Entity ID',
    'Entity Type',
    'Performed By (User/Station)',
    'Status Transition',
    'Location / Plant',
    'Audit Description'
  ];

  const rows = processedLogs.map((l) => [
    l.id,
    l.timestamp,
    `"${l.stageName}"`,
    `"${l.actionTitle}"`,
    `"${l.entityId}"`,
    l.entityType,
    `"${l.actor}"`,
    `"${l.statusAfter}"`,
    `"${l.location || 'Takwe Plant'}"`,
    `"${l.description.replace(/"/g, '""')}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `KSPG-IATF16949-AuditTrail-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function getActionBadge(actionType: AuditActionType) {
  switch (actionType) {
    case 'BOX_PACKED':
      return {
        icon: <Box className="w-3 h-3 text-emerald-600" />,
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-200'
      };
    case 'ITEM_SCANNED':
      return {
        icon: <Tag className="w-3 h-3 text-teal-600" />,
        bg: 'bg-teal-50 text-teal-800 border-teal-200'
      };
    case 'FACTORY_DISPATCH_DIRECT':
      return {
        icon: <Truck className="w-3 h-3 text-blue-600" />,
        bg: 'bg-blue-50 text-blue-800 border-blue-200'
      };
    case 'FACTORY_DISPATCH_INTERCOMPANY':
      return {
        icon: <Truck className="w-3 h-3 text-amber-600" />,
        bg: 'bg-amber-50 text-amber-800 border-amber-200'
      };
    case 'SISTER_CONCERN_RECEIVED':
      return {
        icon: <Building2 className="w-3 h-3 text-purple-600" />,
        bg: 'bg-purple-50 text-purple-800 border-purple-200'
      };
    case 'SISTER_CONCERN_DISPATCH':
      return {
        icon: <Truck className="w-3 h-3 text-indigo-600" />,
        bg: 'bg-indigo-50 text-indigo-800 border-indigo-200'
      };
    case 'QA_CONTAINMENT_ISSUED':
      return {
        icon: <AlertTriangle className="w-3 h-3 text-rose-600" />,
        bg: 'bg-rose-50 text-rose-800 border-rose-200'
      };
    default:
      return {
        icon: <Database className="w-3 h-3 text-slate-600" />,
        bg: 'bg-slate-100 text-slate-700 border-slate-200'
      };
  }
}

export function getStatusAfterBadge(status: string) {
  if (status.includes('In Warehouse of Sister Concern')) {
    return 'bg-purple-50 text-purple-800 border-purple-200';
  }
  if (status.includes('In Warehouse')) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (status.includes('In Transit') || status.includes('Delivered')) {
    return 'bg-blue-50 text-blue-800 border-blue-200';
  }
  if (status.includes('Quarantined')) {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}
