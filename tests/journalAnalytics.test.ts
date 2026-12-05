import { describe, expect, it } from "bun:test";
import { accountStatus, calculateAnalytics, combineSnapshots, emptyFilters, filterAccountTrades, mapCsvRows, parseCsv, suggestCsvMapping, type AccountTrade } from "../src/lib/journal/accountAnalytics";

const trade = (overrides: Partial<AccountTrade>): AccountTrade => ({
  id: crypto.randomUUID(), accountId: "a", ticket: crypto.randomUUID(), symbol: "EURUSD", direction: "long", volume: 1,
  openTime: "2026-12-01T08:00:00Z", closeTime: "2026-12-01T10:00:00Z", openPrice: 1.1, closePrice: 1.11,
  sl: 1.09, tp: 1.12, profit: 100, commission: -5, swap: -1, magicNumber: "42", comment: "", notes: "private", tags: ["private"], ...overrides,
});

describe("connected account analytics", () => {
  it("includes commission and swap in net profit and expectancy", () => {
    const result = calculateAnalytics([trade({ profit: 100, commission: -5, swap: -1 })], []);
    expect(result.net).toBe(94);
    expect(result.expectancy).toBe(94);
  });

  it("calculates win rate, profit factor, averages and hold time from concrete trades", () => {
    const result = calculateAnalytics([
      trade({ ticket: "1", profit: 110, commission: -10, swap: 0 }),
      trade({ ticket: "2", profit: -45, commission: -5, swap: 0, openTime: "2026-12-02T08:00:00Z", closeTime: "2026-12-02T10:00:00Z" }),
    ], []);
    expect(result.winRate).toBe(50);
    expect(result.profitFactor).toBe(2);
    expect(result.averageWin).toBe(100);
    expect(result.averageLoss).toBe(50);
    expect(result.expectancy).toBe(25);
    expect(result.averageHoldMs).toBe(2 * 60 * 60 * 1000);
  });

  it("returns no profit factor when there are no losing trades", () => {
    expect(calculateAnalytics([trade({})], []).profitFactor).toBeNull();
  });

  it("measures maximum equity drawdown from the prior peak", () => {
    const result = calculateAnalytics([], [
      { accountId: "a", balance: 1000, equity: 1000, syncedAt: "2026-12-01T00:00:00Z" },
      { accountId: "a", balance: 1000, equity: 800, syncedAt: "2026-12-02T00:00:00Z" },
      { accountId: "a", balance: 1000, equity: 900, syncedAt: "2026-12-03T00:00:00Z" },
    ]);
    expect(result.maxDrawdown).toBe(200);
    expect(result.maxDrawdownPct).toBe(20);
  });

  it("filters by inclusive dates, symbol, direction, magic number and custom tag", () => {
    const rows = [trade({ ticket: "1", tags: ["Followed plan"] }), trade({ ticket: "2", symbol: "XAUUSD", direction: "short", magicNumber: "", closeTime: "2026-12-02T10:00:00Z" })];
    expect(filterAccountTrades(rows, { from: "2026-12-01", to: "2026-12-01", symbol: "EURUSD", direction: "long", magic: "42", tag: "followed PLAN" })).toHaveLength(1);
    expect(filterAccountTrades(rows, { from: "", to: "", symbol: "all", direction: "all", magic: "No magic number" })).toHaveLength(1);
    expect(filterAccountTrades(rows, { ...emptyFilters, tag: "Followed plan" })).toHaveLength(1);
  });

  it("does not add balances before an account has its first snapshot", () => {
    const result = combineSnapshots([
      [{ accountId: "a", balance: 100, equity: 90, syncedAt: "2026-12-01T12:00:00Z" }],
      [{ accountId: "b", balance: 200, equity: 210, syncedAt: "2026-12-02T12:00:00Z" }],
    ]);
    expect(result.map(row => row.balance)).toEqual([100, 300]);
    expect(result.map(row => row.equity)).toEqual([90, 300]);
  });

  it("marks accounts stale after 24 hours and waiting before the first sync", () => {
    const now = new Date("2026-12-05T00:00:00Z").getTime();
    expect(accountStatus(null, now).label).toBe("Waiting for data");
    expect(accountStatus("2026-12-04T23:00:00Z", now).label).toBe("Connected");
    expect(accountStatus("2026-12-03T23:00:00Z", now).label).toBe("Stale");
  });
});

describe("CSV account import", () => {
  it("parses quoted commas and maps common MT4/MT5 headers", () => {
    const rows = parseCsv('Ticket,Symbol,Type,Volume,Open Time,Close Time,Open Price,Close Price,Profit,Comment\r\n1,EURUSD,buy,0.5,2026.12.01 08:00,2026.12.01 09:00,1.1,1.2,25,"checked, saved"');
    const mapping = suggestCsvMapping(rows[0]);
    const result = mapCsvRows(rows, mapping);
    expect(result.errors).toEqual([]);
    expect(result.trades[0]).toMatchObject({ ticket: "1", symbol: "EURUSD", type: "buy", volume: 0.5, profit: 25, comment: "checked, saved" });
  });

  it("rejects missing required mappings instead of importing zero-valued trades", () => {
    const rows = parseCsv("Ticket,Symbol\n1,EURUSD");
    expect(mapCsvRows(rows, suggestCsvMapping(rows[0])).errors[0]).toContain("Map the required columns");
  });

  it("reports row-specific invalid numeric values", () => {
    const rows = parseCsv("Ticket,Symbol,Type,Volume,Open Time,Close Time,Open Price,Close Price,Profit\n1,EURUSD,buy,abc,2026-12-01T08:00:00Z,2026-12-01T09:00:00Z,1.1,1.2,20");
    const result = mapCsvRows(rows, suggestCsvMapping(rows[0]));
    expect(result.trades).toHaveLength(0);
    expect(result.errors[0]).toBe("Row 2: Volume must be a number.");
  });
});
