export type GenerationMode = 'storyboard' | 'keyframe' | 'single' | 'text';

export type AspectRatio = '9:16' | '16:9';

export type VideoResolution = '720p' | '1080p' | '4k';

export type VideoDuration = '5s' | '8s' | '10s' | '15s';

export type GimbalPreset = 'push' | 'pull' | 'pan' | 'tilt';

export interface StoryboardShot {
  id: string;
  index: number;
  title: string;
  caption: string;
  cameraMove: string;
  lensNote: string;
  imageUrl: string;
  gimbalClass: GimbalPreset;
  suggestedPrompt: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  addition: string;
}

export interface GeneratedTake {
  id: string;
  interactionId: string;
  parentInteractionId?: string;
  kind: 'generated' | 'extended' | 'edited';
  videoUrl: string;
  mimeType: string;
  prompt: string;
  mode: GenerationMode;
  aspectRatio: AspectRatio;
  duration: string;
  resolution: string;
  shotIds: string[];
  createdAt: string;
}

export interface ApiErrorDetail {
  message: string;
  code?: string;
  hint?: string;
}
