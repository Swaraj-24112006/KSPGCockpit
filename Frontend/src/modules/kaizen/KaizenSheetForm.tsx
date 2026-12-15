import React from 'react';
import { Clock, Save, Send } from 'lucide-react';
import { Kaizen } from '../../types';
import { Badge, Banner, Button, CameraModal, Card, Field, Input, Select, Textarea } from '../../ui';
import { useKaizenSheetForm } from './hooks/useKaizenSheetForm';
import { formatSavedTimestamp } from './components/form/kaizenFormUtils';
import { KaizenPhotoDropBox } from './components/form/KaizenPhotoDropBox';
import { KaizenBenefitsMatrix } from './components/form/KaizenBenefitsMatrix';

interface KaizenSheetFormProps {
  initialData?: Kaizen | null;
  onAddKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSaveDraft?: (draft: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSubmitKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onCancel: () => void;
}

export default function KaizenSheetForm({
  initialData,
  onAddKaizen,
  onSaveDraft,
  onSubmitKaizen,
  onCancel
}: KaizenSheetFormProps) {
  const f = useKaizenSheetForm({ initialData, onAddKaizen, onSaveDraft, onSubmitKaizen });

  return (
    <Card padding="none" className="max-w-5xl mx-auto my-6">
      <div className="bg-sunken px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-line gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold text-ink">
              {f.draftId ? 'Edit Kaizen draft' : 'Kaizen sheet (continuous improvement)'}
            </h2>
            {f.draftSrNo && (
              <Badge tone="warn">
                <span className="font-code">{f.draftSrNo}</span>
              </Badge>
            )}
          </div>
          <div className="flex items-center flex-wrap gap-3 mt-1">
            <p className="text-xs text-ink-muted">
              {f.draftId ? 'Update draft or complete all fields for final submission' : 'Submit daily improvements and estimate operational impact'}
            </p>
            {f.lastSavedTime && (
              <Badge tone="ok">
                <Clock className="w-3 h-3" />
                <span className="font-code">Last saved: {formatSavedTimestamp(f.lastSavedTime)}</span>
              </Badge>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={f.handleSubmit} className="p-6 space-y-6">
        {f.error && (
          <Banner tone="danger" title="Incomplete mandatory fields">
            <span className="whitespace-pre-line">{f.error}</span>
          </Banner>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-sunken border border-line rounded-lg">
          <Field label="Minifactory" required>
            <Select value={f.minifactory} onChange={(e) => f.setMinifactory(e.target.value)}>
              <option value="">Select mini-factory...</option>
              <option value="MF1">MF1 (Vacuum &amp; Oil Pump)</option>
              <option value="MF2">MF2 (EGR Products)</option>
              <option value="MF3">MF3 (BPV Products)</option>
              <option value="Machining">Machining</option>
              <option value="Logistic">Logistic</option>
              <option value="Quality">Quality</option>
            </Select>
          </Field>
          <Field label="Area / zone" required>
            <Input
              type="text"
              value={f.area}
              onChange={(e) => f.setArea(e.target.value)}
              placeholder="e.g. Line A"
            />
          </Field>
          <Field label="Location" required>
            <Input
              type="text"
              value={f.location}
              onChange={(e) => f.setLocation(e.target.value)}
              placeholder="e.g. Bay 4 West"
            />
          </Field>
          <Field label="Machine / station">
            <Input
              type="text"
              value={f.machine}
              onChange={(e) => f.setMachine(e.target.value)}
              placeholder="e.g. Press #3"
            />
          </Field>
        </div>

        <Field label="Improvement idea title" required>
          <Input
            type="text"
            value={f.title}
            onChange={(e) => f.setTitle(e.target.value)}
            placeholder="e.g. Quick-Connect Pneumatic Fittings Upgrade"
          />
        </Field>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card padding="md" stripe="danger" className="bg-sunken">
            <Field label="Problem / before status" required>
              <Textarea
                value={f.problemBefore}
                onChange={(e) => f.setProblemBefore(e.target.value)}
                rows={4}
                placeholder="Describe the problem, inefficiencies, hazards, or standard process limits clearly..."
              />
            </Field>
          </Card>

          <Card padding="md" stripe="ok" className="bg-sunken">
            <Field label="Counter measure / after improvement" required>
              <Textarea
                value={f.counterMeasureAfter}
                onChange={(e) => f.setCounterMeasureAfter(e.target.value)}
                rows={4}
                placeholder="Describe what modification was built, engineered, cleaned, or re-organized..."
              />
            </Field>
          </Card>
        </div>

        <Card padding="md" className="bg-sunken space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-line pb-2 gap-2">
            <h3 className="text-sm font-semibold text-ink">
              Before &amp; after visual proof documentation
            </h3>
            <Badge tone="danger">Compulsory photos required</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <KaizenPhotoDropBox
              target="before"
              headerLabel="Photos: Before status"
              emptyTitle="No before photo attached"
              altText="Status before"
              photoUrl={f.photoBefore}
              hoveredTarget={f.hoveredPhotoTarget}
              focusedTarget={f.focusedPhotoTarget}
              pasteFeedback={f.pasteFeedback}
              onHoverChange={f.setHoveredPhotoTarget}
              onFocusChange={f.setFocusedPhotoTarget}
              onPaste={(e) => f.handlePasteImage(e, 'before')}
              onPasteClick={() => f.handlePasteClipboardClick('before')}
              onOpenCamera={() => f.setCameraTarget('before')}
              onUpload={(e) => f.handlePhotoUpload(e, 'before')}
            />
            <KaizenPhotoDropBox
              target="after"
              headerLabel="Photos: After improvement"
              emptyTitle="No after photo attached"
              altText="Status after"
              photoUrl={f.photoAfter}
              hoveredTarget={f.hoveredPhotoTarget}
              focusedTarget={f.focusedPhotoTarget}
              pasteFeedback={f.pasteFeedback}
              onHoverChange={f.setHoveredPhotoTarget}
              onFocusChange={f.setFocusedPhotoTarget}
              onPaste={(e) => f.handlePasteImage(e, 'after')}
              onPasteClick={() => f.handlePasteClipboardClick('after')}
              onOpenCamera={() => f.setCameraTarget('after')}
              onUpload={(e) => f.handlePhotoUpload(e, 'after')}
            />
          </div>
        </Card>

        <KaizenBenefitsMatrix
          benefits={f.benefits}
          toggleBenefit={f.toggleBenefit}
          costSave={f.costSave}
          setCostSave={f.setCostSave}
          benefitsReasons={f.benefitsReasons}
        />

        <Field
          label="Result / outcomes"
          hint="Expected or measured status change, cycle time saved, or scrap reduction."
        >
          <Textarea
            value={f.result}
            onChange={(e) => f.setResult(e.target.value)}
            rows={3}
            placeholder="Describe the overall measured results, time saved, worker safety feelings, or scrap reduction..."
          />
        </Field>

        <Card padding="md" className="bg-sunken space-y-4">
          <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
            Team members, creation, and target closing timelines
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Prepared by (idea by)" required>
              <Input
                type="text"
                value={f.ideaBy}
                onChange={(e) => {
                  f.setIdeaBy(e.target.value);
                  f.setPreparedBy(e.target.value);
                }}
                placeholder="e.g. Originator name"
              />
            </Field>
            <Field label="Implemented by">
              <Input
                type="text"
                value={f.implementedBy}
                onChange={(e) => f.setImplementedBy(e.target.value)}
                placeholder="Name or department"
              />
            </Field>
            <Field label="Suggestion / logging date" required>
              <Input
                type="date"
                value={f.suggestionDate}
                onChange={(e) => f.setSuggestionDate(e.target.value)}
                className="font-code"
              />
            </Field>
            <Field label="Closing target date">
              <Input
                type="date"
                value={f.closingTargetDate}
                onChange={(e) => f.setClosingTargetDate(e.target.value)}
                className="font-code"
              />
            </Field>
            <Field label="Actual implemented date">
              <Input
                type="date"
                value={f.implementedDate}
                onChange={(e) => f.setImplementedDate(e.target.value)}
                className="font-code"
              />
            </Field>
            <div className="flex items-end">
              <p className="text-xs text-ink-muted leading-normal">
                Review committee members can finalize approvals, edit remarks, and decide "Kaizen" vs "Good Point" classification status in the committee portal.
              </p>
            </div>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-line">
          <div className="text-xs text-ink-muted flex items-center gap-2">
            <Badge tone="ok" dot>Drafts save with timestamps</Badge>
            <span>Final submission requires all mandatory fields.</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="secondary" icon={Save} onClick={f.handleSaveDraftClick}>
              Save draft
            </Button>
            <Button type="submit" variant="primary" icon={Send}>
              Submit Kaizen sheet
            </Button>
          </div>
        </div>
      </form>

      <CameraModal
        isOpen={f.cameraTarget !== null}
        onClose={() => f.setCameraTarget(null)}
        onCapture={f.handleCameraCapture}
        title={`Take ${f.cameraTarget === 'before' ? 'before' : 'after'} photo`}
      />
    </Card>
  );
}
