import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const VIDEO_MODEL = 'gemini-omni-1.2-flash';
const REQUEST_TIMEOUT_MS = 300_000;
const MAX_CACHED_VIDEOS = 12;

const VALID_SHOT_IDS = new Set([
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
]);
const VALID_ASPECT_RATIOS = new Set(['9:16', '16:9']);
const VALID_RESOLUTIONS = new Set(['360p', '720p', '1080p', '4k']);
const VALID_DURATIONS = new Set([
  '3s',
  '4s',
  '5s',
  '6s',
  '7s',
  '8s',
  '9s',
  '10s',
  '11s',
  '12s',
  '13s',
  '14s',
  '15s',
]);
const VALID_MODES = new Set(['storyboard', 'keyframe', 'single', 'text']);

interface CachedVideo {
  buffer: Buffer;
  mimeType: string;
  createdAt: number;
}

const videoCache = new Map<string, CachedVideo>();

function cacheVideo(buffer: Buffer, mimeType: string): string {
  const id = crypto.randomUUID();
  if (videoCache.size >= MAX_CACHED_VIDEOS) {
    const oldestKey = videoCache.keys().next().value;
    if (oldestKey) {
      videoCache.delete(oldestKey);
    }
  }
  videoCache.set(id, { buffer, mimeType, createdAt: Date.now() });
  return id;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server.'
    ) as Error & { status?: number; code?: string };
    err.status = 500;
    err.code = 'API_KEY_MISSING';
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

async function loadShotImagePart(shotId: string): Promise<{
  type: 'image';
  mime_type: string;
  data: string;
}> {
  if (!VALID_SHOT_IDS.has(shotId)) {
    throw new Error(`Invalid shot reference: ${shotId}`);
  }
  const filePath = path.join(
    __dirname,
    'public',
    'assets',
    'shots',
    `shot-${shotId}.jpg`
  );
  const bytes = await fs.readFile(filePath);
  return {
    type: 'image',
    mime_type: 'image/jpeg',
    data: bytes.toString('base64'),
  };
}

interface VideoOutputPart {
  data?: string;
  uri?: string;
  mime_type?: string;
}

interface InteractionLike {
  id?: string;
  output_video?: VideoOutputPart | null;
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      data?: string;
      uri?: string;
      mime_type?: string;
    }>;
  }>;
}

async function extractVideoBuffer(
  interaction: InteractionLike
): Promise<{ buffer: Buffer; mimeType: string }> {
  let videoPart: VideoOutputPart | null | undefined = interaction.output_video;

  if (!videoPart && Array.isArray(interaction.steps)) {
    for (let i = interaction.steps.length - 1; i >= 0; i -= 1) {
      const step = interaction.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const found = step.content.find((c) => c.type === 'video');
        if (found) {
          videoPart = found;
          break;
        }
      }
    }
  }

  if (!videoPart) {
    throw new Error(
      'The model completed without returning a video output payload.'
    );
  }

  const mimeType = videoPart.mime_type || 'video/mp4';

  if (videoPart.data) {
    return {
      buffer: Buffer.from(videoPart.data, 'base64'),
      mimeType,
    };
  }

  if (videoPart.uri) {
    const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const res = await fetch(videoPart.uri, {
      headers: apiKey ? { 'x-goog-api-key': apiKey } : undefined,
    });
    if (!res.ok) {
      throw new Error(
        `Failed to fetch generated video asset (HTTP ${res.status}).`
      );
    }
    const arrayBuffer = await res.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: res.headers.get('content-type') || mimeType,
    };
  }

  throw new Error('Generated video part did not include data or a media URI.');
}

function formatGeminiError(err: unknown): {
  status: number;
  message: string;
  code: string;
  hint?: string;
} {
  const raw = err as {
    status?: number;
    statusCode?: number;
    code?: string;
    message?: string;
    error?: { code?: number; status?: string; message?: string };
  };

  const message =
    raw?.error?.message ||
    raw?.message ||
    'Video generation failed unexpectedly.';
  const status =
    Number(raw?.status || raw?.statusCode || raw?.error?.code) || 500;
  const upperMsg = message.toUpperCase();
  const statusText = String(raw?.error?.status || raw?.code || '').toUpperCase();

  if (
    status === 429 ||
    statusText.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('QUOTA')
  ) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message,
      hint: 'gemini-omni-1.2-flash requires a billing-enabled API key with video quota. Open AI Studio Settings > Secrets to select a paid Gemini API key, then retry.',
    };
  }

  if (
    status === 403 ||
    statusText.includes('PERMISSION_DENIED') ||
    upperMsg.includes('PERMISSION_DENIED') ||
    upperMsg.includes('API_KEY_INVALID') ||
    statusText === 'API_KEY_MISSING'
  ) {
    return {
      status: status === 500 ? 403 : status,
      code: 'PERMISSION_DENIED',
      message,
      hint: 'Verify that a valid, billing-enabled GEMINI_API_KEY is configured in AI Studio Settings > Secrets.',
    };
  }

  if (status === 404 || upperMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message,
      hint: 'Ensure your API key has access to the gemini-omni-1.2-flash Interactions API model.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: statusText || 'GENERATION_ERROR',
    message,
  };
}

