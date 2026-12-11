import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Camera,
  Send,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { StepItem } from './operatorTypes';

interface OperatorGuidedListViewProps {
  allSteps: StepItem[];
  completedCount: number;
  totalStepsCount: number;
  submitError: string | null;
  onViewReference: (url: string) => void;
  onOpenCamera: (id: string, isPokayoke: boolean, label?: string, title?: string) => void;
  onStatusChange: (step: StepItem, status: 'OK' | 'NOT_OK', autoAdvance: boolean) => void;
  onSubmitChecklist: () => void;
}

export const OperatorGuidedListView: React.FC<OperatorGuidedListViewProps> = ({
  allSteps,
  completedCount,
  totalStepsCount,
  submitError,
  onViewReference,
  onOpenCamera,
  onStatusChange,
  onSubmitChecklist,
}) => {
  return (
    <div className="space-y-3">
      {allSteps.map((step, idx) => (
        <div
          key={step.id}
          className={`bg-white border rounded-2xl p-3.5 sm:p-4 shadow-2xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            step.status === 'OK'
              ? 'border-emerald-200 bg-emerald-50/30'
              : step.status === 'NOT_OK'
                ? 'border-rose-200 bg-rose-50/30'
                : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                step.status === 'OK'
                  ? 'bg-emerald-600 text-white'
                  : step.status === 'NOT_OK'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              #{idx + 1}
            </div>

            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-black text-slate-900">{step.title}</span>
                <span className="text-xs text-slate-500 font-mono">({step.freq})</span>
              </div>
              <p className="text-xs font-mono text-amber-900 font-bold mt-0.5">
                {step.specLabel}: {step.specValue}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {step.referencePhotoUrl && (
              <button
                type="button"
                onClick={() => step.referencePhotoUrl && onViewReference(step.referencePhotoUrl)}
                className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-all"
                title="View Coordinator Standard Photo"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs hidden sm:inline">SOP</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenCamera(
                  step.id,
                  step.kind === 'pokayoke',
                  step.photoRequirementLabel,
                  step.title
                )
              }
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 border transition-all ${
                step.photos.length > 0
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Attach live photo"
            >
              <Camera className="w-3.5 h-3.5 text-amber-600" />
              {step.photos.length > 0 && <span className="text-xs font-mono">({step.photos.length})</span>}
            </button>

            <button
              type="button"
              onClick={() => onStatusChange(step, 'OK', false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                step.status === 'OK'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>OK</span>
            </button>

            <button
              type="button"
              onClick={() => onStatusChange(step, 'NOT_OK', false)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                step.status === 'NOT_OK'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-rose-50 hover:text-rose-700'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>NOT OK</span>
            </button>
          </div>
        </div>
      ))}

      <div className="pt-2">
        {submitError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onSubmitChecklist}
          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-2xl transition-all shadow-sm flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" />
          <span>Submit Verified Checklist ({completedCount}/{totalStepsCount})</span>
        </button>
      </div>
    </div>
  );
};
