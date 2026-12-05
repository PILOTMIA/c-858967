import { calculateAnalytics, netProfit, type AccountTrade, type BalanceSnapshot, type PerformanceGroup } from "./accountAnalytics";

// Fixed UTC entry windows, not exchange sessions or DST-adjusted local hours.
export const ENTRY_WINDOWS = ["00–06 UTC", "06–12 UTC", "12–18 UTC", "18–24 UTC"];
export const HOLD_WINDOWS = ["Under 15 min", "15–60 min", "1–4 hr", "4–24 hr", "1+ days"];

function summarise(rows: AccountTrade[], key: string): PerformanceGroup {
  const wins = rows.filter(row => netProfit(row) > 0).length;
  return { key, trades: rows.length, net: rows.reduce((sum, row) => sum + netProfit(row), 0), wins, winRate: rows.length ? wins / rows.length * 100 : 0 };
}

export function timingPerformance(trades: AccountTrade[]) {
  const validEntries = trades.filter(row => Number.isFinite(Date.parse(row.openTime)));
  const holds = trades.map(row => ({ row, ms: Date.parse(row.closeTime) - Date.parse(row.openTime) })).filter(item => Number.isFinite(item.ms) && item.ms >= 0);
  const limits = [15 * 60000, 60 * 60000, 4 * 3600000, 24 * 3600000, Infinity];
  return {
    sessions: ENTRY_WINDOWS.map((key, index) => summarise(validEntries.filter(row => Math.floor(new Date(row.openTime).getUTCHours() / 6) === index), key)),
    hours: Array.from({ length: 24 }, (_, hour) => summarise(validEntries.filter(row => new Date(row.openTime).getUTCHours() === hour), `${String(hour).padStart(2, "0")}:00`)),
    holds: HOLD_WINDOWS.map((key, index) => summarise(holds.filter(item => item.ms >= (limits[index - 1] ?? 0) && item.ms < limits[index]).map(item => item.row), key)),
    omittedEntries: trades.length - validEntries.length,
    omittedHolds: trades.length - holds.length,
  };
}

export function performanceCsv(trades: AccountTrade[], snapshots: BalanceSnapshot[], currency: string) {
  const result = calculateAnalytics(trades, snapshots);
  const timing = timingPerformance(trades);
  const rows: (string | number | null)[][] = [
    ["Section", "Metric / UTC entry window", "Trades", "Wins", "Win rate (%)", "Net P&L", "Value", "Currency"],
    ["Summary", "Closed trades", result.trades, result.wins, result.winRate, result.net, null, currency],
    ...([ ["Profit factor", result.profitFactor], ["Expectancy", result.expectancy], ["Average win", result.averageWin], ["Average loss", result.averageLoss], ["Maximum equity drawdown", result.maxDrawdown], ["Maximum equity drawdown (%)", result.maxDrawdownPct], ["Average holding time (minutes)", result.averageHoldMs == null ? null : result.averageHoldMs / 60000] ] as const).map(([key, value]) => ["Summary", key, null, null, null, null, value, currency]),
    ...([ ["Entry window", timing.sessions], ["Entry hour UTC", timing.hours], ["Holding time", timing.holds] ] as const).flatMap(([section, groups]) => groups.map(group => [section, group.key, group.trades, group.wins, group.trades ? group.winRate : null, group.net, null, currency])),
    ["Data quality", "Invalid entry times omitted", null, null, null, null, timing.omittedEntries, currency],
    ["Data quality", "Invalid holding times omitted", null, null, null, null, timing.omittedHolds, currency],
  ];
  const escape = (value: string | number | null) => {
    const text = value == null ? "" : typeof value === "number" ? String(Math.round(value * 10000) / 10000) : /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return rows.map(row => row.map(escape).join(",")).join("\r\n");
}