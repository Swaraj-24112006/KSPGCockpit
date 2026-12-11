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
import type { BadgeTone } from '../../../../ui';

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

export function getActionBadge(actionType: AuditActionType): { icon: React.ReactNode; tone: BadgeTone } {
  switch (actionType) {
    case 'BOX_PACKED':
      return { icon: <Box className="w-3 h-3" />, tone: 'ok' };
    case 'ITEM_SCANNED':
      return { icon: <Tag className="w-3 h-3" />, tone: 'info' };
    case 'FACTORY_DISPATCH_DIRECT':
      return { icon: <Truck className="w-3 h-3" />, tone: 'info' };
    case 'FACTORY_DISPATCH_INTERCOMPANY':
      return { icon: <Truck className="w-3 h-3" />, tone: 'warn' };
    case 'SISTER_CONCERN_RECEIVED':
      return { icon: <Building2 className="w-3 h-3" />, tone: 'warn' };
    case 'SISTER_CONCERN_DISPATCH':
      return { icon: <Truck className="w-3 h-3" />, tone: 'info' };
    case 'QA_CONTAINMENT_ISSUED':
      return { icon: <AlertTriangle className="w-3 h-3" />, tone: 'danger' };
    default:
      return { icon: <Database className="w-3 h-3" />, tone: 'neutral' };
  }
}

export function getStatusAfterTone(status: string): BadgeTone {
  if (status.includes('Quarantined')) return 'danger';
  if (status.includes('Sister Concern')) return 'warn';
  if (status.includes('In Warehouse')) return 'ok';
  if (status.includes('In Transit') || status.includes('Delivered')) return 'info';
  return 'neutral';
}
