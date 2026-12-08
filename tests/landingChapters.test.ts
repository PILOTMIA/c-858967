import { describe, expect, it } from "vitest";
import {
  LANDING_CHAPTERS,
  LANDING_SAMPLE_METRICS,
  LANDING_SECTIONS,
  formatSampleMetric,
} from "../src/lib/landing/chapters";

describe("landing scroll narrative", () => {
  it("labels every sample figure so invented numbers never look real", () => {
    expect(LANDING_SAMPLE_METRICS.length).toBeGreaterThan(0);
    for (const metric of LANDING_SAMPLE_METRICS) {
      expect(metric.sampleLabel.trim()).not.toBe("");
      expect(metric.caption.trim()).not.toBe("");
      expect(metric.value).toBeGreaterThan(0);
    }
  });

  it("keeps section and chapter identifiers unique", () => {
    const sectionIds = LANDING_SECTIONS.map((section) => section.id);
    const chapterIds = LANDING_CHAPTERS.map((chapter) => chapter.id);

    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    expect(new Set(chapterIds).size).toBe(chapterIds.length);
    for (const chapterId of chapterIds) {
      expect(sectionIds).toContain(chapterId);
    }
  });

  it("formats a sample figure with its own precision", () => {
    const equity = LANDING_SAMPLE_METRICS.find((metric) => metric.id === "hero-equity");
    const leak = LANDING_SAMPLE_METRICS.find((metric) => metric.id === "edge-leak");

    expect(equity).toBeDefined();
    expect(leak).toBeDefined();
    if (!equity || !leak) throw new Error("Missing sample metric");
    expect(formatSampleMetric(equity, 12.345)).toBe("+12.3%");
    expect(formatSampleMetric(leak, 1240)).toBe("$1240");
  });
});
