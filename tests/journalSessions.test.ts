import { describe, expect, it } from "bun:test";
import { countryZones, inTradingSession, sessionInstant, sessionSchedule, TRADING_SESSIONS, US_STATES } from "../src/lib/journal/tradingSessions";
import { performanceCsv, timingPerformance } from "../src/lib/journal/performanceReport";
import type { AccountTrade } from "../src/lib/journal/accountAnalytics";
const row = (openTime: string) => ({ openTime, closeTime: openTime, profit: 100, commission: -5, swap: -1 } as AccountTrade);

describe("local forex session timing", () => {
  it("provides London, New York, Asia and Sydney in that order", () => {
    expect(TRADING_SESSIONS.map(s => s.name)).toEqual(["London", "New York", "Asia", "Sydney"]);
  });
  it("opens London at 08:00 local and excludes 17:00", () => {
    expect(inTradingSession(new Date("2026-12-01T08:00:00Z"), TRADING_SESSIONS[0])).toBe(true);
    expect(inTradingSession(new Date("2026-12-01T07:59:00Z"), TRADING_SESSIONS[0])).toBe(false);
    expect(inTradingSession(new Date("2026-12-01T17:00:00Z"), TRADING_SESSIONS[0])).toBe(false);
  });
  it("counts overlapping London/New York entries in both without altering hourly totals", () => {
    const result = timingPerformance([row("2026-12-01T14:00:00Z")]);
    expect(result.sessions.map(s => s.trades)).toEqual([1, 1, 0, 0]);
    expect(result.hours.reduce((n, s) => n + s.trades, 0)).toBe(1);
  });
  it("converts London summer and winter opens to Arizona without fixed-offset assumptions", () => {
    expect(sessionInstant("2026-07-01", 8, "Europe/London").toISOString()).toBe("2026-07-01T07:00:00.000Z");
    expect(sessionInstant("2026-12-01", 8, "Europe/London").toISOString()).toBe("2026-12-01T08:00:00.000Z");
    expect(sessionSchedule("2026-07-01", "America/Phoenix")[0].hours).toBe("Jul 1, 12:00 AM – Jul 1, 9:00 AM");
    expect(sessionSchedule("2026-12-01", "America/Phoenix")[0].hours).toBe("Dec 1, 1:00 AM – Dec 1, 10:00 AM");
  });
  it("handles the different US and UK DST change weeks historically", () => {
    expect(sessionInstant("2026-03-16", 8, "America/New_York").toISOString()).toBe("2026-03-16T12:00:00.000Z");
    expect(sessionInstant("2026-03-16", 8, "Europe/London").toISOString()).toBe("2026-03-16T08:00:00.000Z");
    expect(timingPerformance([row("2026-03-16T12:00:00Z")]).sessions[1].trades).toBe(1);
  });
  it("uses 09–18 Tokyo for Asia and 08–17 Sydney with Australian DST", () => {
    expect(sessionInstant("2026-12-01", 9, "Asia/Tokyo").toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(sessionInstant("2026-12-01", 8, "Australia/Sydney").toISOString()).toBe("2026-11-30T21:00:00.000Z");
    expect(sessionInstant("2026-07-01", 8, "Australia/Sydney").toISOString()).toBe("2026-06-30T22:00:00.000Z");
  });
  it("shows previous-day dates for overnight Sydney hours in Arizona", () => {
    expect(sessionSchedule("2026-12-01", "America/Phoenix")[3].hours).toBe("Nov 30, 2:00 PM – Nov 30, 11:00 PM");
  });
  it("uses market-local weekdays, including the Sunday UTC Sydney Monday open", () => {
    expect(inTradingSession(new Date("2026-12-06T21:00:00Z"), TRADING_SESSIONS[3])).toBe(true);
    expect(inTradingSession(new Date("2026-12-05T08:00:00Z"), TRADING_SESSIONS[0])).toBe(false);
  });
  it("rebuckets entry-hour results for a half-hour time zone without changing session memberships", () => {
    const rows = [row("2026-12-01T08:45:00Z")];
    const utc = timingPerformance(rows, "UTC");
    const india = timingPerformance(rows, "Asia/Kolkata");
    expect(india.hours[14].trades).toBe(1);
    expect(utc.hours[8].trades).toBe(1);
    expect(india.sessions).toEqual(utc.sessions);
  });
  it("offers all 50 US states plus DC, split-state choices and international zones", () => {
    expect(US_STATES.length).toBe(51);
    expect(countryZones("US", "Arizona")).toEqual(["America/Phoenix", "America/Denver"]);
    expect(countryZones("US", "Florida")).toEqual(["America/New_York", "America/Chicago"]);
    expect(countryZones("IN")).toContain("Asia/Kolkata");
    expect(countryZones("AU")).toContain("Australia/Sydney");
  });
  it("exports the selected zone and session-date hours without private identifiers", () => {
    const csv = performanceCsv([row("2026-12-01T14:00:00Z")], [], "USD", "America/Phoenix", "2026-12-01");
    expect(csv).toContain("Entry hour America/Phoenix");
    expect(csv).toContain("London · market-local date 2026-12-01 · Dec 1, 1:00 AM – Dec 1, 10:00 AM (America/Phoenix)");
    expect(csv).toContain('"07:00","1","1","100","94"');
    expect(csv).not.toContain("ticket");
  });
});
