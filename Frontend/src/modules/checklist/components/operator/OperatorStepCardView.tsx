import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Camera,
  Send,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { StepItem } from './operatorTypes';

interface OperatorStepCardViewProps {
  allSteps: StepItem[];
  activeStepIndex: number;
  setActiveStepIndex: React.Dispatch<React.SetStateAction<number>>;
  totalStepsCount: number;
  completedCount: number;
  failCount: number;
  currentStepItem?: StepItem;
  isSummaryStep: boolean;
  stationNumber: string;
  machineOkCount: number;
  machineTotalCount: number;
  pokayokeOkCount: number;
  pokayokeTotalCount: number;
  submitError: string | null;
  onViewReference: (url: string) => void;
  onOpenCamera: (id: string, isPokayoke: boolean, label?: string, title?: string) => void;
  onStatusChange: (step: StepItem, status: 'OK' | 'NOT_OK', autoAdvance: boolean) => void;
  onSubmitChecklist: () => void;
}

export const OperatorStepCardView: React.FC<OperatorStepCardViewProps> = ({
  allSteps,
  activeStepIndex,
  setActiveStepIndex,
  totalStepsCount,
  completedCount,
  failCount,
  currentStepItem,
  isSummaryStep,
  stationNumber,
  machineOkCount,
  machineTotalCount,
  pokayokeOkCount,
  pokayokeTotalCount,
  submitError,
  onViewReference,
  onOpenCamera,
  onStatusChange,
  onSubmitChecklist,
}) => {
  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl shadow-sm p-4 sm:p-7 space-y-5">
      <div className="space-y-2 border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-lg font-black text-xs">
              {isSummaryStep ? 'SUMMARY' : `CHECKPOINT ${activeStepIndex + 1} OF ${totalStepsCount}`}
            </span>
            {!isSummaryStep && currentStepItem && (
              <span className="text-xs font-semibold text-slate-500">
                {currentStepItem.kind === 'machine' ? 'Machine Standard' : 'Pokayoke Sensor'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500">
              {completedCount}/{totalStepsCount} done
            </span>
            {failCount > 0 && (
              <span className="text-xs font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md border border-rose-200">
                {failCount} NOT OK
              </span>
            )}
          </div>
        </div>

        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-amber-500 h-full transition-all duration-300 rounded-full"
            style={{
              width: `${isSummaryStep ? 100 : ((activeStepIndex + 1) / totalStepsCount) * 100}%`,
            }}
          />
        </div>
      </div>

      {!isSummaryStep && currentStepItem ? (
        <div className="space-y-5 py-1">
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
              {currentStepItem.title}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {currentStepItem.subTitle} • Frequency: {currentStepItem.freq}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1">
            <div className="text-xs font-extrabold uppercase text-slate-500 tracking-wider">
              {currentStepItem.specLabel}
            </div>
            <div className="font-mono font-bold text-slate-900 text-base sm:text-lg">
              {currentStepItem.specValue}
            </div>
          </div>

          {currentStepItem.referencePhotoUrl && (
            <div className="bg-indigo-50/80 border border-indigo-200/90 rounded-2xl p-3.5 flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentStepItem.referencePhotoUrl}
                  alt="Reference Standard"
                  onClick={() => currentStepItem.referencePhotoUrl && onViewReference(currentStepItem.referencePhotoUrl)}
                  className="w-12 h-12 rounded-xl object-cover border border-indigo-300 shadow-xs shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold uppercase text-indigo-700 tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                    <span>Visual Standard SOP</span>
                  </div>
                  <p className="text-xs text-slate-700 font-semibold truncate mt-0.5">
                    Coordinator standard reference condition
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => currentStepItem.referencePhotoUrl && onViewReference(currentStepItem.referencePhotoUrl)}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0 transition-all shadow-xs"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Standard</span>
              </button>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {currentStepItem.photos.length > 0 ? (
                currentStepItem.photos.map((ph, idx) => (
                  <div key={ph.id} className="relative group shrink-0">
                    <img
                      src={ph.dataUrl}
                      alt={`Evidence ${idx + 1}`}
                      className="w-12 h-12 object-cover rounded-xl border border-emerald-500 shadow-2xs"
                    />
                    <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-xs font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      ✓
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5 pl-1">
                  <Camera className="w-4 h-4 text-amber-600" />
                  {currentStepItem.photoRequired ? 'Live camera photo required' : 'Optional photo evidence'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenCamera(
                  currentStepItem.id,
                  currentStepItem.kind === 'pokayoke',
                  currentStepItem.photoRequirementLabel,
                  currentStepItem.title
                )
              }
              className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shrink-0 shadow-2xs transition-all active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{currentStepItem.photos.length > 0 ? '+ Add Photo' : 'Snap Photo'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onStatusChange(currentStepItem, 'OK', true)}
              className={`py-4 px-4 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm ${
                currentStepItem.status === 'OK'
                  ? 'bg-emerald-600 text-white ring-2 ring-emerald-400'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-2 border-emerald-300'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>PASS / OK</span>
            </button>

            <button
              type="button"
              onClick={() => onStatusChange(currentStepItem, 'NOT_OK', false)}
              className={`py-4 px-4 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm ${
                currentStepItem.status === 'NOT_OK'
                  ? 'bg-rose-600 text-white ring-2 ring-rose-400'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-2 border-rose-300'
              }`}
            >
              <XCircle className="w-5 h-5" />
              <span>NOT OK</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 py-4 text-center">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-900">Checklist Ready</h3>
            <p className="text-xs text-slate-500 mt-1">
              Station {stationNumber} inspection verified.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-400 uppercase block">Machine Checks</span>
              <span className="text-base font-bold font-mono text-slate-900">
                {machineOkCount} / {machineTotalCount} OK
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-400 uppercase block">Pokayoke Checks</span>
              <span className="text-base font-bold font-mono text-slate-900">
                {pokayokeOkCount} / {pokayokeTotalCount} OK
              </span>
            </div>
          </div>

          {submitError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onSubmitChecklist}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 active:scale-98"
          >
            <Send className="w-4 h-4" />
            <span>Submit Checklist</span>
          </button>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={activeStepIndex === 0}
          onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-30 flex items-center gap-1 transition-all"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>

        <div className="flex items-center gap-1 overflow-x-auto px-1 py-1 max-w-[220px] sm:max-w-xs scrollbar-none">
          {allSteps.map((step, idx) => {
            const isCurrent = idx === activeStepIndex;
            let bgClass = 'bg-slate-200 text-slate-600';
            if (step.status === 'OK') bgClass = 'bg-emerald-500 text-white';
            if (step.status === 'NOT_OK') bgClass = 'bg-rose-500 text-white';

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={`w-6 h-6 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center justify-center ${bgClass} ${
                  isCurrent ? 'ring-2 ring-slate-900 font-black scale-110' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setActiveStepIndex((prev) => Math.min(totalStepsCount, prev + 1))}
          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-1 transition-all active:scale-95"
        >
          {isSummaryStep ? 'Summary' : activeStepIndex === totalStepsCount - 1 ? 'Review' : 'Next'}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
