import { describe, expect, it } from "bun:test";
import type { AccountTrade } from "../src/lib/journal/accountAnalytics";
import type { CotHistoryRow } from "../src/hooks/useCOTHistory";
import { cleanTags, closedTradeDrawdown, priceRiskReward, riskRewardSummary, tagPerformance, tradeStreaks } from "../src/lib/journal/tradingInsights";
import { cotInstrument, cotReportAtEntry, reviewTradeCOT, summarizeCotAlignment } from "../src/lib/journal/cotAlignment";

const trade = (overrides: Partial<AccountTrade> = {}): AccountTrade => ({
  id: "1", accountId: "a", ticket: "t", symbol: "EURUSD", direction: "long", volume: 1,
  openTime: "2026-12-01T08:00:00Z", closeTime: "2026-12-01T10:00:00Z", openPrice: 1.1, closePrice: 1.11,
  sl: 1.09, tp: 1.12, profit: 100, commission: 0, swap: 0, magicNumber: "", comment: "", notes: "", tags: [], ...overrides,
});
const cot = (currency: string, report_date: string, net_position: number, source = "verified_upload"): CotHistoryRow => ({ currency, report_date, net_position, long_positions: Math.max(0, net_position), short_positions: Math.max(0, -net_position), change_long: null, change_short: null, pct_long: null, pct_short: null, source });

describe("journal risk, tags and behavior", () => {
  it("calculates planned reward/risk and realised price R in both directions", () => {
    expect(priceRiskReward(trade())).toMatchObject({ plannedRatio: 2, realisedR: 1 });
    expect(priceRiskReward(trade())?.riskDistance).toBeCloseTo(0.01);
    const short = priceRiskReward(trade({ direction: "short", openPrice: 1.1, closePrice: 1.09, sl: 1.11, tp: 1.08 }));
    expect(short?.plannedRatio).toBe(2);
    expect(short?.realisedR).toBe(1);
  });
  it("excludes missing, wrong-side or zero-distance stops instead of inventing R", () => {
    expect(priceRiskReward(trade({ sl: null }))).toBeNull();
    expect(priceRiskReward(trade({ sl: 1.11 }))).toBeNull();
    expect(priceRiskReward(trade({ sl: 1.1 }))).toBeNull();
    expect(riskRewardSummary([trade({ sl: null })])).toMatchObject({ validStops: 0, missingOrInvalidStops: 1 });
  });
  it("tracks exact current and longest streaks, with break-even resetting both", () => {
    const rows = [100, 50, -20, 0, -10, -5].map((profit, index) => trade({ id: String(index), profit, closeTime: `2026-12-0${index + 1}T10:00:00Z` }));
    expect(tradeStreaks(rows)).toEqual({ longestWins: 2, longestLosses: 2, current: { kind: "loss", length: 2 } });
  });
  it("separates closed-trade P&L drawdown from account-equity drawdown", () => {
    const rows = [100, 50, -90, -30].map((profit, index) => trade({ id: String(index), profit, closeTime: `2026-12-0${index + 1}T10:00:00Z` }));
    expect(closedTradeDrawdown(rows)).toEqual({ maxDrawdown: 120, currentDrawdown: 120, maxDrawdownPct: 80 });
  });
  it("counts a trade once per tag, cleans duplicates and never treats untagged trades as tagged", () => {
    const groups = tagPerformance([trade({ tags: ["London", "Plan"] }), trade({ id: "2", tags: ["London"], profit: -50 })]);
    expect(groups.find(group => group.key === "London")).toMatchObject({ trades: 2, wins: 1, net: 50 });
    expect(cleanTags(" London, london,  Followed   plan ,,")).toEqual(["London", "Followed plan"]);
  });
});

describe("historical COT trade alignment", () => {
  const rows = [cot("EUR", "2026-11-24", 50000), cot("USD", "2026-11-24", -20000), cot("XAU", "2026-11-24", 30000)];
  it("preserves pair orientation and maps gold against USD", () => {
    expect(cotInstrument("EURUSD.pro")).toEqual({ base: "EUR", quote: "USD", label: "EURUSD" });
    expect(reviewTradeCOT(trade(), rows)).toMatchObject({ bias: "long", alignment: "aligned", netSpread: 70000, reportDate: "2026-11-24" });
    expect(reviewTradeCOT(trade({ symbol: "XAUUSD", direction: "short" }), rows)).toMatchObject({ bias: "long", alignment: "opposed" });
  });
  it("does not use a Tuesday report before the following Saturday", () => {
    expect(cotReportAtEntry(rows, "EUR", "2026-11-27T12:00:00Z")).toBeNull();
    expect(cotReportAtEntry(rows, "EUR", "2026-11-28T00:00:00Z")).not.toBeNull();
  });
  it("returns unavailable rather than treating missing COT or zero spread as alignment", () => {
    expect(reviewTradeCOT(trade({ symbol: "ETHUSD" }), rows)).toBeNull();
    expect(reviewTradeCOT(trade({ openTime: "2026-11-25T08:00:00Z" }), rows)).toBeNull();
    expect(reviewTradeCOT(trade(), [cot("EUR", "2026-11-24", 100), cot("USD", "2026-11-24", 100)])).toBeNull();
  });
  it("uses 60% aligned frequency and 40% aligned win rate, with concrete net outcomes", () => {
    const result = summarizeCotAlignment([
      trade({ id: "1", profit: 100 }),
      trade({ id: "2", direction: "short", profit: -50 }),
      trade({ id: "3", symbol: "ETHUSD", profit: 999 }),
    ], rows);
    expect(result.score).toBe(70);
    expect(result.aligned).toMatchObject({ trades: 1, wins: 1, net: 100 });
    expect(result.opposed).toMatchObject({ trades: 1, wins: 0, net: -50 });
    expect(result.unmatched).toBe(1);
    expect(result.style).toBe("Building evidence");
  });
  it("labels five consistently profitable aligned trades as institutional-style behavior", () => {
    const result = summarizeCotAlignment(Array.from({ length: 5 }, (_, index) => trade({ id: String(index), profit: 100 })), rows);
    expect(result.score).toBe(100);
    expect(result.style).toBe("Institutional-style");
    expect(result.bySymbol[0]).toMatchObject({ symbol: "EURUSD", trades: 5, score: 100 });
  });
});
