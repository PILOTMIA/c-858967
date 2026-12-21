import type { AccountTrade } from "./accountAnalytics";

export type ReplayCandle = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type ReplayPhase = "before" | "trade" | "after";
export type TimelineCandle = ReplayCandle & { phase: ReplayPhase };
export type ReplayTrade = Pick<AccountTrade, "direction" | "openTime" | "closeTime" | "openPrice" | "closePrice" | "sl" | "tp" | "profit" | "originalStop" | "originalTarget" | "planStop" | "planTarget" | "closeReason" | "scaledIn">;

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const level = (value: number | null | undefined) => finite(value) && value > 0 ? value : null;
const seconds = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
const sign = (trade: Pick<AccountTrade, "direction">) => trade.direction === "long" ? 1 : -1;

/** Reads stored [time, open, high, low, close, volume] rows; malformed rows are left out rather than repaired. */
export function readCandleRows(raw: unknown): ReplayCandle[] {
  if (!Array.isArray(raw)) return [];
  const rows: ReplayCandle[] = [];
  for (const row of raw) {
    if (!Array.isArray(row)) continue;
    const [time, open, high, low, close, volume] = row;
    if (![time, open, high, low, close].every(finite) || low > high || low <= 0) continue;
    rows.push({ time, open, high, low, close, volume: finite(volume) ? volume : 0 });
  }
  return rows.sort((a, b) => a.time - b.time);
}

/** Merges neighbouring candles so a long trade stays readable; highs, lows, first open and last close are preserved. */
export function downsample(candles: ReplayCandle[], max: number): ReplayCandle[] {
  if (max < 1 || candles.length <= max) return candles;
  const size = Math.ceil(candles.length / max);
  const merged: ReplayCandle[] = [];
  for (let start = 0; start < candles.length; start += size) {
    const group = candles.slice(start, start + size);
    merged.push({
      time: group[0].time, open: group[0].open, close: group[group.length - 1].close,
      high: Math.max(...group.map(candle => candle.high)), low: Math.min(...group.map(candle => candle.low)),
      volume: group.reduce((sum, candle) => sum + candle.volume, 0),
    });
  }
  return merged;
}

/** Context candles strictly before the entry and strictly after the exit; anything overlapping the trade is left to the trade candles. */
export function splitContext(context: ReplayCandle[], trade: Pick<AccountTrade, "openTime" | "closeTime">) {
  const open = seconds(trade.openTime), close = seconds(trade.closeTime);
  return { before: context.filter(candle => candle.time < open), after: context.filter(candle => candle.time > close) };
}

export function buildTimeline(trade: Pick<AccountTrade, "openTime" | "closeTime">, life: ReplayCandle[], context: ReplayCandle[], maxTradeCandles = 240) {
  const { before, after } = splitContext(context, trade);
  const during = downsample(life, maxTradeCandles);
  const candles: TimelineCandle[] = [
    ...before.map(candle => ({ ...candle, phase: "before" as const })),
    ...during.map(candle => ({ ...candle, phase: "trade" as const })),
    ...after.map(candle => ({ ...candle, phase: "after" as const })),
  ];
  return { candles, entryIndex: before.length, exitIndex: before.length + during.length - 1, before: before.length, during: during.length, after: after.length };
}

export type ReplayLevel = { key: "entry" | "exit" | "originalStop" | "finalStop" | "originalTarget" | "finalTarget" | "planStop" | "planTarget"; label: string; source: string; price: number; tone: "entry" | "exit" | "stop" | "target" | "plan" };

/** Every level carries where it came from, so a moved stop is never presented as the plan. */
export function replayLevels(trade: ReplayTrade): ReplayLevel[] {
  const levels: ReplayLevel[] = [
    { key: "entry", label: "Entry", source: trade.scaledIn ? "First fill; later fills are not shown" : "Broker fill price", price: trade.openPrice, tone: "entry" },
    { key: "exit", label: "Exit", source: "Broker close price", price: trade.closePrice, tone: "exit" },
  ];
  const originalStop = level(trade.originalStop), finalStop = level(trade.sl), originalTarget = level(trade.originalTarget), finalTarget = level(trade.tp);
  if (originalStop) levels.push({ key: "originalStop", label: "Original stop", source: "On the broker order when it filled", price: originalStop, tone: "stop" });
  if (finalStop && finalStop !== originalStop) levels.push({ key: "finalStop", label: originalStop ? "Final stop" : "Stop at close", source: "On the broker record when the trade closed", price: finalStop, tone: "stop" });
  if (originalTarget) levels.push({ key: "originalTarget", label: "Original target", source: "On the broker order when it filled", price: originalTarget, tone: "target" });
  if (finalTarget && finalTarget !== originalTarget) levels.push({ key: "finalTarget", label: originalTarget ? "Final target" : "Target at close", source: "On the broker record when the trade closed", price: finalTarget, tone: "target" });
  const planStop = level(trade.planStop), planTarget = level(trade.planTarget);
  if (planStop) levels.push({ key: "planStop", label: "Plan stop", source: "Entered by you", price: planStop, tone: "plan" });
  if (planTarget) levels.push({ key: "planTarget", label: "Plan target", source: "Entered by you", price: planTarget, tone: "plan" });
  return levels;
}

