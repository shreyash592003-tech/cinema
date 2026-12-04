import { useEffect, useState } from 'react';
import {
  Download,
  Expand,
  Film,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Wand2,
  Plus,
} from 'lucide-react';
import type {
  ApiErrorDetail,
  AspectRatio,
  GeneratedTake,
  StoryboardShot,
} from '../types/studio';

interface CinemaMonitorProps {
  shots: StoryboardShot[];
  activeShotIndex: number;
  onSelectShotIndex: (idx: number) => void;
  aspectRatio: AspectRatio;
  activeTake: GeneratedTake | null;
  viewMode: 'animatic' | 'video';
  onViewModeChange: (mode: 'animatic' | 'video') => void;
  isGenerating: boolean;
  generationActionLabel: string;
  elapsedSeconds: number;
  error: ApiErrorDetail | null;
  onDismissError: () => void;
  onInspectShot: (shot: StoryboardShot) => void;
  onExtendTake: (take: GeneratedTake, instruction: string, duration: string) => void;
  onEditTake: (take: GeneratedTake, instruction: string) => void;
}

export function CinemaMonitor({
  shots,
  activeShotIndex,
  onSelectShotIndex,
  aspectRatio,
  activeTake,
  viewMode,
  onViewModeChange,
  isGenerating,
  generationActionLabel,
  elapsedSeconds,
  error,
  onDismissError,
  onInspectShot,
  onExtendTake,
  onEditTake,
}: CinemaMonitorProps) {
  const [isPlayingAnimatic, setIsPlayingAnimatic] = useState(true);
  const [showGrain, setShowGrain] = useState(true);
  const [warmGrade, setWarmGrade] = useState(true);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const [refinePanel, setRefinePanel] = useState<'none' | 'extend' | 'edit'>('none');
  const [extendPrompt, setExtendPrompt] = useState(
    'Continue the stabilized gimbal shot smoothly along the winding mountain road as golden-hour light deepens.'
  );
  const [extendDuration, setExtendDuration] = useState<'5s' | '8s' | '10s'>('5s');
  const [editPrompt, setEditPrompt] = useState('');

  const safeIndex = shots.length > 0 ? activeShotIndex % shots.length : 0;
  const currentShot = shots[safeIndex] ?? shots[0];

  useEffect(() => {
    if (viewMode !== 'animatic' || !isPlayingAnimatic || shots.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      onSelectShotIndex((safeIndex + 1) % shots.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [viewMode, isPlayingAnimatic, shots.length, safeIndex, onSelectShotIndex]);

  const isPortrait = aspectRatio === '9:16';

  const handleStepPrev = () => {
    if (shots.length === 0) return;
    onSelectShotIndex((safeIndex - 1 + shots.length) % shots.length);
  };

  const handleStepNext = () => {
    if (shots.length === 0) return;
    onSelectShotIndex((safeIndex + 1) % shots.length);
  };

  const handleSubmitExtend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTake || isGenerating) return;
    onExtendTake(activeTake, extendPrompt, extendDuration);
    setRefinePanel('none');
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTake || isGenerating || !editPrompt.trim()) return;
    onEditTake(activeTake, editPrompt.trim());
    setEditPrompt('');
    setRefinePanel('none');
  };

  const gimbalAnimationClass =
    currentShot?.gimbalClass === 'push'
      ? 'anim-gimbal-push'
      : currentShot?.gimbalClass === 'pull'
        ? 'anim-gimbal-pull'
        : currentShot?.gimbalClass === 'tilt'
          ? 'anim-gimbal-tilt'
          : 'anim-gimbal-pan';

  return (
    <div className="flex flex-col h-full bg-[#111113] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
      {/* Monitor header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-1 p-1 bg-[#18181B] rounded-lg border border-white/[0.06]">
          <button
            type="button"
            onClick={() => onViewModeChange('animatic')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'animatic'
                ? 'bg-[#27272A] text-[#F4F3F0]'
                : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
            }`}
          >
            Animatic Preview
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTake) onViewModeChange('video');
            }}
            disabled={!activeTake}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'video' && activeTake
                ? 'bg-[#27272A] text-[#F4F3F0] cursor-pointer'
                : activeTake
                  ? 'text-[#A1A1AA] hover:text-[#F4F3F0] cursor-pointer'
                  : 'text-[#52525B] cursor-not-allowed'
            }`}
          >
            Rendered Video
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#A1A1AA] font-mono tabular-nums">
          <span>{aspectRatio}</span>
          <span aria-hidden="true">·</span>
          <span>
            {viewMode === 'video' && activeTake
              ? `${activeTake.duration} · ${activeTake.resolution}`
              : `Shot ${currentShot ? currentShot.id : '01'} / ${String(shots.length).padStart(2, '0')}`}
          </span>
        </div>
      </div>

      {/* Main Stage Frame */}
      <div className="flex-1 flex flex-col items-center justify-center py-6">
        <div
          className={`relative w-full overflow-hidden rounded-xl bg-[#070708] border border-white/[0.1] shadow-2xl transition-all duration-300 ${
            isPortrait ? 'max-w-[332px] aspect-[9/16]' : 'max-w-full aspect-[16/9]'
          }`}
        >
          {viewMode === 'video' && activeTake ? (
            <video
              key={activeTake.id}
              src={activeTake.videoUrl}
              controls
              playsInline
              loop
              autoPlay
              className="w-full h-full object-cover bg-black"
            />
          ) : currentShot ? (
            <div className="relative w-full h-full overflow-hidden bg-[#09090B]">
              {!failedImageIds[currentShot.id] ? (
                <img
                  key={`${currentShot.id}-${isPlayingAnimatic ? 'play' : 'still'}`}
                  src={currentShot.imageUrl}
                  alt={`Shot ${currentShot.id}: ${currentShot.title} — matte black Jawa bobber`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImageIds((prev) => ({
                      ...prev,
                      [currentShot.id]: true,
                    }))
                  }
                  className={`w-full h-full object-cover will-change-transform ${
                    isPlayingAnimatic ? gimbalAnimationClass : ''
                  }`}
                  style={{
                    filter: warmGrade
                      ? 'contrast(1.06) saturate(1.08) sepia(0.08)'
                      : 'none',
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#18181B] to-[#09090B]">
                  <Film className="w-8 h-8 text-[#E5A93B] mb-3" />
                  <p className="text-sm font-medium text-[#F4F3F0]">
                    {currentShot.title}
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {currentShot.caption}
                  </p>
                </div>
              )}

              {/* Optional 35mm film grain layer */}
              {showGrain && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 cinema-grain opacity-[0.16] mix-blend-overlay"
                />
              )}

              {/* Subtle golden-hour vignette & readable bottom scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
              />

              {/* Clean bottom shot metadata inside scrim */}
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#E5A93B] font-mono tabular-nums">
                    Shot {currentShot.id} · {currentShot.lensNote}
                  </p>
                  <p className="text-sm font-semibold text-[#F4F3F0] truncate mt-0.5">
                    {currentShot.title}
                  </p>
                  <p className="text-xs text-[#D4D4D8] truncate mt-0.5">
                    {currentShot.cameraMove}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectShot(currentShot)}
                  aria-label="Inspect full resolution frame"
                  className="p-2 rounded-lg bg-black/60 hover:bg-black/80 text-[#F4F3F0] border border-white/15 transition-colors shrink-0 cursor-pointer"
                >
                  <Expand className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Active video generation progress overlay */}
          {isGenerating && (
            <div className="absolute inset-0 bg-[#070708]/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-[#E5A93B] animate-spin mb-4" />
              <p className="font-display text-base font-semibold text-[#F4F3F0]">
                {generationActionLabel}
              </p>
              <p className="text-xs text-[#A1A1AA] mt-2 max-w-[240px] leading-relaxed">
                Rendering frames with consistent matte black Jawa bobber geometry and golden-hour color grade.
              </p>
              <p className="text-xs font-mono tabular-nums text-[#E5A93B] mt-4">
                Elapsed {String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:
                {String(elapsedSeconds % 60).padStart(2, '0')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error banner (no thick left border; clean hairline card) */}
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-amber-400/25 bg-amber-950/25 p-4 text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-300">
                Video rendering could not complete
                {error.code ? ` · ${error.code}` : ''}
              </p>
              <p className="text-xs text-[#E4E4E7] leading-relaxed">
                {error.message}
              </p>
              {error.hint && (
                <p className="text-xs text-[#A1A1AA] leading-relaxed pt-1">
                  {error.hint}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="text-xs text-[#A1A1AA] hover:text-[#F4F3F0] px-2 py-1 rounded transition-colors shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Monitor Footer Controls */}
      {viewMode === 'animatic' ? (
        <div className="pt-4 border-t border-white/[0.07] space-y-3">
          {/* Shot timeline bars */}
          <div className="flex items-center gap-1.5">
            {shots.map((shot, idx) => (
              <button
                key={shot.id}
                type="button"
                onClick={() => onSelectShotIndex(idx)}
                aria-label={`Jump to Shot ${shot.id}: ${shot.title}`}
                className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? 'bg-[#E5A93B]'
                    : 'bg-white/15 hover:bg-white/30'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStepPrev}
                aria-label="Previous shot"
                className="p-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#F4F3F0] border border-white/[0.08] transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlayingAnimatic((p) => !p)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-xs font-medium text-[#F4F3F0] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlayingAnimatic ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pause Animatic
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Play Animatic
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleStepNext}
                aria-label="Next shot"
                className="p-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#F4F3F0] border border-white/[0.08] transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWarmGrade((g) => !g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  warmGrade
                    ? 'bg-[#E5A93B]/15 text-[#F4D08A] border-[#E5A93B]/35'
                    : 'bg-[#18181B] text-[#A1A1AA] border-white/[0.08] hover:text-[#F4F3F0]'
                }`}
              >
                Orange & Teal Look
              </button>
              <button
                type="button"
                onClick={() => setShowGrain((g) => !g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showGrain
                    ? 'bg-[#E5A93B]/15 text-[#F4D08A] border-[#E5A93B]/35'
                    : 'bg-[#18181B] text-[#A1A1AA] border-white/[0.08] hover:text-[#F4F3F0]'
                }`}
              >
                35mm Grain
              </button>
            </div>
          </div>
        </div>
      ) : activeTake ? (
        <div className="pt-4 border-t border-white/[0.07] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  setRefinePanel((p) => (p === 'extend' ? 'none' : 'extend'))
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  refinePanel === 'extend'
                    ? 'bg-[#E5A93B] text-[#09090B] border-[#E5A93B]'
                    : 'bg-[#18181B] text-[#F4F3F0] border-white/[0.08] hover:bg-[#27272A]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Extend Clip
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  setRefinePanel((p) => (p === 'edit' ? 'none' : 'edit'))
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  refinePanel === 'edit'
                    ? 'bg-[#E5A93B] text-[#09090B] border-[#E5A93B]'
                    : 'bg-[#18181B] text-[#F4F3F0] border-white/[0.08] hover:bg-[#27272A]'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                Edit Video
              </button>
            </div>

            <a
              href={activeTake.videoUrl}
              download={`jawa-bobber-reel-${activeTake.aspectRatio.replace(':', 'x')}-${activeTake.id.slice(0, 6)}.mp4`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#F4F3F0] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download MP4
            </a>
          </div>

          {refinePanel === 'extend' && (
            <form
              onSubmit={handleSubmitExtend}
              className="p-4 rounded-xl bg-[#18181B] border border-white/[0.08] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#F4F3F0]">
                  Extend continuation from end of clip
                </span>
                <div className="flex items-center gap-1">
                  {(['5s', '8s', '10s'] as const).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setExtendDuration(dur)}
                      className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                        extendDuration === dur
                          ? 'bg-[#E5A93B] text-[#09090B] font-medium'
                          : 'bg-[#111113] text-[#A1A1AA] hover:text-[#F4F3F0]'
                      }`}
                    >
                      +{dur}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={extendPrompt}
                onChange={(e) => setExtendPrompt(e.target.value)}
                placeholder="Describe how the camera and scene continue..."
                className="w-full rounded-lg bg-[#0D0D0F] border border-white/[0.1] px-3 py-2 text-xs text-[#F4F3F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93B]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefinePanel('none')}
                  className="px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#F4F3F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#E5A93B] text-[#09090B] hover:bg-[#EEB852] transition-colors cursor-pointer"
                >
                  Render Extension
                </button>
              </div>
            </form>
          )}

          {refinePanel === 'edit' && (
            <form
              onSubmit={handleSubmitEdit}
              className="p-4 rounded-xl bg-[#18181B] border border-white/[0.08] space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-[#F4F3F0]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#E5A93B]" />
                <span>Direct a multi-turn video revision</span>
              </div>
              <textarea
                rows={2}
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                placeholder="e.g., Slow the gimbal orbit speed and intensify the warm golden-hour rim light on the tan leather solo seat."
                className="w-full rounded-lg bg-[#0D0D0F] border border-white/[0.1] px-3 py-2 text-xs text-[#F4F3F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93B]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefinePanel('none')}
                  className="px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#F4F3F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating || !editPrompt.trim()}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#E5A93B] text-[#09090B] hover:bg-[#EEB852] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Apply Edit
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
