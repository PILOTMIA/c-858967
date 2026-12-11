import heroAsset from "@/assets/landing/hero.mp4.asset.json";
import goldAsset from "@/assets/landing/gold.mp4.asset.json";
import ratesAsset from "@/assets/landing/rates-yields.mp4.asset.json";

export type LandingClipId = "hero" | "gold" | "rates-yields";
export type LandingClip = { url: string; bytes: number };

// Measured, compressed website assets; binaries stay outside the repository.
export const LANDING_CLIPS: Record<LandingClipId, LandingClip | null> = {
  hero: { url: heroAsset.url, bytes: heroAsset.size },
  gold: { url: goldAsset.url, bytes: goldAsset.size },
  "rates-yields": { url: ratesAsset.url, bytes: ratesAsset.size },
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

export function validLandingClip(clip: LandingClip | null, id: LandingClipId): clip is LandingClip {
  if (!clip || !Number.isFinite(clip.bytes) || clip.bytes <= 0 || clip.bytes > videoBudget(id)) return false;
  try {
    // Asset pointers use same-origin relative URLs, not guessed local binaries.
    return /^\/__l5e\/assets-v1\/[0-9a-f-]{36}\/[^/?#]+\.(mp4|webm)$/i.test(clip.url);
  } catch {
    return false;
  }
}

export function scrubTime(progress: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(progress)) return 0;
  return Math.max(0, Math.min(1, progress)) * Math.max(0, duration - 1 / 30);
}