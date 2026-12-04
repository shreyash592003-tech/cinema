import { useState } from 'react';
import { Check, Expand, Film, Grid2x2, LayoutGrid } from 'lucide-react';
import { ORIGINAL_STORYBOARD_URL } from '../data/storyboard';
import type { GenerationMode, StoryboardShot } from '../types/studio';

interface StoryboardGridProps {
  shots: StoryboardShot[];
  mode: GenerationMode;
  selectedShotIds: string[];
  onToggleShot: (shotId: string) => void;
  onFocusShotPrompt: (shot: StoryboardShot) => void;
  onInspectShot: (shot: StoryboardShot) => void;
  onInspectFullSheet: () => void;
  onSelectPresetSequence: (shotIds: string[]) => void;
}

export function StoryboardGrid({
  shots,
  mode,
  selectedShotIds,
  onToggleShot,
  onFocusShotPrompt,
  onInspectShot,
  onInspectFullSheet,
  onSelectPresetSequence,
}: StoryboardGridProps) {
  const [sheetView, setSheetView] = useState<'cards' | 'original'>('cards');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const selectionSummary =
    mode === 'text'
      ? 'Text-only mode ignores frame references'
      : mode === 'single'
        ? '1 active shot selected as starting frame'
        : mode === 'keyframe'
          ? `${selectedShotIds.length} of 2 keyframes selected (Start → End)`
          : `${selectedShotIds.length} of 6 reference shots selected`;

  return (
    <section
      id="storyboard"
      className="py-20 border-t border-white/[0.07] scroll-mt-20"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#E5A93B] tracking-wide">
            10-Shot Reference Sequence · Matte Black Jawa Bobber
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3F0] [text-wrap:balance]">
            Storyboard Contact Sheet
          </h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Every frame is extracted cleanly from your uploaded storyboard grid without caption bars or watermarks. Select shots below to anchor bike geometry and lighting during video generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#111113] rounded-lg border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setSheetView('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sheetView === 'cards'
                  ? 'bg-[#27272A] text-[#F4F3F0]'
                  : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Shot Cards
            </button>
            <button
              type="button"
              onClick={() => setSheetView('original')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sheetView === 'original'
                  ? 'bg-[#27272A] text-[#F4F3F0]'
                  : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              Original Sheet
            </button>
          </div>
        </div>
      </div>

      {/* Quick Sequence Filters & Selection Status */}
      {sheetView === 'cards' && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/[0.06]">
          <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
            {selectionSummary}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSelectPresetSequence(['01', '02', '04', '09', '08', '10'])
              }
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#111113] hover:bg-[#1C1C20] text-[#D4D4D8] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hero Reveal Cut (6)
            </button>
            <button
              type="button"
              onClick={() => onSelectPresetSequence(['04', '09', '07', '02'])}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#111113] hover:bg-[#1C1C20] text-[#D4D4D8] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mechanical Details (4)
            </button>
            <button
              type="button"
              onClick={() => onSelectPresetSequence(['01', '10'])}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#111113] hover:bg-[#1C1C20] text-[#D4D4D8] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Profile to Action (2)
            </button>
          </div>
        </div>
      )}

      {sheetView === 'original' ? (
        <div className="bg-[#111113] border border-white/[0.08] rounded-2xl p-4 sm:p-6">
          <div className="relative overflow-hidden rounded-xl bg-[#070708]">
            <img
              src={ORIGINAL_STORYBOARD_URL}
              alt="Complete 10-panel Jawa Bobber cinematic motorcycle storyboard sheet"
              referrerPolicy="no-referrer"
              className="w-full h-auto block"
            />
            <button
              type="button"
              onClick={onInspectFullSheet}
              className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-black/75 hover:bg-black/90 text-xs font-medium text-[#F4F3F0] border border-white/15 transition-colors cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5" />
              Open Fullscreen
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
            <span>Uploaded Master Storyboard Grid · 10 Sequential Frames</span>
            <span className="font-mono tabular-nums">1536 × 1024 Source</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          {shots.map((shot) => {
            const selectedPos = selectedShotIds.indexOf(shot.id);
            const isSelected = mode !== 'text' && selectedPos !== -1;

            const roleLabel =
              mode === 'keyframe' && selectedPos === 0
                ? 'Start Frame'
                : mode === 'keyframe' && selectedPos === 1
                  ? 'End Frame'
                  : mode === 'single' && isSelected
                    ? 'Active Frame'
                    : isSelected
                      ? `Ref ${selectedPos + 1}`
                      : null;

            return (
              <article
                key={shot.id}
                className={`group flex flex-col rounded-2xl overflow-hidden bg-[#111113] border transition-colors duration-200 ${
                  isSelected
                    ? 'border-[#E5A93B]/75'
                    : 'border-white/[0.08] hover:border-white/20'
                }`}
              >
                {/* Clean 9:14 portrait image frame */}
                <div className="relative aspect-[3/4] overflow-hidden bg-[#09090B]">
                  {!failedImages[shot.id] ? (
                    <img
                      src={shot.imageUrl}
                      alt={`Shot ${shot.id}: ${shot.title}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [shot.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#18181B]">
                      <Film className="w-6 h-6 text-[#E5A93B] mb-2" />
                      <span className="text-xs text-[#D4D4D8]">{shot.title}</span>
                    </div>
                  )}

                  {/* Measured top-right inspect control */}
                  <button
                    type="button"
                    onClick={() => onInspectShot(shot)}
                    aria-label={`Inspect Shot ${shot.id} fullscreen`}
                    className="absolute top-3 right-3 p-2 rounded-lg bg-black/65 hover:bg-black/85 text-[#F4F3F0] border border-white/15 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Expand className="w-3.5 h-3.5" />
                  </button>

                  {/* Bottom scrim for clean shot index & selection state */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums font-medium text-[#F4F3F0]">
                      {shot.id}
                    </span>
                    {roleLabel && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#E5A93B]">
                        <Check className="w-3.5 h-3.5" />
                        {roleLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Unboxed editorial metadata + functional actions */}
                <div className="flex flex-col flex-1 p-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F4F3F0] leading-snug">
                      {shot.title}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
                      {shot.caption}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#71717A] mt-2">
                      {shot.lensNote}
                    </p>
                  </div>

                  <div className="mt-auto pt-3 border-t border-white/[0.06] flex items-center gap-2">
                    <button
                      type="button"
                      disabled={mode === 'text'}
                      onClick={() => onToggleShot(shot.id)}
                      className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        mode === 'text'
                          ? 'bg-[#18181B] text-[#52525B] cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#E5A93B] text-[#09090B] hover:bg-[#EEB852] cursor-pointer'
                            : 'bg-[#18181B] text-[#F4F3F0] hover:bg-[#27272A] cursor-pointer'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocusShotPrompt(shot)}
                      className="px-3 py-2 text-xs font-medium rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Direct
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
