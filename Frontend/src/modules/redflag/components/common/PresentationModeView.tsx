import React, { useState, useEffect } from 'react';
import {
  Tv,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Maximize,
  Minimize,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { Badge, Button } from '../../../../ui';

export interface SlideItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  content: React.ReactNode;
}

interface PresentationModeViewProps {
  moduleName: string;
  moduleIcon?: React.ReactNode;
  slides: SlideItem[];
  onExit: () => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

export default function PresentationModeView({
  moduleName,
  moduleIcon,
  slides,
  onExit,
  isSidebarHidden = false,
  onToggleSidebar
}: PresentationModeViewProps) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isAutoPlaying) {
      interval = setInterval(() => {
        setCurrentSlideIndex(prev => (prev + 1) % slides.length);
      }, 10000);
    }
    return () => clearInterval(interval);
  }, [isAutoPlaying, slides.length]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const nextSlide = () => setCurrentSlideIndex(prev => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlideIndex(prev => (prev - 1 + slides.length) % slides.length);
  const currentSlide = slides[currentSlideIndex] || slides[0];

  return (
    <div
      data-theme="control-room"
      className="flex flex-col h-full min-h-[85vh] bg-canvas text-ink rounded-lg overflow-hidden border border-line"
    >
      <div className="bg-surface px-5 py-3.5 flex flex-wrap items-center justify-between border-b border-line gap-3 shrink-0">
        <div className="flex items-center gap-3">
          {moduleIcon || <Tv className="w-5 h-5 text-brand" />}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-muted">
                {moduleName} · Gemba presentation mode
              </span>
              {currentSlide?.badge && <Badge tone="info">{currentSlide.badge}</Badge>}
            </div>
            <h2 className="text-base font-semibold text-ink">
              {currentSlide?.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onToggleSidebar && (
            <Button
              type="button"
              size="sm"
              variant={isSidebarHidden ? 'primary' : 'secondary'}
              icon={isSidebarHidden ? PanelLeftOpen : PanelLeftClose}
              onClick={onToggleSidebar}
              title={isSidebarHidden ? 'Show left navigation window' : 'Hide left navigation window for fullscreen'}
            >
              {isSidebarHidden ? 'Show navigation' : 'Hide navigation'}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant={isAutoPlaying ? 'primary' : 'secondary'}
            icon={isAutoPlaying ? Pause : Play}
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            title="Auto-play slides (10s cycle)"
          >
            {isAutoPlaying ? 'Playing' : 'Auto-cycle'}
          </Button>

          <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
            <Button type="button" size="sm" variant="ghost" icon={ChevronLeft} onClick={prevSlide} title="Previous slide" aria-label="Previous slide" />
            <span className="text-xs font-medium px-2 text-ink tabular-nums">
              {currentSlideIndex + 1} / {slides.length}
            </span>
            <Button type="button" size="sm" variant="ghost" icon={ChevronRight} onClick={nextSlide} title="Next slide" aria-label="Next slide" />
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={isFullscreen ? Minimize : Maximize}
            onClick={toggleFullscreen}
            title="Toggle browser fullscreen"
            aria-label="Toggle fullscreen"
          />

          <Button type="button" size="sm" variant="danger" icon={X} onClick={onExit} title="Exit presentation mode" aria-label="Exit" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-canvas">
        <div className="max-w-7xl mx-auto">
          {currentSlide?.content}
        </div>
      </div>

      <div className="bg-surface px-5 py-3 border-t border-line flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentSlideIndex(idx)}
              className={`h-2 rounded-xs transition-all cursor-pointer ${
                idx === currentSlideIndex ? 'w-8 bg-brand' : 'w-2 bg-line hover:bg-ink-muted'
              }`}
              title={s.title}
              aria-label={`Go to slide ${idx + 1}: ${s.title}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span>Control room view</span>
          {isSidebarHidden && <Badge tone="ok">Sidebar hidden</Badge>}
        </div>
      </div>
    </div>
  );
}
