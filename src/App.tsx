import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Film, RotateCcw } from 'lucide-react';
import { CinemaMonitor } from './components/CinemaMonitor';
import { LightboxModal } from './components/LightboxModal';
import { ReelCutLibrary } from './components/ReelCutLibrary';
import { StoryboardGrid } from './components/StoryboardGrid';
import {
  CAMERA_PRESETS,
  CINEMATOGRAPHY_SPECS,
  CONTINUITY_SPECS,
  MASTER_PROMPT,
  STORYBOARD_SHOTS,
} from './data/storyboard';
import type {
  ApiErrorDetail,
  AspectRatio,
  GeneratedTake,
  GenerationMode,
  StoryboardShot,
  VideoDuration,
  VideoResolution,
} from './types/studio';

const MODE_OPTIONS: Array<{ id: GenerationMode; label: string }> = [
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'keyframe', label: 'Keyframe' },
  { id: 'single', label: 'Single Shot' },
  { id: 'text', label: 'Text Only' },
];

const DURATION_OPTIONS: VideoDuration[] = ['5s', '8s', '10s', '15s'];
const RESOLUTION_OPTIONS: VideoResolution[] = ['720p', '1080p', '4k'];

export default function App() {
  const [mode, setMode] = useState<GenerationMode>('storyboard');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [duration, setDuration] = useState<VideoDuration>('10s');
  const [resolution, setResolution] = useState<VideoResolution>('1080p');
  const [prompt, setPrompt] = useState<string>(MASTER_PROMPT);
  const [selectedShotIds, setSelectedShotIds] = useState<string[]>([
    '01',
    '02',
    '04',
    '09',
    '08',
    '10',
  ]);

  const [activeShotIndex, setActiveShotIndex] = useState<number>(0);
  const [monitorViewMode, setMonitorViewMode] = useState<'animatic' | 'video'>(
    'animatic'
  );
  const [takes, setTakes] = useState<GeneratedTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationActionLabel, setGenerationActionLabel] = useState<string>(
    'Rendering 9:16 Reel'
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [apiError, setApiError] = useState<ApiErrorDetail | null>(null);

  const [lightboxShot, setLightboxShot] = useState<StoryboardShot | null>(null);
  const [lightboxFullSheet, setLightboxFullSheet] = useState<boolean>(false);
  const [copiedBiblePrompt, setCopiedBiblePrompt] = useState<boolean>(false);

  const directorRef = useRef<HTMLElement | null>(null);

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) ?? takes[0] ?? null,
    [takes, activeTakeId]
  );

  // Shots shown in the animatic monitor (follows selected shots, or full 10-shot sequence in text mode)
  const animaticShots = useMemo(() => {
    if (mode === 'text' || selectedShotIds.length === 0) {
      return STORYBOARD_SHOTS;
    }
    const mapped = selectedShotIds
      .map((id) => STORYBOARD_SHOTS.find((s) => s.id === id))
      .filter((s): s is StoryboardShot => Boolean(s));
    return mapped.length > 0 ? mapped : STORYBOARD_SHOTS;
  }, [mode, selectedShotIds]);

  useEffect(() => {
    if (activeShotIndex >= animaticShots.length) {
      setActiveShotIndex(0);
    }
  }, [animaticShots.length, activeShotIndex]);

  // Live elapsed timer during server video generation
  useEffect(() => {
    if (!isGenerating) {
      setElapsedSeconds(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const handleModeChange = (nextMode: GenerationMode) => {
    setMode(nextMode);
    setApiError(null);
    if (nextMode === 'single') {
      setSelectedShotIds((prev) => [prev[0] ?? '01']);
    } else if (nextMode === 'keyframe') {
      setSelectedShotIds((prev) => {
        if (prev.length >= 2) return [prev[0], prev[1]];
        if (prev.length === 1) return [prev[0], prev[0] === '10' ? '01' : '10'];
        return ['01', '10'];
      });
      if (duration === '15s') {
        setDuration('10s');
      }
    } else if (nextMode === 'storyboard') {
      setSelectedShotIds((prev) =>
        prev.length > 0 ? prev.slice(0, 6) : ['01', '02', '04', '09', '08', '10']
      );
    }
  };

  const handleToggleShot = (shotId: string) => {
    if (mode === 'text') return;

    if (mode === 'single') {
      setSelectedShotIds([shotId]);
      setActiveShotIndex(0);
      setMonitorViewMode('animatic');
      return;
    }

    if (mode === 'keyframe') {
      setSelectedShotIds((prev) => {
        if (prev.includes(shotId)) {
          return prev.filter((id) => id !== shotId);
        }
        if (prev.length >= 2) {
          return [prev[1], shotId];
        }
        return [...prev, shotId];
      });
      return;
    }

    // Storyboard multi-reference mode (up to 6 reference shots)
    setSelectedShotIds((prev) => {
      if (prev.includes(shotId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== shotId);
      }
      if (prev.length >= 6) {
        return [...prev.slice(1), shotId];
      }
      return [...prev, shotId];
    });
  };

  const handleFocusShotPrompt = (shot: StoryboardShot) => {
    setMode('single');
    setSelectedShotIds([shot.id]);
    setActiveShotIndex(0);
    setMonitorViewMode('animatic');
    setPrompt(
      `${shot.suggestedPrompt} Matte black Jawa bobber motorcycle with tan leather solo seat, gold pinstripe tank badge, spoked wheels, round LED headlamp, and raw air-cooled engine. Golden-hour lighting, warm orange and teal color grade, shallow depth of field, rich film grain, ultra-realistic 4K. No people, no text overlays, no watermarks.`
    );
    directorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectPresetSequence = (shotIds: string[]) => {
    if (shotIds.length === 2) {
      setMode('keyframe');
      if (duration === '15s') setDuration('10s');
    } else {
      setMode('storyboard');
    }
    setSelectedShotIds(shotIds);
    setActiveShotIndex(0);
    setMonitorViewMode('animatic');
  };

  const handleAppendCameraPreset = (addition: string) => {
    setPrompt((prev) => {
      const trimmed = prev.trim();
      if (trimmed.includes(addition)) return trimmed;
      return `${trimmed} ${addition}`;
    });
  };

  const handleGenerateVideo = async () => {
    if (isGenerating) return;

    if (mode === 'keyframe' && selectedShotIds.length < 2) {
      setApiError({
        message: 'Select both a start frame and an end frame in the storyboard below for Keyframe mode.',
        code: 'KEYFRAME_SELECTION',
      });
      return;
    }

    setApiError(null);
    setIsGenerating(true);
    setGenerationActionLabel(
      `Rendering ${aspectRatio} ${resolution.toUpperCase()} Reel`
    );

    try {
      const response = await fetch('/api/videos/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          mode,
          shotIds: mode === 'text' ? [] : selectedShotIds,
          aspectRatio,
          duration,
          resolution,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setApiError({
          message: payload.error || 'Video generation failed.',
          code: payload.code,
          hint: payload.hint,
        });
        return;
      }

      const newTake: GeneratedTake = payload;
      setTakes((prev) => [newTake, ...prev]);
      setActiveTakeId(newTake.id);
      setMonitorViewMode('video');
    } catch (err) {
      setApiError({
        message:
          err instanceof Error
            ? err.message
            : 'Network error while communicating with the video rendering server.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExtendTake = async (
    take: GeneratedTake,
    instruction: string,
    extDuration: string
  ) => {
    if (isGenerating) return;
    setApiError(null);
    setIsGenerating(true);
    setGenerationActionLabel(`Extending Clip (+${extDuration})`);

    try {
      const response = await fetch('/api/videos/extend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousInteractionId: take.interactionId,
          prompt: instruction,
          duration: extDuration,
          shotIds: take.shotIds,
          aspectRatio: take.aspectRatio,
          resolution: take.resolution,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setApiError({
          message: payload.error || 'Video extension failed.',
          code: payload.code,
          hint: payload.hint,
        });
        return;
      }

      const extendedTake: GeneratedTake = payload;
      setTakes((prev) => [extendedTake, ...prev]);
      setActiveTakeId(extendedTake.id);
      setMonitorViewMode('video');
      directorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setApiError({
        message:
          err instanceof Error
            ? err.message
            : 'Network error while extending clip.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEditTake = async (take: GeneratedTake, instruction: string) => {
    if (isGenerating) return;
    setApiError(null);
    setIsGenerating(true);
    setGenerationActionLabel('Rendering Multi-Turn Revision');

    try {
      const response = await fetch('/api/videos/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousInteractionId: take.interactionId,
          prompt: instruction,
          shotIds: take.shotIds,
          aspectRatio: take.aspectRatio,
          duration: take.duration,
          resolution: take.resolution,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setApiError({
          message: payload.error || 'Video revision failed.',
          code: payload.code,
          hint: payload.hint,
        });
        return;
      }

      const editedTake: GeneratedTake = payload;
      setTakes((prev) => [editedTake, ...prev]);
      setActiveTakeId(editedTake.id);
      setMonitorViewMode('video');
    } catch (err) {
      setApiError({
        message:
          err instanceof Error
            ? err.message
            : 'Network error while editing clip.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyMasterPrompt = async () => {
    try {
      await navigator.clipboard.writeText(MASTER_PROMPT);
      setCopiedBiblePrompt(true);
      window.setTimeout(() => setCopiedBiblePrompt(false), 2000);
    } catch {
      setCopiedBiblePrompt(false);
    }
  };

  const handlePrevLightboxShot = () => {
    if (!lightboxShot) return;
    const idx = STORYBOARD_SHOTS.findIndex((s) => s.id === lightboxShot.id);
    const prev =
      STORYBOARD_SHOTS[
        (idx - 1 + STORYBOARD_SHOTS.length) % STORYBOARD_SHOTS.length
      ];
    setLightboxShot(prev);
  };

  const handleNextLightboxShot = () => {
    if (!lightboxShot) return;
    const idx = STORYBOARD_SHOTS.findIndex((s) => s.id === lightboxShot.id);
    const next = STORYBOARD_SHOTS[(idx + 1) % STORYBOARD_SHOTS.length];
    setLightboxShot(next);
  };

  return (
    <div id="top" className="min-h-screen bg-[#070708] text-[#F4F3F0]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#070708]/92 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-semibold tracking-tight text-[#F4F3F0] whitespace-nowrap shrink-0"
          >
            Bobber Cinema
          </a>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Primary studio sections"
            className="hidden md:flex items-center gap-7 text-sm text-[#A1A1AA]"
          >
            <a
              href="#director"
              className="hover:text-[#F4F3F0] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Director
            </a>
            <a
              href="#storyboard"
              className="hover:text-[#F4F3F0] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Storyboard
            </a>
            <a
              href="#reel-cut"
              className="hover:text-[#F4F3F0] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Reel Cuts
            </a>
            <a
              href="#specs"
              className="hover:text-[#F4F3F0] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Specs
            </a>
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                directorRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
                void handleGenerateVideo();
              }}
              disabled={isGenerating}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#E5A93B] hover:bg-[#EEB852] text-[#09090B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? 'Rendering...' : 'Generate Reel'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1360px] mx-auto px-5 sm:px-8">
        {/* Split-Screen Hero & Director Console */}
        <section
          id="director"
          ref={directorRef}
          className="pt-10 pb-14 lg:pt-14 lg:pb-16 scroll-mt-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Column: Editorial Headline + Video Generation Console */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#E5A93B] tracking-wide">
                  Golden Hour Motorcycle Reel · Matte Black Jawa Bobber
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F4F3F0] leading-[1.08] [text-wrap:balance]">
                  Direct the 9:16 Jawa Bobber Reel
                </h1>
                <p className="text-[15px] text-[#A1A1AA] leading-relaxed max-w-[58ch]">
                  Transform your 10-frame storyboard into an ultra-realistic golden-hour film cut. Lock matte black chassis continuity, tan leather solo seat, gold pinstripe tank badge, and raw air-cooled engine across every gimbal movement.
                </p>
              </div>

              {/* Video Generation Studio Controls */}
              <div className="bg-[#111113] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-6">
                {/* Mode selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#D4D4D8]">
                      Reference Mode
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#A1A1AA]">
                      {mode === 'text'
                        ? 'Prompt Only'
                        : `${selectedShotIds.length} ${selectedShotIds.length === 1 ? 'Frame' : 'Frames'} Linked`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#18181B] rounded-xl border border-white/[0.06]">
                    {MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleModeChange(opt.id)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          mode === opt.id
                            ? 'bg-[#27272A] text-[#F4F3F0]'
                            : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Format Row: Aspect Ratio, Duration, Resolution */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Aspect Ratio */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-[#D4D4D8]">
                      Aspect Ratio
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#18181B] rounded-lg border border-white/[0.06]">
                      {(['9:16', '16:9'] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setAspectRatio(ratio)}
                          className={`py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            aspectRatio === ratio
                              ? 'bg-[#27272A] text-[#F4F3F0] font-medium'
                              : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
                          }`}
                        >
                          {ratio}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Duration */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-[#D4D4D8]">
                      Duration
                    </span>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-[#18181B] rounded-lg border border-white/[0.06]">
                      {DURATION_OPTIONS.map((dur) => {
                        const disabled = mode === 'keyframe' && dur === '15s';
                        return (
                          <button
                            key={dur}
                            type="button"
                            disabled={disabled}
                            onClick={() => setDuration(dur)}
                            className={`py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 ${
                              disabled
                                ? 'text-[#52525B] cursor-not-allowed'
                                : duration === dur
                                  ? 'bg-[#27272A] text-[#F4F3F0] font-medium cursor-pointer'
                                  : 'text-[#A1A1AA] hover:text-[#F4F3F0] cursor-pointer'
                            }`}
                          >
                            {dur}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resolution */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-[#D4D4D8]">
                      Resolution
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#18181B] rounded-lg border border-white/[0.06]">
                      {RESOLUTION_OPTIONS.map((resOpt) => (
                        <button
                          key={resOpt}
                          type="button"
                          onClick={() => setResolution(resOpt)}
                          className={`py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            resolution === resOpt
                              ? 'bg-[#27272A] text-[#F4F3F0] font-medium'
                              : 'text-[#A1A1AA] hover:text-[#F4F3F0]'
                          }`}
                        >
                          {resOpt.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Linked reference thumbnails strip */}
                {mode !== 'text' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#D4D4D8] font-medium">
                        {mode === 'keyframe'
                          ? 'Keyframe Pair (Start → End)'
                          : mode === 'single'
                            ? 'Starting Frame'
                            : 'Active Reference Frames'}
                      </span>
                      <a
                        href="#storyboard"
                        className="text-[#E5A93B] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                      >
                        Change Shots
                      </a>
                    </div>
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {animaticShots.map((shot, idx) => (
                        <button
                          key={shot.id}
                          type="button"
                          onClick={() => {
                            setActiveShotIndex(idx);
                            setMonitorViewMode('animatic');
                          }}
                          className={`relative w-12 h-16 rounded-lg overflow-hidden border shrink-0 transition-colors cursor-pointer ${
                            activeShotIndex === idx &&
                            monitorViewMode === 'animatic'
                              ? 'border-[#E5A93B]'
                              : 'border-white/15 hover:border-white/35'
                          }`}
                          title={`Shot ${shot.id}: ${shot.title}`}
                        >
                          <img
                            src={shot.imageUrl}
                            alt={`Shot ${shot.id}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-0.5 right-1 text-[10px] font-mono tabular-nums text-white drop-shadow">
                            {shot.id}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Director Prompt Editor */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="director-prompt"
                      className="text-xs font-medium text-[#D4D4D8]"
                    >
                      Scene & Camera Direction
                    </label>
                    <button
                      type="button"
                      onClick={() => setPrompt(MASTER_PROMPT)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Master Brief
                    </button>
                  </div>
                  <textarea
                    id="director-prompt"
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full rounded-xl bg-[#09090B] border border-white/[0.1] px-4 py-3 text-sm text-[#F4F3F0] placeholder:text-[#71717A] leading-relaxed focus:outline-none focus:border-[#E5A93B] resize-y"
                  />

                  {/* Camera movement preset buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {CAMERA_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleAppendCameraPreset(preset.addition)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#18181B] hover:bg-[#27272A] text-[#D4D4D8] border border-white/[0.07] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary Render Action */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={isGenerating || !prompt.trim()}
                    onClick={handleGenerateVideo}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E5A93B] hover:bg-[#EEB852] text-sm font-semibold text-[#09090B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    {isGenerating
                      ? 'Rendering Video...'
                      : `Generate ${aspectRatio} Video`}
                  </button>

                  <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                    {aspectRatio} · {duration} · {resolution.toUpperCase()} · MP4
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Dominant 9:16 / 16:9 Cinema Monitor */}
            <div className="lg:col-span-6">
              <CinemaMonitor
                shots={animaticShots}
                activeShotIndex={activeShotIndex}
                onSelectShotIndex={setActiveShotIndex}
                aspectRatio={aspectRatio}
                activeTake={activeTake}
                viewMode={monitorViewMode}
                onViewModeChange={setMonitorViewMode}
                isGenerating={isGenerating}
                generationActionLabel={generationActionLabel}
                elapsedSeconds={elapsedSeconds}
                error={apiError}
                onDismissError={() => setApiError(null)}
                onInspectShot={(shot) => {
                  setLightboxFullSheet(false);
                  setLightboxShot(shot);
                }}
                onExtendTake={handleExtendTake}
                onEditTake={handleEditTake}
              />
            </div>
          </div>

          {/* Full-Width 4-Column Production Spec Strip directly beneath Hero Split */}
          <div className="mt-12 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F3F0]">
                10 Frames
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Cleanly isolated storyboard shots without captions
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F3F0]">
                9:16 & 16:9
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Vertical social reels and widescreen master cuts
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F3F0]">
                Up to 30s
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">
                15s native renders plus seamless tail extensions
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F3F0]">
                4K Golden Hour
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Warm orange and teal grade with rich film grain
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive 10-Shot Storyboard Contact Sheet */}
        <StoryboardGrid
          shots={STORYBOARD_SHOTS}
          mode={mode}
          selectedShotIds={selectedShotIds}
          onToggleShot={handleToggleShot}
          onFocusShotPrompt={handleFocusShotPrompt}
          onInspectShot={(shot) => {
            setLightboxFullSheet(false);
            setLightboxShot(shot);
          }}
          onInspectFullSheet={() => {
            setLightboxShot(null);
            setLightboxFullSheet(true);
          }}
          onSelectPresetSequence={handleSelectPresetSequence}
        />

        {/* Section 3: Rendered Session Cuts */}
        <ReelCutLibrary
          takes={takes}
          activeTakeId={activeTake?.id ?? null}
          isGenerating={isGenerating}
          onSelectTake={(take) => {
            setActiveTakeId(take.id);
            setAspectRatio(take.aspectRatio);
            setMonitorViewMode('video');
            directorRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }}
          onQuickExtend={(take) =>
            void handleExtendTake(
              take,
              'Continue the smooth stabilized gimbal motion along the winding mountain pass at golden hour, keeping the matte black Jawa bobber design completely consistent.',
              '5s'
            )
          }
          onScrollToDirector={() =>
            directorRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }
        />

        {/* Section 4: Bike Continuity & Cinematography Bible */}
        <section
          id="specs"
          className="py-20 border-t border-white/[0.07] scroll-mt-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-[#E5A93B] tracking-wide">
                Visual Consistency Lock
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3F0] [text-wrap:balance]">
                Bike Continuity & Look Bible
              </h2>
            </div>

            <button
              type="button"
              onClick={handleCopyMasterPrompt}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#111113] hover:bg-[#1C1C20] text-[#F4F3F0] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              {copiedBiblePrompt ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#E5A93B]" />
                  Copied Master Prompt
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Master Prompt
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-5">
              <h3 className="font-display text-lg font-semibold text-[#F4F3F0]">
                01. Motorcycle Design Invariants
              </h3>
              <dl className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
                {CONTINUITY_SPECS.map((item) => (
                  <div
                    key={item.label}
                    className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2"
                  >
                    <dt className="text-xs font-medium text-[#A1A1AA]">
                      {item.label}
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#F4F3F0]">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-5">
              <h3 className="font-display text-lg font-semibold text-[#F4F3F0]">
                02. Cinematography & Color Direction
              </h3>
              <dl className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
                {CINEMATOGRAPHY_SPECS.map((item) => (
                  <div
                    key={item.label}
                    className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-2"
                  >
                    <dt className="text-xs font-medium text-[#A1A1AA]">
                      {item.label}
                    </dt>
                    <dd className="sm:col-span-2 text-sm text-[#F4F3F0]">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/[0.07] py-10 mt-8">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <p className="font-display text-sm text-[#A1A1AA]">Bobber Cinema</p>
          <p>
            Matte Black Jawa Bobber · 9:16 Golden-Hour Storyboard & Video Studio
          </p>
        </div>
      </footer>

      <LightboxModal
        shot={lightboxShot}
        showFullSheet={lightboxFullSheet}
        onClose={() => {
          setLightboxShot(null);
          setLightboxFullSheet(false);
        }}
        onPrevShot={handlePrevLightboxShot}
        onNextShot={handleNextLightboxShot}
      />
    </div>
  );
}
