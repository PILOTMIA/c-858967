import { describe, expect, it } from "bun:test";
import { accountJourney, closedProfitCurve, dailySummary, dayTrades } from "../src/lib/journal/dashboardJourney";
import { emptyFilters, filterAccountTrades, type AccountTrade } from "../src/lib/journal/accountAnalytics";

const trade = (overrides: Partial<AccountTrade> = {}): AccountTrade => ({
  id: "a", accountId: "account", ticket: "1", symbol: "XAUUSD", direction: "long", volume: 0.5,
  openTime: "2026-12-01T20:00:00Z", closeTime: "2026-12-02T00:30:00Z", openPrice: 2000, closePrice: 2005,
  sl: 1995, tp: 2010, profit: 100, commission: -5, swap: -1, magicNumber: "", comment: "", notes: "", tags: [], ...overrides,
});

describe("journal dashboard drilldown", () => {
  it("keeps daily membership on UTC close dates rather than open dates or trader timezone", () => {
    const rows = [trade(), trade({ id: "b", closeTime: "2026-12-01T23:59:59Z" })];
    expect(dayTrades(rows, "2026-12-02").map(row => row.id)).toEqual(["a"]);
    expect(dayTrades(rows, "2026-12-01").map(row => row.id)).toEqual(["b"]);
  });
  it("shows actual daily results after commission/swap and counts breakeven separately", () => {
    const summary = dailySummary([trade(), trade({ profit: -40, commission: -5, swap: 0, volume: 0.2 }), trade({ profit: 5, commission: -5, swap: 0, volume: 0.1 })]);
    expect(summary).toMatchObject({ net: 49, wins: 1, losses: 1, flat: 1 });
    expect(summary.volume).toBeCloseTo(0.8, 8);
  });
  it("pair focus filters daily trades and cumulative closed P&L without using account equity", () => {
    const rows = [trade({ profit: -20, commission: 0, swap: 0 }), trade({ id: "b", symbol: "EURUSD", profit: 900 }), trade({ id: "c", closeTime: "2026-12-03T00:00:00Z" })];
    const filtered = filterAccountTrades(rows, { ...emptyFilters, symbol: "XAUUSD" });
    expect(filtered).toHaveLength(2);
    expect(closedProfitCurve(filtered).map(point => point.net)).toEqual([-20, 74]);
    expect(dayTrades(filtered, "2026-12-02")).toHaveLength(1);
  });
});

describe("bounded account learning quests", () => {
  it("does not reward imports, profitability, lot size or trade frequency", () => {
    expect(accountJourney([trade({ profit: 100000, volume: 100 })]).xp).toBe(0);
    expect(accountJourney(Array.from({ length: 50 }, () => trade())).xp).toBe(0);
  });
  it("earns reflection and tag badges only from saved meaningful notes and tags", () => {
    expect(accountJourney([trade({ notes: "short", tags: [" "] })]).xp).toBe(0);
    expect(accountJourney([trade({ notes: "Reviewed my entry and exit decisions.", tags: ["London"] })]).xp).toBe(70);
  });
  it("rewards reflecting on losses, caps at 120 and never doubles XP on repeat imports", () => {
    const loss = trade({ profit: -10, notes: "I will wait for confirmation next time.", tags: ["Review"] });
    expect(accountJourney([loss])).toMatchObject({ xp: 120, completed: 3, maxXp: 120 });
    expect(accountJourney([loss, loss, loss]).xp).toBe(120);
  });
});