import { netProfit, type AccountTrade } from "./accountAnalytics";
import { timingPerformance } from "./performanceReport";
import { priceRiskReward } from "./tradingInsights";
import { sizePosition, sizingInstruments } from "../positionSizing";

// Five observations permit exploratory comparisons, not statistical certification.
export const MIN_PLAN_TRADES = 5;
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export function improvementPlan(trades: AccountTrade[], timeZone = "UTC") {
  const valid = trades.filter(t => [t.profit, t.commission, t.swap, t.openPrice, t.closePrice, t.volume].every(Number.isFinite)
    && t.openPrice > 0 && t.closePrice > 0 && t.volume > 0 && Number.isFinite(Date.parse(t.openTime))
    && Number.isFinite(Date.parse(t.closeTime)) && Date.parse(t.closeTime) >= Date.parse(t.openTime));
  const groups = new Map<string, AccountTrade[]>();
  for (const t of valid) {
    const tags = [...new Set(t.tags.map(tag => tag.trim().toLowerCase()).filter(Boolean))];
    // Compare the exact combined context, not unrelated best dimensions.
    for (const tag of tags.length ? tags : ["untagged"]) {
      const key = `${t.symbol} · ${t.direction} · ${tag}`;
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }
  }
  const candidates = [...groups].map(([key, rows]) => {
    const net = rows.reduce((sum, t) => sum + netProfit(t), 0);
    const riskValues = rows.flatMap(t => { const r = priceRiskReward(t); return r ? [r.realisedR] : []; });
    return { key, rows, trades: rows.length, net, expectancy: net / rows.length,
      winRate: rows.filter(t => netProfit(t) > 0).length / rows.length * 100,
      medianR: median(riskValues), stops: riskValues.length };
  }).filter(group => group.trades >= MIN_PLAN_TRADES).sort((a, b) => b.expectancy - a.expectancy || b.trades - a.trades || a.key.localeCompare(b.key));
  const best = candidates[0] ?? null;
  const worst = candidates.length > 1 ? candidates.at(-1) ?? null : null;
  const timing = timingPerformance(best?.rows ?? [], timeZone);
  const rank = (rows: typeof timing.holds) => [...rows].filter(g => g.trades >= MIN_PLAN_TRADES).sort((a, b) => b.net / b.trades - a.net / a.trades)[0] ?? null;
  const first = best?.rows[0];
  const instrument = sizingInstruments.find(i => i.symbol === first?.symbol);
  const winners = best?.rows.filter(t => netProfit(t) > 0) ?? [];
  const stops = best?.rows.flatMap(t => { const r = priceRiskReward(t); return r && instrument ? [r.riskDistance / instrument.pip] : []; }) ?? [];
  const winningMoves = instrument ? winners.map(t => (t.direction === "long" ? t.closePrice - t.openPrice : t.openPrice - t.closePrice) / instrument.pip).filter(pips => pips > 0) : [];
  return { valid: valid.length, omitted: trades.length - valid.length, best, worst,
    mode: !best ? "insufficient" : best.expectancy > 0 ? "build" : "repair",
    hold: rank(timing.holds), hour: rank(timing.hours), session: rank(timing.sessions),
    pips: instrument ? { symbol: instrument.symbol, pipSize: instrument.pip, medianWinningMove: median(winningMoves), winners: winningMoves.length, medianStop: median(stops), stops: stops.length } : null };
}

/** Account-currency pip cost is supplied by the broker; no inferred conversion or return. */
export function improvementLotSize(balance: number, riskPercent: number, stopPips: number, pipValuePerLot: number, lotStep: number, minLot: number, feePerLot = 0) {
  if (!Number.isFinite(balance) || balance <= 0 || !Number.isFinite(riskPercent) || riskPercent <= 0 || riskPercent > 100) throw new Error("Enter a positive balance and a risk percentage between 0 and 100.");
  return sizePosition(balance * riskPercent / 100, { stopPips, bufferPips: 0, feePerLot,
    contract: 1, pip: 1, quoteToUsd: pipValuePerLot, lotStep, minLot, maxLot: 1000000 });
}