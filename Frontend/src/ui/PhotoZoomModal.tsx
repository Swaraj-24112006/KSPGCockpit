import { useEffect, useState } from 'react';
import { RefreshCw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from './Button';

export interface PhotoZoomModalProps {
  photoUrl: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function PhotoZoomModal({ photoUrl, title, subtitle, onClose }: PhotoZoomModalProps) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.5, 4));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.5, 0.5));
  const handleReset = () => { setScale(1); setRotation(0); };
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === '+' || e.key === '=') handleZoomIn();
      else if (e.key === '-') handleZoomOut();
      else if (e.key === 'r' || e.key === 'R') handleRotate();
      else if (e.key === '0') handleReset();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-canvas/95 p-4 sm:p-6 select-none"
      data-theme="control-room"
    >
      <div className="w-full max-w-5xl flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3 text-ink shadow-overlay">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-semibold text-warn-ink">High-res photo inspector</span>
            {subtitle && <span className="hidden sm:inline truncate">{subtitle}</span>}
          </div>
          <h3 className="text-sm font-semibold text-ink truncate mt-0.5">{title}</h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2.5 py-1 rounded border border-line bg-sunken text-xs font-medium font-code text-ink tabular-nums min-w-[56px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <Button type="button" size="sm" variant="secondary" icon={ZoomOut} onClick={handleZoomOut} disabled={scale <= 0.5} title="Zoom out (-)" aria-label="Zoom out" />
          <Button type="button" size="sm" variant="secondary" icon={ZoomIn} onClick={handleZoomIn} disabled={scale >= 4} title="Zoom in (+)" aria-label="Zoom in" />
          <Button type="button" size="sm" variant="secondary" icon={RotateCw} onClick={handleRotate} title="Rotate 90° (R)" aria-label="Rotate 90 degrees" />
          <Button type="button" size="sm" variant="secondary" icon={RefreshCw} onClick={handleReset} title="Reset zoom and rotation (0)" aria-label="Reset zoom" />
          <Button type="button" size="sm" variant="danger" icon={X} onClick={onClose} title="Close inspector (Esc)" aria-label="Close inspector" />
        </div>
      </div>

      <div className="flex-1 w-full max-w-6xl my-4 overflow-auto flex items-center justify-center p-4 rounded-lg border border-line bg-sunken">
        <img
          src={photoUrl}
          alt={title}
          className="max-h-[75vh] max-w-full object-contain rounded-md"
          style={{ transform: `scale(${scale}) rotate(${rotation}deg)`, transformOrigin: 'center center' }}
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="w-full max-w-md rounded-md border border-line bg-surface px-4 py-2 text-center text-xs text-ink-muted flex items-center justify-around">
        <span><strong className="text-ink">+ / -</strong> Zoom</span>
        <span><strong className="text-ink">R</strong> Rotate</span>
        <span><strong className="text-ink">0</strong> Reset</span>
        <span><strong className="text-ink">Esc</strong> Close</span>
      </div>
    </div>
  );
}

export default PhotoZoomModal;
