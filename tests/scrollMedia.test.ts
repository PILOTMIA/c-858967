import { describe, expect, it } from "vitest";
import {
  HERO_VIDEO_BUDGET_BYTES, INITIAL_PAGE_BUDGET_BYTES, LANDING_CLIPS,
  scrubTime, shouldLoadScrollVideo, validStorageClip,
} from "../src/lib/landing/scrollMedia";

describe("scroll video safeguards", () => {
  it("keeps the initial video allowance below the user's 3 MB page ceiling", () => {
    expect(INITIAL_PAGE_BUDGET_BYTES).toBe(3_000_000);
    expect(HERO_VIDEO_BUDGET_BYTES).toBeLessThan(INITIAL_PAGE_BUDGET_BYTES);
    expect(validStorageClip({ url: "https://media.example/storage/v1/object/public/site-media/hero.mp4", bytes: 3_000_000 }, "hero")).toBe(false);
  });
  it("never downloads video with reduced motion", () => {
    expect(shouldLoadScrollVideo(true, true, { effectiveType: "4g" })).toBe(false);
  });
  it("never downloads video with mobile data saver", () => {
    expect(shouldLoadScrollVideo(true, false, { saveData: true })).toBe(false);
    expect(shouldLoadScrollVideo(false, false, { saveData: true })).toBe(false);
  });
  it("retains the canvas on slow connections and phones", () => {
    expect(shouldLoadScrollVideo(true, false, { effectiveType: "3g" })).toBe(false);
    expect(shouldLoadScrollVideo(true, false, { downlink: 0.8 })).toBe(false);
    expect(shouldLoadScrollVideo(false, false)).toBe(false);
    expect(shouldLoadScrollVideo(true, false, { effectiveType: "4g", downlink: 10 })).toBe(true);
  });
  it("accepts only measured public site-media clips, not repository files", () => {
    expect(validStorageClip({ url: "/videos/hero.mp4", bytes: 500_000 }, "hero")).toBe(false);
    expect(validStorageClip({ url: "https://media.example/storage/v1/object/public/private/hero.mp4", bytes: 500_000 }, "hero")).toBe(false);
    expect(validStorageClip({ url: "https://media.example/storage/v1/object/public/site-media/hero.mp4", bytes: 500_000 }, "hero")).toBe(true);
    for (const [id, clip] of Object.entries(LANDING_CLIPS)) {
      if (clip) expect(validStorageClip(clip, id as keyof typeof LANDING_CLIPS)).toBe(true);
    }
  });
  it("scrubs forwards and backwards without seeking beyond the last frame", () => {
    expect(scrubTime(0, 4)).toBe(0);
    expect(scrubTime(0.5, 4)).toBeCloseTo(1.983333);
    expect(scrubTime(1, 4)).toBeCloseTo(3.966667);
    expect(scrubTime(2, 4)).toBe(scrubTime(1, 4));
    expect(scrubTime(-1, 4)).toBe(0);
    expect(scrubTime(0.5, Infinity)).toBe(0);
  });
});