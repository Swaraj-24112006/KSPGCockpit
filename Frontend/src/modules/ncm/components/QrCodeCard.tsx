import React, { useEffect, useState } from 'react';
import { Card, Spinner } from '../../../ui';
import { generateQrDataUrl } from '../utils/qrHelper';

interface QrCodeCardProps {
  value: string;
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({
  value,
  label,
  sublabel,
  size = 'md',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(value).then((url) => {
      if (active) setDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [value]);

  const dimClass =
    size === 'sm' ? 'w-20 h-20' : size === 'lg' ? 'w-44 h-44' : 'w-28 h-28';

  return (
    <Card className="inline-flex flex-col items-center p-2.5 text-center bg-sunken">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for ${value}`}
          className={`${dimClass} object-contain rounded bg-white p-1 border border-line`}
        />
      ) : (
        <div
          className={`${dimClass} flex items-center justify-center bg-surface text-ink-muted rounded border border-line`}
        >
          <Spinner size="md" />
        </div>
      )}
      {label && <div className="mt-1.5 text-xs font-semibold text-ink">{label}</div>}
      {sublabel && (
        <div className="text-xs font-code text-ink-muted max-w-[160px] truncate">
          {sublabel}
        </div>
      )}
    </Card>
  );
};