/** Plain statements about what the stop record can and cannot show. */
export function stopNotes(trade: ReplayTrade): string[] {
  const notes: string[] = [];
  const originalStop = level(trade.originalStop), finalStop = level(trade.sl);
  if (originalStop && finalStop && originalStop !== finalStop) notes.push("The stop was moved during this trade. Only the first and last stop are recorded; moves in between are not.");
  else if (originalStop && !finalStop) notes.push("The stop set at entry was removed before the trade closed.");
  else if (!originalStop && finalStop) notes.push("Only the stop at close is recorded for this trade. If you moved your stop after entry, the original is not shown.");
  else if (!originalStop && !finalStop) notes.push("No stop was recorded on this trade.");
  if (trade.closeReason === "manual" && (originalStop || finalStop || level(trade.tp) || level(trade.originalTarget))) notes.push("Closed manually, before the stop or target was hit.");
  if (trade.scaledIn) notes.push("This position was built from more than one entry. Money estimates use the average result and are less precise.");
  return notes;
}

/** Account-currency value of one unit of price movement, taken from the trade's own result. Null when the result cannot support it. */
export function valuePerPrice(trade: Pick<AccountTrade, "direction" | "openPrice" | "closePrice" | "profit">): number | null {
  const move = (trade.closePrice - trade.openPrice) * sign(trade);
  if (!finite(move) || Math.abs(move) < 1e-12 || !finite(trade.profit)) return null;
  const value = trade.profit / move;
  return finite(value) && value > 0 ? value : null;
}

export function floatingAt(trade: Pick<AccountTrade, "direction" | "openPrice" | "closePrice" | "profit">, price: number): number | null {
  const value = valuePerPrice(trade);
  return value == null ? null : (price - trade.openPrice) * sign(trade) * value;
}

export type ReplayMetrics = {
  took: number;
  bestDuring: number | null;
  worstDuring: number | null;
  plan: { price: number; source: "your plan" | "original broker target" | "target at close"; amount: number | null; reached: "during" | "after" | "not_seen" } | null;
  leftOnTable: { amount: number | null; priceMove: number; candles: number } | null;
};

const favourable = (trade: Pick<AccountTrade, "direction">, candles: ReplayCandle[]) => !candles.length ? null : trade.direction === "long" ? Math.max(...candles.map(candle => candle.high)) : Math.min(...candles.map(candle => candle.low));
const adverse = (trade: Pick<AccountTrade, "direction">, candles: ReplayCandle[]) => !candles.length ? null : trade.direction === "long" ? Math.min(...candles.map(candle => candle.low)) : Math.max(...candles.map(candle => candle.high));

/**
 * "You took" is the broker's price result. "Plan paid" and "Left on the table" are estimates from candle highs and lows:
 * they ignore spread, slippage and partial closes, and are withheld when the trade's own result cannot price a move.
 */
export function replayMetrics(trade: ReplayTrade, life: ReplayCandle[], after: ReplayCandle[]): ReplayMetrics {
  const direction = sign(trade);
  const value = valuePerPrice(trade);
  const best = favourable(trade, life), worst = adverse(trade, life);
  const money = (price: number | null) => price == null || value == null ? null : (price - trade.openPrice) * direction * value;

  const planTarget = level(trade.planTarget), originalTarget = level(trade.originalTarget), finalTarget = level(trade.tp);
  const target = planTarget ?? originalTarget ?? finalTarget;
  let plan: ReplayMetrics["plan"] = null;
  if (target && (target - trade.openPrice) * direction > 0) {
    const touched = (candles: ReplayCandle[]) => { const reach = favourable(trade, candles); return reach != null && (reach - target) * direction >= 0; };
    plan = {
      price: target,
      source: planTarget ? "your plan" : originalTarget ? "original broker target" : "target at close",
      amount: money(target),
      reached: touched(life) || trade.closeReason === "target" ? "during" : touched(after) ? "after" : "not_seen",
    };
  }

  let leftOnTable: ReplayMetrics["leftOnTable"] = null;
  const bestAfter = favourable(trade, after);
  if (bestAfter != null) {
    const priceMove = Math.max(0, (bestAfter - trade.closePrice) * direction);
    leftOnTable = { priceMove, amount: value == null ? null : priceMove * value, candles: after.length };
  }
  return { took: trade.profit, bestDuring: money(best), worstDuring: money(worst), plan, leftOnTable };
}

/** A planned level must sit on the correct side of the entry for the trade's direction. */
export function planLevelError(trade: Pick<AccountTrade, "direction" | "openPrice">, kind: "stop" | "target", raw: string): string | null {
  if (!raw.trim()) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0 || value > 1_000_000_000) return "Enter a price above zero.";
  const side = (value - trade.openPrice) * sign(trade);
  if (kind === "stop" && side >= 0) return `A ${trade.direction} trade's stop sits ${trade.direction === "long" ? "below" : "above"} the entry.`;
  if (kind === "target" && side <= 0) return `A ${trade.direction} trade's target sits ${trade.direction === "long" ? "above" : "below"} the entry.`;
  return null;
}
