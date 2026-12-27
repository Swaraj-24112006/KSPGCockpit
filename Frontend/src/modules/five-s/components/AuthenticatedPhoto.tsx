import React from 'react';
import { cx } from '../../../lib/cx';
import { usePhotoUrl } from '../hooks/usePhotoUrl';

interface AuthPhotoProps {
  photoId: string;
  alt: string;
  className?: string;
  onClick?: (resolvedUrl: string) => void;
}

export const AuthenticatedPhoto: React.FC<AuthPhotoProps> = ({
  photoId,
  alt,
  className = '',
  onClick,
}) => {
  const { url, loading, error } = usePhotoUrl(photoId);

  if (loading) {
    return (
      <div
        className={cx(
          'flex items-center justify-center rounded border border-line bg-sunken text-xs text-ink-muted',
          className
        )}
      >
        Loading...
      </div>
    );
  }

  if (error || !url) {
    return (
      <div
        className={cx(
          'flex items-center justify-center rounded border border-danger bg-danger-tint text-xs text-danger-ink',
          className
        )}
      >
        Restricted
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className={className}
      onClick={onClick ? () => onClick(url) : undefined}
    />
  );
};
