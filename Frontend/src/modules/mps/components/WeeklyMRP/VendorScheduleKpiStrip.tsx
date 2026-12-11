import React from 'react';
import { AlertCircle, Share2 } from 'lucide-react';
import { VendorDeliverySchedule, WeekDefinition } from '../../types';

interface VendorScheduleKpiStripProps {
  summaryMetrics: {
    totalComponents: number;
    commonPartsCount: number;
    shortagesCount: number;
    totalGrossReq: number;
    totalInwardPromised: number;
    totalDeficitQty: number;
  };
  scopeMode: 'WEEK' | 'MONTH';
  activeWeek?: WeekDefinition;
  vendorDeliverySchedules: VendorDeliverySchedule[];
}

export const VendorScheduleKpiStrip: React.FC<VendorScheduleKpiStripProps> = ({
  summaryMetrics,
  scopeMode,
  activeWeek,
  vendorDeliverySchedules
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Components</div>
        <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
          {summaryMetrics.totalComponents}{' '}
          <span className="text-xs text-slate-400 font-normal">items</span>
        </div>
        <div className="text-xs text-slate-500 mt-0.5">Across all Finished Goods</div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-blue-200 shadow-xs bg-blue-50/20">
        <div className="text-xs text-blue-800 font-medium uppercase tracking-wider flex items-center gap-1">
          <Share2 className="w-3 h-3 text-blue-600" />
          Common Parts (Multi-FG)
        </div>
        <div className="text-xl font-bold text-blue-900 mt-1 font-mono">
          {summaryMetrics.commonPartsCount}{' '}
          <span className="text-xs text-blue-700 font-normal">shared</span>
        </div>
        <div className="text-xs text-blue-600 mt-0.5">Shared in multiple FGs</div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">
          {scopeMode === 'WEEK' ? `Gross Req (${activeWeek?.weekLabel})` : 'Total Month Gross Req'}
        </div>
        <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
          {summaryMetrics.totalGrossReq.toLocaleString()}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">Production requirement</div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20">
        <div className="text-xs text-emerald-800 font-medium uppercase tracking-wider">
          Scheduled Inward Delivery
        </div>
        <div className="text-xl font-bold text-emerald-700 mt-1 font-mono">
          +{summaryMetrics.totalInwardPromised.toLocaleString()}
        </div>
        <div className="text-xs text-emerald-600 mt-0.5">Promised by vendors</div>
      </div>

      <div
        className={`p-3 rounded-xl border shadow-xs ${
          summaryMetrics.shortagesCount > 0
            ? 'bg-rose-50 border-rose-200'
            : 'bg-emerald-50 border-emerald-200'
        }`}
      >
        <div
          className={`text-xs font-medium uppercase tracking-wider flex items-center gap-1 ${
            summaryMetrics.shortagesCount > 0 ? 'text-rose-800' : 'text-emerald-800'
          }`}
        >
          {summaryMetrics.shortagesCount > 0 && <AlertCircle className="w-3 h-3 text-rose-600" />}
          Deficit / Shortages
        </div>
        <div
          className={`text-xl font-bold mt-1 font-mono ${
            summaryMetrics.shortagesCount > 0 ? 'text-rose-700' : 'text-emerald-700'
          }`}
        >
          {summaryMetrics.shortagesCount}{' '}
          <span className="text-xs font-normal">
            {summaryMetrics.shortagesCount === 1 ? 'part' : 'parts'}
          </span>
        </div>
        <div className="text-xs mt-0.5 font-medium text-rose-600">
          {summaryMetrics.shortagesCount > 0
            ? `-${summaryMetrics.totalDeficitQty.toLocaleString()} units net gap`
            : '100% adequate coverage'}
        </div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active PO Schedules</div>
        <div className="text-xl font-bold text-slate-900 mt-1 font-mono">
          {vendorDeliverySchedules.filter((s) => s.deliveryStatus !== 'CANCELLED').length}{' '}
          <span className="text-xs text-slate-400 font-normal">batches</span>
        </div>
        <div className="text-xs text-slate-500 mt-0.5">Tracked in system</div>
      </div>
    </div>
  );
};
