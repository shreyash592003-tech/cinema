import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ORIGINAL_STORYBOARD_URL } from '../data/storyboard';
import type { StoryboardShot } from '../types/studio';

interface LightboxModalProps {
  shot: StoryboardShot | null;
  showFullSheet: boolean;
  onClose: () => void;
  onPrevShot: () => void;
  onNextShot: () => void;
}

export function LightboxModal({
  shot,
  showFullSheet,
  onClose,
  onPrevShot,
  onNextShot,
}: LightboxModalProps) {
  const isOpen = Boolean(shot) || showFullSheet;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (shot && e.key === 'ArrowLeft') onPrevShot();
      if (shot && e.key === 'ArrowRight') onNextShot();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, shot, onClose, onPrevShot, onNextShot]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        showFullSheet
          ? 'Full Storyboard Sheet'
          : shot
            ? `Shot ${shot.id}: ${shot.title}`
            : 'Frame Lightbox'
      }
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-8"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className="flex items-center justify-between gap-4 max-w-6xl w-full mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          {showFullSheet ? (
            <>
              <p className="text-xs font-mono text-[#E5A93B]">
                Master Reference Sheet · 10 Panels
              </p>
              <h3 className="font-display text-lg font-semibold text-[#F4F3F0] truncate">
                Jawa Bobber Golden-Hour Storyboard
              </h3>
            </>
          ) : shot ? (
            <>
              <p className="text-xs font-mono tabular-nums text-[#E5A93B]">
                Shot {shot.id} · {shot.lensNote}
              </p>
              <h3 className="font-display text-lg font-semibold text-[#F4F3F0] truncate">
                {shot.title}
              </h3>
            </>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close lightbox"
          className="p-2.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#F4F3F0] border border-white/15 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Media viewport */}
      <div
        className="flex-1 flex items-center justify-center my-4 min-h-0 relative max-w-6xl w-full mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {shot && (
          <button
            type="button"
            onClick={onPrevShot}
            aria-label="Previous shot"
            className="hidden sm:flex p-3 rounded-full bg-[#18181B]/90 hover:bg-[#27272A] text-[#F4F3F0] border border-white/15 transition-colors cursor-pointer mr-4 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="max-h-full max-w-full flex items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#09090B]">
          <img
            src={showFullSheet ? ORIGINAL_STORYBOARD_URL : shot?.imageUrl}
            alt={
              showFullSheet
                ? 'Complete 10-panel Jawa Bobber storyboard sheet'
                : shot
                  ? `Shot ${shot.id}: ${shot.title}`
                  : ''
            }
            referrerPolicy="no-referrer"
            className="max-h-[74vh] max-w-full w-auto h-auto object-contain block"
          />
        </div>

        {shot && (
          <button
            type="button"
            onClick={onNextShot}
            aria-label="Next shot"
            className="hidden sm:flex p-3 rounded-full bg-[#18181B]/90 hover:bg-[#27272A] text-[#F4F3F0] border border-white/15 transition-colors cursor-pointer ml-4 shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom caption */}
      <div
        className="max-w-3xl w-full mx-auto text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {shot ? (
          <p className="text-xs sm:text-sm text-[#D4D4D8]">
            {shot.caption} <span aria-hidden="true">·</span> {shot.cameraMove}
          </p>
        ) : (
          <p className="text-xs text-[#A1A1AA]">
            Press ESC to close · All 10 frames sliced individually for reference-guided video rendering
          </p>
        )}
      </div>
    </div>
  );
}
