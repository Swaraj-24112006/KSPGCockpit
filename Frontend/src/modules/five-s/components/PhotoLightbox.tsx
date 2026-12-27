import React from 'react';
import { Button, Dialog } from '../../../ui';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';

interface PhotoLightboxProps {
  src?: string;
  photoId?: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  src,
  photoId,
  title,
  subtitle,
  onClose,
}) => {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-3">
        {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
        <div className="p-2 overflow-auto flex items-center justify-center rounded border border-line bg-canvas">
          {photoId ? (
            <AuthenticatedPhoto
              photoId={photoId}
              alt={title}
              className="max-h-[70vh] w-auto max-w-full object-contain rounded border border-line"
            />
          ) : src ? (
            <img
              src={src}
              alt={title}
              className="max-h-[70vh] w-auto max-w-full object-contain rounded border border-line"
            />
          ) : null}
        </div>
      </div>
    </Dialog>
  );
};
