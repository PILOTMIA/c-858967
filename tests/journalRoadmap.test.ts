import { describe, expect, it } from "bun:test";
import { latestRoadmapSnapshot, newRoadmap, recordRoadmapSession, roadmapLotSize, roadmapRows, roadmapSchema } from "../src/lib/journal/compoundingRoadmap";

describe("workbook-derived 60-session roadmap", () => {
  it("matches BANKING SYSTEM A2/B16/C16 and the 60-session recurrence", () => {
    const rows = roadmapRows({ ...newRoadmap(), startingBalance: 50, growthPercent: 24 });
    expect(rows).toHaveLength(60);
    expect(rows[0]).toMatchObject({ openingBalance: 50, gain: 12, target: 62 });
    expect(rows[1].target).toBeCloseTo(76.88, 8);
    expect(rows[59].target).toBeCloseTo(50 * 1.24 ** 60, 4);
  });
  it("uses the consumer growth percentage independently of risk", () => {
    const plan = { ...newRoadmap(), startingBalance: 1000, growthPercent: 5 };
    expect(roadmapRows(plan)[0].target).toBe(1050);
    expect(roadmapRows({ ...plan, riskPercent: 8 })[0].target).toBe(1050);
  });
  it("matches the separate 36% growth and 10% profit-withdrawal formulas", () => {
    const rows = roadmapRows({ ...newRoadmap(), startingBalance: 99.64, growthPercent: 36, withdrawalPercent: 10 });
    expect(rows[0].gain).toBeCloseTo(35.8704, 8);
    expect(rows[0].withdrawal).toBeCloseTo(3.58704, 8);
    expect(rows[0].target).toBeCloseTo(131.92336, 8);
    expect(rows[1].openingBalance).toBeCloseTo(131.92336, 8);
  });
  it("never withdraws from a losing modeled session", () => {
    const row = roadmapRows({ ...newRoadmap(), startingBalance: 1000, growthPercent: -10, withdrawalPercent: 10 })[0];
    expect(row).toMatchObject({ gain: -100, withdrawal: 0, target: 900 });
  });
  it("matches the workbook risk/stop grid but rounds down to broker steps", () => {
    const plan = { ...newRoadmap(), riskPercent: 2, stopPips: 10, pipCost: 10 };
    expect(roadmapLotSize(50, plan)?.lots).toBe(0.01);
    const size = roadmapLotSize(50, { ...plan, riskPercent: 5, stopPips: 15 });
    expect(size?.rawLots).toBeCloseTo(2.5 / 150, 10);
    expect(size?.lots).toBe(0.01);
    expect(size?.riskAtStop).toBe(1.5);
  });
  it("resizes both upward and downward from actual balance, never growth targets", () => {
    const plan = { ...newRoadmap(), riskPercent: 1, stopPips: 20, pipCost: 10 };
    expect(roadmapLotSize(1000, plan)?.lots).toBe(0.05);
    expect(roadmapLotSize(2000, plan)?.lots).toBe(0.1);
    expect(roadmapLotSize(500, plan)?.lots).toBe(0.02);
    expect(roadmapLotSize(0, plan)?.lots).toBe(0);
    expect(roadmapLotSize(1000, { ...plan, pipCost: null })).toBeNull();
  });
  it("selects only the account's latest observed balance without incrementing sessions", () => {
    const rows = [{ accountId: "a", balance: 500, equity: 500, syncedAt: "2026-12-02T10:00:00Z" }, { accountId: "a", balance: 1000, equity: 1000, syncedAt: "2026-12-01T10:00:00Z" }, { accountId: "b", balance: 99999, equity: 99999, syncedAt: "2026-12-03T10:00:00Z" }];
    expect(latestRoadmapSnapshot(rows, "a")?.balance).toBe(500);
    expect(latestRoadmapSnapshot(rows, "missing")).toBeNull();
    expect(newRoadmap().sessions).toHaveLength(0);
  });
  it("records losing and zero balances, preserves provenance, and stops at 60", () => {
    const now = "2026-12-06T00:00:00.000Z";
    const one = recordRoadmapSession(newRoadmap(), 40, "snapshot", now, now);
    expect(one.sessions[0]).toEqual({ balance: 40, source: "snapshot", snapshotAt: now, recordedAt: now });
    expect(roadmapRows(one)[0].actual?.balance).toBe(40);
    const two = recordRoadmapSession(one, 0, "manual", null, now);
    expect(two.sessions[1].balance).toBe(0);
    const full = { ...one, sessions: Array.from({ length: 60 }, () => one.sessions[0]) };
    expect(() => recordRoadmapSession(full, 20, "manual")).toThrow("All 60");
  });
  it("rejects invalid saves, negative actual balances and invalid lot limits", () => {
    expect(roadmapSchema.safeParse({ ...newRoadmap(), growthPercent: NaN }).success).toBe(false);
    expect(roadmapSchema.safeParse({ ...newRoadmap(), minLot: 2, maxLot: 1 }).success).toBe(false);
    expect(() => recordRoadmapSession(newRoadmap(), -1, "manual")).toThrow();
  });
});