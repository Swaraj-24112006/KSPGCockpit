import React from 'react';
import {
  AlertTriangle,
  TrendingDown,
  Clock,
  DollarSign,
  Sparkles
} from 'lucide-react';
import { ManagementLossSummary } from '../../utils/managementLossEngine';

interface LossKpiStripProps {
  reportData: ManagementLossSummary;
}

export const LossKpiStrip: React.FC<LossKpiStripProps> = ({ reportData }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      <div className="bg-white border-2 border-rose-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-100/60 rounded-full blur-xl pointer-events-none" />
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-700 mb-1">
          <span>Production Loss</span>
          <TrendingDown className="w-4 h-4 text-rose-600" />
        </div>
        <div className="text-2xl font-black text-rose-700 font-mono">
          {reportData.totalProductionLossFGUnits.toLocaleString()}
          <span className="text-xs font-medium text-slate-500 ml-1.5">Units</span>
        </div>
        <div className="text-xs text-slate-600 mt-1 flex items-center gap-1">
          <span className="text-rose-700 font-semibold">Unbuildable volume</span> this week across assembly lines
        </div>
      </div>

      <div className="bg-white border-2 border-amber-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-100/60 rounded-full blur-xl pointer-events-none" />
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
          <span>Financial Loss at Risk</span>
          <DollarSign className="w-4 h-4 text-amber-600" />
        </div>
        <div className="text-2xl font-black text-amber-700 font-mono">
          ₹ {(reportData.totalFinancialLossINR / 100000).toFixed(2)}
          <span className="text-xs font-medium text-slate-500 ml-1.5">Lakhs</span>
        </div>
        <div className="text-xs text-slate-600 mt-1">
          Finished Goods revenue at risk from OEM line starvation
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
          <span>Critical Bottlenecks</span>
          <AlertTriangle className="w-4 h-4 text-red-600" />
        </div>
        <div className="text-2xl font-black text-slate-900 font-mono">
          {reportData.criticalItems.length}
          <span className="text-xs font-medium text-slate-500 ml-1.5">Components</span>
        </div>
        <div className="text-xs text-slate-600 mt-1">
          Out of {reportData.allTrackedComponentsCount} active BOM components in production
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
          <span>Line Stoppage Risk</span>
          <Clock className="w-4 h-4 text-amber-600" />
        </div>
        <div className="text-2xl font-black text-slate-900 font-mono">
          {reportData.totalShiftsAtRisk}
          <span className="text-xs font-medium text-slate-500 ml-1.5">Shifts</span>
        </div>
        <div className="text-xs text-slate-600 mt-1">
          ~{reportData.totalShiftsAtRisk * 8} assembly hours across {reportData.impactedAssemblyLines.length} production lines
        </div>
      </div>

      <div className="bg-white border-2 border-emerald-200 rounded-xl p-4 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/60 rounded-full blur-xl pointer-events-none" />
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1">
          <span>Recoverable via Action</span>
          <Sparkles className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="text-2xl font-black text-emerald-700 font-mono">
          {reportData.totalRecoverableUnitsWithAction.toLocaleString()}
          <span className="text-xs font-medium text-slate-500 ml-1.5">FGs</span>
        </div>
        <div className="text-xs text-slate-600 mt-1">
          ₹ {(reportData.totalRecoverableValueINR / 100000).toFixed(2)} L saved with emergency expediting
        </div>
      </div>
    </div>
  );
};