function sanitizeShotIds(raw: unknown, maxCount: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const id = String(item);
    if (VALID_SHOT_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= maxCount) break;
    }
  }
  return out;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: VIDEO_MODEL,
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/videos/generate', async (req, res) => {
    try {
      const {
        prompt,
        mode = 'storyboard',
        shotIds = [],
        aspectRatio = '9:16',
        duration = '10s',
        resolution = '1080p',
      } = req.body ?? {};

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';
      if (!cleanPrompt || cleanPrompt.length > 2500) {
        res.status(400).json({
          error: 'Please provide a scene prompt between 1 and 2,500 characters.',
          code: 'INVALID_PROMPT',
        });
        return;
      }

      if (!VALID_MODES.has(mode)) {
        res.status(400).json({
          error: 'Invalid generation mode.',
          code: 'INVALID_MODE',
        });
        return;
      }

      if (!VALID_ASPECT_RATIOS.has(aspectRatio)) {
        res.status(400).json({
          error: 'Aspect ratio must be 9:16 or 16:9.',
          code: 'INVALID_ASPECT_RATIO',
        });
        return;
      }

      if (!VALID_RESOLUTIONS.has(resolution)) {
        res.status(400).json({
          error: 'Resolution must be 360p, 720p, 1080p, or 4k.',
          code: 'INVALID_RESOLUTION',
        });
        return;
      }

      const cleanDuration = VALID_DURATIONS.has(duration) ? duration : '10s';
      const maxShots =
        mode === 'text' ? 0 : mode === 'single' ? 1 : mode === 'keyframe' ? 2 : 6;
      const selectedShots = sanitizeShotIds(shotIds, maxShots);

      if (mode === 'keyframe' && selectedShots.length < 2) {
        res.status(400).json({
          error: 'Keyframe interpolation requires both a start shot and an end shot.',
          code: 'KEYFRAME_REQUIRES_TWO_SHOTS',
        });
        return;
      }

      if (mode === 'single' && selectedShots.length < 1) {
        res.status(400).json({
          error: 'Select a storyboard shot to animate in Single Shot mode.',
          code: 'SINGLE_REQUIRES_SHOT',
        });
        return;
      }

      // 2-frame keyframe interpolation supports durations up to 10s
      const effectiveDuration =
        mode === 'keyframe' && Number.parseInt(cleanDuration, 10) > 10
          ? '10s'
          : cleanDuration;

      const ai = getGeminiClient();

      let input: unknown;
      if (selectedShots.length === 0) {
        input = cleanPrompt;
      } else {
        const imageParts = await Promise.all(
          selectedShots.map((id) => loadShotImagePart(id))
        );

        let continuityDirective = cleanPrompt;
        if (mode === 'keyframe') {
          continuityDirective = `Use the first reference image as the opening keyframe and transition smoothly with stabilized gimbal camera motion into the second reference image as the closing keyframe, maintaining exact motorcycle design continuity throughout. ${cleanPrompt}`;
        } else if (mode === 'storyboard' && selectedShots.length > 1) {
          continuityDirective = `Use these ${selectedShots.length} reference frames as visual continuity references for the exact same matte black Jawa bobber motorcycle, blending seamlessly across these angles with smooth gimbal camera movement. ${cleanPrompt}`;
        }

        input = [
          ...imageParts,
          {
            type: 'text',
            text: continuityDirective,
          },
        ];
      }

      const interaction = (await ai.interactions.create(
        {
          model: VIDEO_MODEL,
          input: input as never,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration: effectiveDuration,
            resolution,
          } as never,
        },
        { timeout: REQUEST_TIMEOUT_MS }
      )) as unknown as InteractionLike;

      const { buffer, mimeType } = await extractVideoBuffer(interaction);
      const videoId = cacheVideo(buffer, mimeType);

      res.json({
        id: videoId,
        interactionId: interaction.id || videoId,
        kind: 'generated',
        videoUrl: `/api/videos/media/${videoId}`,
        mimeType,
        prompt: cleanPrompt,
        mode,
        aspectRatio,
        duration: effectiveDuration,
        resolution,
        shotIds: selectedShots,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({
        error: formatted.message,
        code: formatted.code,
        hint: formatted.hint,
      });
    }
  });

  app.post('/api/videos/extend', async (req, res) => {
    try {
      const {
        previousInteractionId,
        prompt,
        duration = '5s',
        shotIds = [],
        aspectRatio = '9:16',
        resolution = '1080p',
      } = req.body ?? {};

      if (
        typeof previousInteractionId !== 'string' ||
        !previousInteractionId.trim()
      ) {
        res.status(400).json({
          error: 'A valid previous interaction ID is required to extend a clip.',
          code: 'MISSING_INTERACTION_ID',
        });
        return;
      }

      const cleanPrompt =
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : 'Continue the scene smoothly with steady gimbal motion along the winding mountain road at golden hour, maintaining the exact matte black Jawa bobber design.';

      const parsedSeconds = Number.parseInt(String(duration), 10);
      const safeDuration =
        Number.isFinite(parsedSeconds) && parsedSeconds >= 3 && parsedSeconds <= 10
          ? `${parsedSeconds}s`
          : '5s';

      const selectedShots = sanitizeShotIds(shotIds, 6);
      const ai = getGeminiClient();

      let input: unknown = cleanPrompt;
      if (selectedShots.length > 0) {
        const imageParts = await Promise.all(
          selectedShots.map((id) => loadShotImagePart(id))
        );
        input = [
          ...imageParts,
          {
            type: 'text',
            text: `Extend this video seamlessly while keeping the exact matte black Jawa bobber from the reference image(s): ${cleanPrompt}`,
          },
        ];
      }

      const interaction = (await ai.interactions.create(
        {
          model: VIDEO_MODEL,
          previous_interaction_id: previousInteractionId.trim(),
          input: input as never,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            duration: safeDuration,
          } as never,
        },
        { timeout: REQUEST_TIMEOUT_MS }
      )) as unknown as InteractionLike;

      const { buffer, mimeType } = await extractVideoBuffer(interaction);
      const videoId = cacheVideo(buffer, mimeType);

      res.json({
        id: videoId,
        interactionId: interaction.id || videoId,
        parentInteractionId: previousInteractionId.trim(),
        kind: 'extended',
        videoUrl: `/api/videos/media/${videoId}`,
        mimeType,
        prompt: cleanPrompt,
        mode: 'storyboard',
        aspectRatio: VALID_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '9:16',
        duration: safeDuration,
        resolution: VALID_RESOLUTIONS.has(resolution) ? resolution : '1080p',
        shotIds: selectedShots,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({
        error: formatted.message,
        code: formatted.code,
        hint: formatted.hint,
      });
    }
  });

  app.post('/api/videos/edit', async (req, res) => {
    try {
      const {
        previousInteractionId,
        prompt,
        shotIds = [],
        aspectRatio = '9:16',
        duration = '10s',
        resolution = '1080p',
      } = req.body ?? {};

      if (
        typeof previousInteractionId !== 'string' ||
        !previousInteractionId.trim()
      ) {
        res.status(400).json({
          error: 'A valid previous interaction ID is required to edit a clip.',
          code: 'MISSING_INTERACTION_ID',
        });
        return;
      }

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim() : '';
      if (!cleanPrompt || cleanPrompt.length > 2000) {
        res.status(400).json({
          error: 'Provide an editing instruction between 1 and 2,000 characters.',
          code: 'INVALID_PROMPT',
        });
        return;
      }

      const selectedShots = sanitizeShotIds(shotIds, 6);
      const ai = getGeminiClient();

      let input: unknown = cleanPrompt;
      if (selectedShots.length > 0) {
        const imageParts = await Promise.all(
          selectedShots.map((id) => loadShotImagePart(id))
        );
        input = [
          ...imageParts,
          {
            type: 'text',
            text: cleanPrompt,
          },
        ];
      }

      const interaction = (await ai.interactions.create(
        {
          model: VIDEO_MODEL,
          previous_interaction_id: previousInteractionId.trim(),
          input: input as never,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
          } as never,
        },
        { timeout: REQUEST_TIMEOUT_MS }
      )) as unknown as InteractionLike;

      const { buffer, mimeType } = await extractVideoBuffer(interaction);
      const videoId = cacheVideo(buffer, mimeType);

      res.json({
        id: videoId,
        interactionId: interaction.id || videoId,
        parentInteractionId: previousInteractionId.trim(),
        kind: 'edited',
        videoUrl: `/api/videos/media/${videoId}`,
        mimeType,
        prompt: cleanPrompt,
        mode: 'storyboard',
        aspectRatio: VALID_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '9:16',
        duration: VALID_DURATIONS.has(duration) ? duration : '10s',
        resolution: VALID_RESOLUTIONS.has(resolution) ? resolution : '1080p',
        shotIds: selectedShots,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({
        error: formatted.message,
        code: formatted.code,
        hint: formatted.hint,
      });
    }
  });

  app.get('/api/videos/media/:id', (req, res) => {
    const entry = videoCache.get(req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Video clip not found or expired.' });
      return;
    }

    const total = entry.buffer.length;
    const range = req.headers.range;

    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (match) {
        const start = match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match[2] ? Number.parseInt(match[2], 10) : total - 1;
        if (start >= total || end >= total || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        const chunk = entry.buffer.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', chunk.length);
        res.end(chunk);
        return;
      }
    }

    res.setHeader('Content-Length', total);
    res.end(entry.buffer);
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bobber Cinema server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
