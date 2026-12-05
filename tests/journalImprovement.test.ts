import { describe, expect, it } from "bun:test";
import type { AccountTrade } from "../src/lib/journal/accountAnalytics";
import { improvementLotSize, improvementPlan } from "../src/lib/journal/improvementPlan";

const trade = (id: number, overrides: Partial<AccountTrade> = {}): AccountTrade => ({ id: String(id), accountId: "a", ticket: String(id), symbol: "EURUSD", direction: "long", volume: 0.1, openTime: "2026-12-01T08:00:00Z", closeTime: "2026-12-01T09:00:00Z", openPrice: 1.1, closePrice: 1.102, sl: 1.098, tp: 1.104, profit: 20, commission: -2, swap: -1, magicNumber: "", comment: "", notes: "", tags: ["Pullback"], ...overrides });
describe("performance improvement evidence", () => {
  it("finds strengths and weaknesses from the exact market/direction/tag combination", () => {
    const plan = improvementPlan([...Array.from({ length: 5 }, (_, i) => trade(i)), ...Array.from({ length: 5 }, (_, i) => trade(i + 5, { direction: "short", profit: -30, tags: ["Breakout"] }))]);
    expect(plan.mode).toBe("build");
    expect(plan.best?.key).toBe("EURUSD · long · pullback");
    expect(plan.best?.expectancy).toBe(17);
    expect(plan.worst?.expectancy).toBe(-33);
    expect(plan.hold?.key).toBe("1–4 hr");
    expect(plan.pips?.medianWinningMove).toBeCloseTo(20);
    expect(plan.pips?.medianStop).toBeCloseTo(20);
  });
  it("all-loss data gets a repair plan, never a profitable strategy or invented winning pips", () => {
    const plan = improvementPlan(Array.from({ length: 5 }, (_, i) => trade(i, { profit: -20, closePrice: 1.098 })));
    expect(plan.mode).toBe("repair");
    expect(plan.best?.expectancy).toBe(-23);
    expect(plan.pips?.medianWinningMove).toBeNull();
  });
  it("one big winner cannot override the minimum comparison sample", () => {
    const plan = improvementPlan([trade(0, { profit: 99999 }), ...Array.from({ length: 5 }, (_, i) => trade(i + 1, { symbol: "GBPUSD", profit: -10 }))]);
    expect(plan.best?.key).toBe("GBPUSD · long · pullback");
    expect(improvementPlan([trade(0)]).mode).toBe("insufficient");
  });
  it("missing stops and unknown pip conventions remain unavailable", () => {
    const plan = improvementPlan(Array.from({ length: 5 }, (_, i) => trade(i, { symbol: "BTCUSD", sl: null })));
    expect(plan.pips).toBeNull();
    expect(plan.best?.medianR).toBeNull();
  });
  it("excludes invalid prices, outcomes and reversed dates", () => {
    const plan = improvementPlan([trade(0, { profit: NaN }), trade(1, { closeTime: "2026-11-01T09:00:00Z" }), trade(2, { openPrice: 0 })]);
    expect(plan.omitted).toBe(3);
    expect(plan.valid).toBe(0);
    expect(plan.best).toBeNull();
  });
  it("normalizes duplicate tags without counting a trade twice", () => {
    const plan = improvementPlan(Array.from({ length: 5 }, (_, i) => trade(i, { tags: ["Pullback", "pullback"] })));
    expect(plan.best?.trades).toBe(5);
  });
});
describe("user-controlled improvement sizing", () => {
  it("10000 at 0.5% risk with a 20-pip stop and 10 pip cost sizes 0.25 lots", () => {
    expect(improvementLotSize(10000, 0.5, 20, 10, 0.01, 0.01)).toMatchObject({ lots: 0.25, riskAtStop: 50 });
  });
  it("fees and broker steps round down without exceeding the risk budget", () => {
    const result = improvementLotSize(10000, 0.5, 20, 10, 0.01, 0.01, 7);
    expect(result.lots).toBe(0.24);
    expect(result.riskAtStop).toBeCloseTo(49.68);
  });
  it("rejects invalid cost/stop inputs and gives zero lots below minimum", () => {
    expect(() => improvementLotSize(10000, 0.5, 0, 10, 0.01, 0.01)).toThrow();
    expect(() => improvementLotSize(10000, 0.5, 20, 0, 0.01, 0.01)).toThrow();
    expect(improvementLotSize(10, 0.5, 20, 10, 0.01, 0.01).lots).toBe(0);
  });
});