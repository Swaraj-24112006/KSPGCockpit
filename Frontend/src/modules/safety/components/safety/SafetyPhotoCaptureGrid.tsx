import React from 'react';
import { Camera, Upload } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';

interface SafetyPhotoCaptureGridProps {
  title: string;
  showCompulsoryBadge?: boolean;
  beforeLabel: string;
  afterLabel: string;
  beforeAlt: string;
  afterAlt: string;
  photoBefore: string;
  photoAfter: string;
  defaultBefore: string;
  defaultAfter: string;
  onOpenCamera: (target: 'before' | 'after') => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => void;
  onClearPhoto?: (target: 'before' | 'after') => void;
}

export default function SafetyPhotoCaptureGrid({
  title,
  showCompulsoryBadge = false,
  beforeLabel,
  afterLabel,
  beforeAlt,
  afterAlt,
  photoBefore,
  photoAfter,
  defaultBefore,
  defaultAfter,
  onOpenCamera,
  onPhotoUpload,
  onClearPhoto,
}: SafetyPhotoCaptureGridProps) {
  const renderSlot = (
    target: 'before' | 'after',
    label: string,
    alt: string,
    src: string,
    defaultSrc: string
  ) => {
    const attached = Boolean(src && src !== defaultSrc);
    const inputId = `safety-photo-${target}-${alt.replace(/\W+/g, '-').toLowerCase()}`;
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink">{label}</span>
            <Badge tone={attached ? 'ok' : 'neutral'}>
              {attached ? 'Attached' : 'Optional'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            {attached && onClearPhoto && (
              <Button type="button" size="sm" variant="ghost" onClick={() => onClearPhoto(target)}>
                Clear
              </Button>
            )}
            <Button type="button" size="sm" variant="secondary" icon={Camera} onClick={() => onOpenCamera(target)}>
              Take photo
            </Button>
            <label
              htmlFor={inputId}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-line bg-surface text-xs font-medium text-ink hover:bg-sunken cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
              <input
                id={inputId}
                type="file"
                accept="image/*"
                onChange={(e) => onPhotoUpload(e, target)}
                className="hidden"
              />
            </label>
          </div>
        </div>
        <div
          className={`bg-surface border rounded-lg overflow-hidden aspect-video flex items-center justify-center p-2 ${
            attached ? 'border-ok' : 'border-line bg-sunken/30'
          }`}
        >
          <img src={src} alt={alt} className="max-h-full max-w-full object-contain rounded" />
        </div>
      </div>
    );
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between border-b border-line pb-2 gap-2">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <Badge tone="neutral">{showCompulsoryBadge ? 'Optional photos' : 'Optional'}</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderSlot('before', beforeLabel, beforeAlt, photoBefore, defaultBefore)}
        {renderSlot('after', afterLabel, afterAlt, photoAfter, defaultAfter)}
      </div>
    </Card>
  );
}
