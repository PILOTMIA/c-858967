import { describe, expect, test } from "bun:test";
import { journalProgress, tradeLearningXp, type ProgressTrade } from "../src/lib/journal/progress";

const realReview: ProgressTrade = { archived: false, isSample: false, notes: "", direction: "long", entry: null, stopLoss: null, takeProfit: null };

describe("journal learning progress", () => {
  test("a real saved review earns 100 XP and a prepared sample earns 25 XP", () => {
    expect(tradeLearningXp(realReview)).toBe(100);
    expect(tradeLearningXp({ ...realReview, isSample: true })).toBe(25);
  });
  test("a note earns 20 XP only when it contains at least 20 characters after trimming", () => {
    expect(tradeLearningXp({ ...realReview, notes: "Too short" })).toBe(100);
    expect(tradeLearningXp({ ...realReview, notes: "Waited for a confirmed close." })).toBe(120);
  });
  test("a complete real trade plan earns 20 XP; a sample does not receive the plan bonus", () => {
    const plan = { ...realReview, entry: 100, stopLoss: 95, takeProfit: 115 };
    expect(tradeLearningXp(plan)).toBe(120);
    expect(tradeLearningXp({ ...plan, direction: "unknown" })).toBe(100);
    expect(tradeLearningXp({ ...plan, isSample: true })).toBe(25);
  });
  test("archived reviews earn no XP and do not unlock achievements", () => {
    const progress = journalProgress([{ ...realReview, archived: true }]);
    expect(progress.xp).toBe(0);
    expect(progress.achievements.every(achievement => !achievement.unlocked)).toBe(true);
  });
  test("400 XP reaches Analyst and five real reviews unlock consistency", () => {
    const progress = journalProgress(Array.from({ length: 4 }, () => ({ ...realReview })));
    expect(progress.levelName).toBe("Analyst");
    expect(progress.achievements.find(achievement => achievement.id === "first")?.unlocked).toBe(true);
    const five = journalProgress(Array.from({ length: 5 }, () => ({ ...realReview })));
    expect(five.achievements.find(achievement => achievement.id === "consistency")?.unlocked).toBe(true);
  });
});
