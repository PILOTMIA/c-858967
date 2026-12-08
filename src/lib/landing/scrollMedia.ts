export type LandingClipId = "hero" | "gold" | "rates-yields";
export type LandingClip = { url: string; bytes: number };

// Populate only after the supplied footage is compressed, uploaded and measured.
// Null means keep the existing canvas; never request a guessed storage object.
export const LANDING_CLIPS: Record<LandingClipId, LandingClip | null> = {
  hero: null,
  gold: null,
  "rates-yields": null,
};

export const INITIAL_PAGE_BUDGET_BYTES = 3_000_000;
export const HERO_VIDEO_BUDGET_BYTES = 900_000;
export const SECTION_VIDEO_BUDGET_BYTES = 1_800_000;

export type MediaConnection = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (event: string, listener: () => void) => void;
  removeEventListener?: (event: string, listener: () => void) => void;
};

export function shouldLoadScrollVideo(desktop: boolean, reducedMotion: boolean, connection?: MediaConnection) {
  return desktop && !reducedMotion && !connection?.saveData &&
    !["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") &&
    !(typeof connection?.downlink === "number" && connection.downlink < 1.5);
}

export function videoBudget(id: LandingClipId) {
  return id === "hero" ? HERO_VIDEO_BUDGET_BYTES : SECTION_VIDEO_BUDGET_BYTES;
}

export function validStorageClip(clip: LandingClip | null, id: LandingClipId): clip is LandingClip {
  if (!clip || !Number.isFinite(clip.bytes) || clip.bytes <= 0 || clip.bytes > videoBudget(id)) return false;
  try {
    const url = new URL(clip.url);
    return url.protocol === "https:" &&
      url.pathname.startsWith("/storage/v1/object/public/site-media/") &&
      /\.(mp4|webm)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function scrubTime(progress: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(progress)) return 0;
  return Math.max(0, Math.min(1, progress)) * Math.max(0, duration - 1 / 30);
}