import { Download, Film, Play, Plus } from 'lucide-react';
import type { GeneratedTake } from '../types/studio';

interface ReelCutLibraryProps {
  takes: GeneratedTake[];
  activeTakeId: string | null;
  isGenerating: boolean;
  onSelectTake: (take: GeneratedTake) => void;
  onQuickExtend: (take: GeneratedTake) => void;
  onScrollToDirector: () => void;
}

export function ReelCutLibrary({
  takes,
  activeTakeId,
  isGenerating,
  onSelectTake,
  onQuickExtend,
  onScrollToDirector,
}: ReelCutLibraryProps) {
  return (
    <section
      id="reel-cut"
      className="py-20 border-t border-white/[0.07] scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#E5A93B] tracking-wide">
            Session Dailies · Multi-Turn Takes
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3F0] [text-wrap:balance]">
            Rendered Reel Cuts
          </h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Every generated take is stored in your session for instant playback, seamless 3–10 second tail extensions, multi-turn revisions, and MP4 export.
          </p>
        </div>

        <p className="text-xs font-mono tabular-nums text-[#A1A1AA]">
          {takes.length} {takes.length === 1 ? 'Take Rendered' : 'Takes Rendered'}
        </p>
      </div>

      {takes.length === 0 ? (
        <div className="rounded-2xl bg-[#111113] border border-white/[0.08] p-10 sm:p-14 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-[#18181B] border border-white/[0.08] flex items-center justify-center mb-4">
            <Film className="w-5 h-5 text-[#E5A93B]" />
          </div>
          <h3 className="font-display text-lg font-semibold text-[#F4F3F0]">
            No rendered clips in this session yet
          </h3>
          <p className="text-sm text-[#A1A1AA] mt-2 max-w-md leading-relaxed">
            Configure your aspect ratio, duration, and storyboard references in the Director panel above, then render your first 9:16 Jawa Bobber take.
          </p>
          <button
            type="button"
            onClick={onScrollToDirector}
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#E5A93B] hover:bg-[#EEB852] text-xs font-semibold text-[#09090B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go to Director Console
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {takes.map((take, idx) => {
            const isActive = take.id === activeTakeId;
            const kindLabel =
              take.kind === 'extended'
                ? 'Extended Cut'
                : take.kind === 'edited'
                  ? 'Edited Revision'
                  : 'Original Render';

            return (
              <article
                key={take.id}
                className={`flex flex-col rounded-2xl overflow-hidden bg-[#111113] border transition-colors ${
                  isActive
                    ? 'border-[#E5A93B]/75'
                    : 'border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div className="relative aspect-[16/10] bg-black overflow-hidden">
                  <video
                    src={take.videoUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectTake(take)}
                    className="absolute inset-0 flex items-center justify-center group cursor-pointer"
                    aria-label={`Load Take ${takes.length - idx} in monitor`}
                  >
                    <span className="w-11 h-11 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-[#F4F3F0] group-hover:bg-[#E5A93B] group-hover:text-[#09090B] group-hover:border-[#E5A93B] transition-colors">
                      <Play className="w-4 h-4 ml-0.5" />
                    </span>
                  </button>
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums text-[#F4F3F0]">
                    <span>Take {String(takes.length - idx).padStart(2, '0')}</span>
                    <span>
                      {take.aspectRatio} · {take.duration} · {take.resolution}
                    </span>
                  </div>
                </div>

                <div className="flex-1 p-5 flex flex-col space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="text-[#E5A93B] font-medium">{kindLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {take.shotIds.length > 0
                        ? `Shots ${take.shotIds.join(', ')}`
                        : 'Text Prompt'}
                    </span>
                  </div>

                  <p className="text-xs text-[#D4D4D8] line-clamp-3 leading-relaxed">
                    {take.prompt}
                  </p>

                  <div className="mt-auto pt-4 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTake(take)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isActive ? 'In Monitor' : 'Load'}
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => onQuickExtend(take)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Extend
                      </button>
                    </div>

                    <a
                      href={take.videoUrl}
                      download={`jawa-bobber-take-${takes.length - idx}.mp4`}
                      aria-label={`Download Take ${takes.length - idx} MP4`}
                      className="p-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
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
