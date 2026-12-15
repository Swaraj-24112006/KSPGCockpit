import React from 'react';
import { Camera, Check, Clipboard, Upload } from 'lucide-react';
import { Badge, Button } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface KaizenPhotoDropBoxProps {
  target: 'before' | 'after';
  headerLabel: string;
  emptyTitle: string;
  altText: string;
  photoUrl: string | null;
  hoveredTarget: 'before' | 'after' | null;
  focusedTarget: 'before' | 'after' | null;
  pasteFeedback: { target: 'before' | 'after'; message: string; type: 'success' | 'info' } | null;
  onHoverChange: (target: 'before' | 'after' | null) => void;
  onFocusChange: (target: 'before' | 'after' | null) => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onPasteClick: () => void;
  onOpenCamera: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function KaizenPhotoDropBox({
  target,
  headerLabel,
  emptyTitle,
  altText,
  photoUrl,
  hoveredTarget,
  focusedTarget,
  pasteFeedback,
  onHoverChange,
  onFocusChange,
  onPaste,
  onPasteClick,
  onOpenCamera,
  onUpload,
}: KaizenPhotoDropBoxProps) {
  const isHighlighted = focusedTarget === target || hoveredTarget === target;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink">{headerLabel}</span>
          {photoUrl ? (
            <Badge tone="ok">Attached</Badge>
          ) : (
            <Badge tone="danger">Required *</Badge>
          )}
        </div>
        {isHighlighted && (
          <Badge tone="info">
            <Clipboard className="w-3 h-3" />
            <span>Ready for Ctrl+V</span>
          </Badge>
        )}
      </div>

      <div
        id={`photo-box-${target}`}
        tabIndex={0}
        onMouseEnter={() => onHoverChange(target)}
        onMouseLeave={() => onHoverChange(null)}
        onFocus={() => onFocusChange(target)}
        onBlur={() => onFocusChange(null)}
        onPaste={onPaste}
        className={cx(
          'bg-surface border border-dashed rounded-lg overflow-hidden aspect-video relative flex items-center justify-center p-2 group transition-colors outline-none cursor-pointer',
          isHighlighted
            ? 'border-brand bg-brand-tint/30'
            : photoUrl
              ? 'border-ok'
              : 'border-line-strong bg-sunken hover:border-brand'
        )}
      >
        {pasteFeedback && pasteFeedback.target === target && (
          <div className={cx(
            'absolute top-2 left-2 right-2 z-30 text-xs font-medium px-3 py-1.5 rounded-md border flex items-center gap-1.5',
            pasteFeedback.type === 'success'
              ? 'bg-ok-tint border-ok text-ok-ink'
              : 'bg-surface border-line text-ink'
          )}>
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{pasteFeedback.message}</span>
          </div>
        )}

        {photoUrl ? (
          <>
            <img
              src={photoUrl}
              alt={altText}
              className="max-h-full max-w-full object-contain rounded"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 flex flex-wrap items-center justify-center gap-2 p-3 transition-opacity">
              <Button
                size="sm"
                variant="primary"
                icon={Clipboard}
                onClick={(e) => {
                  e.stopPropagation();
                  onPasteClick();
                }}
                title="Paste new image from clipboard (Ctrl+V)"
              >
                Paste (Ctrl+V)
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Camera}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCamera();
                }}
              >
                Retake photo
              </Button>
              <label
                onClick={(e) => e.stopPropagation()}
                className="cursor-pointer inline-flex items-center gap-1.5 h-[var(--control-h)] px-3 bg-surface text-ink border border-line-strong hover:bg-sunken text-xs font-medium rounded-md transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Replace photo</span>
                <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
              </label>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2.5 text-ink-muted w-full h-full p-2 text-center">
            <div className="w-10 h-10 rounded-lg bg-surface border border-line flex items-center justify-center text-ink-muted">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-ink">{emptyTitle}</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Paste copied image with <span className="font-code font-medium text-brand-ink">Ctrl+V</span> or choose:
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
              <Button
                size="sm"
                variant="secondary"
                icon={Clipboard}
                onClick={(e) => {
                  e.stopPropagation();
                  onPasteClick();
                }}
                title="Paste image directly from clipboard (Ctrl+V)"
              >
                Paste (Ctrl+V)
              </Button>
              <Button
                size="sm"
                variant="primary"
                icon={Camera}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCamera();
                }}
              >
                Camera
              </Button>
              <label
                onClick={(e) => e.stopPropagation()}
                className="cursor-pointer inline-flex items-center gap-1.5 h-[var(--control-h)] px-3 bg-surface text-ink border border-line-strong hover:bg-sunken text-xs font-medium rounded-md transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
