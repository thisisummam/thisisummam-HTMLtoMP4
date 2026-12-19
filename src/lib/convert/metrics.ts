import type { AspectId, Fps, ResolutionId } from "@/lib/convert/types";

export const MIN_DURATION = 1;
export const MAX_DURATION = 60;
export const DEFAULT_DURATION = 30;
export const DEFAULT_FPS: Fps = 60;

export function clampDuration(value: number): { value: number; clamped: boolean } {
  if (!Number.isFinite(value)) return { value: DEFAULT_DURATION, clamped: false };
  const rounded = Math.round(value);
  if (rounded > MAX_DURATION) return { value: MAX_DURATION, clamped: true };
  if (rounded < MIN_DURATION) return { value: MIN_DURATION, clamped: true };
  return { value: rounded, clamped: false };
}

export function frameCount(duration: number, fps: number): number {
  return Math.round(duration) * fps;
}

export function evenUp(value: number): number {
  const rounded = Math.max(2, Math.ceil(value));
  return rounded % 2 === 0 ? rounded : rounded + 1;
}

const NAMED_ASPECTS: Record<Exclude<AspectId, "original" | "custom">, [number, number]> = {
  "16:9": [16, 9],
  "9:16": [9, 16],
  "1:1": [1, 1],
  "4:5": [4, 5],
  "3:4": [3, 4],
  "4:3": [4, 3],
};

export function aspectLabel(width: number, height: number): string {
  if (width <= 0 || height <= 0) return "Unknown";
  const ratio = width / height;
  const presets: [string, number][] = [
    ["16:9", 16 / 9],
    ["9:16", 9 / 16],
    ["1:1", 1],
    ["4:5", 4 / 5],
    ["3:4", 3 / 4],
    ["4:3", 4 / 3],
    ["3:2", 3 / 2],
    ["2:3", 2 / 3],
    ["21:9", 21 / 9],
  ];
  for (const [label, value] of presets) {
    if (Math.abs(ratio - value) / value < 0.025) return label;
  }
  const g = gcd(width, height);
  return `${Math.round(width / g)}:${Math.round(height / g)}`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export type OutputGeometry = {
  width: number;
  height: number;
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  scaled: boolean;
  letterboxed: boolean;
  codecPadded: boolean;
};

export function computeOutputSize(opts: {
  srcWidth: number;
  srcHeight: number;
  resolution: ResolutionId;
  aspect: AspectId;
  customWidth: number;
  customHeight: number;
}): OutputGeometry {
  const srcW = Math.max(2, Math.round(opts.srcWidth));
  const srcH = Math.max(2, Math.round(opts.srcHeight));

  let boxW = srcW;
  let boxH = srcH;
  if (opts.resolution !== "original") {
    const target = opts.resolution === "720" ? 720 : 1080;
    const scale = target / Math.min(srcW, srcH);
    boxW = Math.max(2, Math.round(srcW * scale));
    boxH = Math.max(2, Math.round(srcH * scale));
  }

  let frameW = boxW;
  let frameH = boxH;
  if (opts.aspect === "custom") {
    frameW = Math.max(16, Math.round(opts.customWidth) || boxW);
    frameH = Math.max(16, Math.round(opts.customHeight) || boxH);
  } else if (opts.aspect !== "original") {
    const [aw, ah] = NAMED_ASPECTS[opts.aspect];
    const targetAspect = aw / ah;
    const boxAspect = boxW / boxH;
    if (boxAspect > targetAspect) {
      frameW = boxW;
      frameH = Math.max(2, Math.round(boxW / targetAspect));
    } else {
      frameH = boxH;
      frameW = Math.max(2, Math.round(boxH * targetAspect));
    }
  }

  const naturalW = frameW;
  const naturalH = frameH;
  const width = evenUp(frameW);
  const height = evenUp(frameH);
  const codecPadded = width !== naturalW || height !== naturalH;

  let drawW = boxW;
  let drawH = boxH;
  if (boxW > width || boxH > height) {
    const contain = Math.min(width / boxW, height / boxH);
    drawW = boxW * contain;
    drawH = boxH * contain;
  }
  const drawX = (width - drawW) / 2;
  const drawY = (height - drawH) / 2;
  const scaled = Math.abs(drawW - srcW) > 1.5 || Math.abs(drawH - srcH) > 1.5;
  const letterboxed =
    opts.aspect !== "original" &&
    (Math.abs(drawW - width) > 1.5 || Math.abs(drawH - height) > 1.5);

  return { width, height, drawX, drawY, drawW, drawH, scaled, letterboxed, codecPadded };
}

/** Quality-first H.264 bitrate. About 0.22 bits per pixel per frame, clamped. */
export function qualityBitrate(width: number, height: number, fps: number): number {
  const bits = width * height * fps * 0.22;
  return Math.round(Math.min(50_000_000, Math.max(6_000_000, bits)));
}

export function estimateBytes(bitrate: number, duration: number): number {
  return Math.round((bitrate / 8) * duration * 1.03);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, ms) / 1000;
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  if (minutes <= 0) return `${seconds.toFixed(1)}s`;
  return `${minutes}m ${seconds.toFixed(0).padStart(2, "0")}s`;
}

export function outputName(fileName: string): string {
  const base = fileName.replace(/\.(html?|HTML?)$/, "") || "vanta";
  return `${base}.mp4`;
}
