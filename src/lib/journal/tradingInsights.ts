import { netProfit, type AccountTrade, type PerformanceGroup } from "./accountAnalytics";

export function orderedTrades(trades: AccountTrade[]) {
  return [...trades].sort((a, b) => a.closeTime.localeCompare(b.closeTime) || a.id.localeCompare(b.id));
}

export function tradeStreaks(trades: AccountTrade[]) {
  let longestWins = 0;
  let longestLosses = 0;
  let current = 0;
  let currentKind: "win" | "loss" | "break-even" | null = null;
  for (const trade of orderedTrades(trades)) {
    const value = netProfit(trade);
    const kind = value > 0 ? "win" : value < 0 ? "loss" : "break-even";
    current = kind === currentKind ? current + 1 : 1;
    currentKind = kind;
    if (kind === "win") longestWins = Math.max(longestWins, current);
    if (kind === "loss") longestLosses = Math.max(longestLosses, current);
  }
  return { longestWins, longestLosses, current: currentKind ? { kind: currentKind, length: current } : null };
}

/** Closed-trade P&L drawdown is deliberately separate from observed account-equity drawdown. */
export function closedTradeDrawdown(trades: AccountTrade[]) {
  let cumulative = 0;
  let peak = 0;
  let maxDrawdown = 0;
  let peakAtMaximum = 0;
  for (const trade of orderedTrades(trades)) {
    cumulative += netProfit(trade);
    peak = Math.max(peak, cumulative);
    const drawdown = Math.max(0, peak - cumulative);
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
      peakAtMaximum = peak;
    }
  }
  return {
    maxDrawdown,
    currentDrawdown: Math.max(0, peak - cumulative),
    maxDrawdownPct: peakAtMaximum > 0 ? maxDrawdown / peakAtMaximum * 100 : null,
  };
}

export function priceRiskReward(trade: Pick<AccountTrade, "direction" | "openPrice" | "closePrice" | "sl" | "tp">) {
  if (trade.sl == null || ![trade.openPrice, trade.closePrice, trade.sl].every(Number.isFinite)) return null;
  const risk = trade.direction === "long" ? trade.openPrice - trade.sl : trade.sl - trade.openPrice;
  if (!(risk > 0)) return null;
  const realisedMove = trade.direction === "long" ? trade.closePrice - trade.openPrice : trade.openPrice - trade.closePrice;
  let plannedRatio: number | null = null;
  if (trade.tp != null && Number.isFinite(trade.tp)) {
    const reward = trade.direction === "long" ? trade.tp - trade.openPrice : trade.openPrice - trade.tp;
    if (reward > 0) plannedRatio = reward / risk;
  }
  return { riskDistance: risk, plannedRatio, realisedR: realisedMove / risk };
}

export function riskRewardSummary(trades: AccountTrade[]) {
  const measured = orderedTrades(trades).map(trade => ({ trade, value: priceRiskReward(trade) })).filter(item => item.value != null);
  const planned = measured.filter(item => item.value!.plannedRatio != null);
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  return {
    validStops: measured.length,
    plannedTargets: planned.length,
    averagePlannedRatio: average(planned.map(item => item.value!.plannedRatio!)),
    averageRealisedR: average(measured.map(item => item.value!.realisedR)),
    missingOrInvalidStops: trades.length - measured.length,
  };
}

export function tagPerformance(trades: AccountTrade[]): PerformanceGroup[] {
  const groups = new Map<string, { label: string; rows: AccountTrade[] }>();
  for (const trade of trades) {
    const seen = new Set<string>();
    for (const raw of trade.tags) {
      const tag = raw.trim();
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key);
      const group = groups.get(key) ?? { label: tag, rows: [] };
      group.rows.push(trade);
      groups.set(key, group);
    }
  }
  return Array.from(groups.values(), ({ label: key, rows }) => {
    const net = rows.reduce((sum, row) => sum + netProfit(row), 0);
    const wins = rows.filter(row => netProfit(row) > 0).length;
    return { key, trades: rows.length, net, wins, winRate: rows.length ? wins / rows.length * 100 : 0 };
  }).sort((a, b) => b.net - a.net || a.key.localeCompare(b.key));
}

export function cleanTags(value: string | string[]) {
  const input = Array.isArray(value) ? value : value.split(",");
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, 30);
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length === 20) break;
  }
  return result;
}
