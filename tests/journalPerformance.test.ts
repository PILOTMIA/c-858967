import { describe, expect, it } from "bun:test";
import { timingPerformance, performanceCsv } from "../src/lib/journal/performanceReport";
import { parseCsv, type AccountTrade } from "../src/lib/journal/accountAnalytics";

const trade = (openTime: string, closeTime: string, profit = 100): AccountTrade => ({ id: "private-id", accountId: "private-account", ticket: "private-ticket", symbol: "EURUSD", direction: "long", volume: 1, openTime, closeTime, openPrice: 1.1, closePrice: 1.2, sl: null, tp: null, profit, commission: -5, swap: -1, magicNumber: "private-magic", comment: "private-comment", notes: "private-notes", tags: ["private-tag"] });

describe("journal performance summaries", () => {
  it("groups by market-local session entry time, not close time, and includes costs in win rates", () => {
    const result = timingPerformance([trade("2026-12-01T06:00:00Z", "2026-12-01T18:00:00Z"), trade("2026-12-01T11:00:00Z", "2026-12-01T18:00:00Z", 4)]);
    expect(result.sessions[0]).toMatchObject({ trades: 1, wins: 0, winRate: 0, net: -2 });
    expect(result.sessions[2]).toMatchObject({ trades: 1, wins: 1, winRate: 100, net: 94 });
    expect(result.sessions[3].trades).toBe(0);
    expect(result.hours[6].net).toBe(94);
  });
  it("assigns the exact duration boundaries without overlap", () => {
    const open = "2026-12-01T00:00:00Z";
    const result = timingPerformance([15, 60, 240, 1440].map(minutes => trade(open, new Date(Date.parse(open) + minutes * 60000).toISOString())));
    expect(result.holds.map(group => group.trades)).toEqual([0, 1, 1, 1, 1]);
  });
  it("omits invalid timestamps and negative hold durations rather than fabricating evidence", () => {
    const result = timingPerformance([trade("bad", "bad"), trade("2026-12-02T00:00:00Z", "2026-12-01T00:00:00Z")]);
    expect(result.omittedEntries).toBe(1);
    expect(result.omittedHolds).toBe(2);
    expect(result.holds.every(group => group.trades === 0)).toBe(true);
  });
  it("exports aggregate calculations without private trade identifiers or notes", () => {
    const csv = performanceCsv([trade("2026-12-01T06:00:00Z", "2026-12-01T07:00:00Z")], [], "USD");
    const rows = parseCsv(csv);
    expect(rows[1].slice(2, 6)).toEqual(["1", "1", "100", "94"]);
    expect(csv.includes("private-")).toBe(false);
    expect(rows.find(row => row[1] === "Maximum equity drawdown")?.[6]).toBe("");
  });
  it("exports concrete streak, closed-trade drawdown and price-risk calculations", () => {
    const csv = performanceCsv([trade("2026-12-01T06:00:00Z", "2026-12-01T07:00:00Z")], [], "USD");
    const rows = parseCsv(csv);
    expect(rows.find(row => row[1] === "Longest winning streak")?.[6]).toBe("1");
    expect(rows.find(row => row[1] === "Closed-trade P&L drawdown")?.[6]).toBe("0");
    expect(rows.find(row => row[1] === "Trades missing valid stops")?.[6]).toBe("1");
  });
  it("keeps empty performance unavailable and escapes spreadsheet formulas", () => {
    const rows = parseCsv(performanceCsv([], [], "=bad"));
    expect(rows[1][4]).toBe("");
    expect(rows[1][7]).toBe("'=bad");
  });
});