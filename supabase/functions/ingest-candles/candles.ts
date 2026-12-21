// Pure validation for candle uploads. No runtime-specific imports, so the same rules are covered by the project tests.
export const MAX_SETS = 40;
export const MAX_CANDLES = 6000;
const TIMEFRAME = /^(M[0-9]{1,2}|H[0-9]{1,2}|D1|W1|MN1)$/;
const MIN_TIME = 631_152_000; // 1990-01-01
const MAX_TIME = 7_258_118_400; // 2200-01-01

export type Candle = [number, number, number, number, number, number];
export type CandleSet = { ticket: string; kind: "life" | "context"; timeframe: string; candles: Candle[]; before_count: number; after_count: number; complete: boolean };

const price = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 1_000_000_000;
const count = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_CANDLES ? value : 0;

/** Keeps well-formed [time, open, high, low, close, volume] rows, sorted by time with one row per time. */
export function readCandles(raw: unknown): { candles: Candle[]; dropped: number } | null {
  if (!Array.isArray(raw) || raw.length > MAX_CANDLES) return null;
  const byTime = new Map<number, Candle>();
  let dropped = 0;
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 5) { dropped++; continue; }
    const [time, open, high, low, close, volume] = row;
    if (typeof time !== "number" || !Number.isInteger(time) || time < MIN_TIME || time > MAX_TIME || !price(open) || !price(high) || !price(low) || !price(close)) { dropped++; continue; }
    if (low > high || open > high || open < low || close > high || close < low) { dropped++; continue; }
    byTime.set(time, [time, open, high, low, close, typeof volume === "number" && Number.isFinite(volume) && volume >= 0 ? Math.round(volume) : 0]);
  }
  return { candles: Array.from(byTime.values()).sort((a, b) => a[0] - b[0]), dropped };
}

export function readSet(raw: unknown): { set: CandleSet; dropped: number } | string {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "each candle set must be an object";
  const value = raw as Record<string, unknown>;
  const ticket = typeof value.ticket === "string" || typeof value.ticket === "number" ? String(value.ticket).trim() : "";
  if (!ticket || ticket.length > 100) return "ticket is missing";
  if (value.kind !== "life" && value.kind !== "context") return `kind must be life or context for ticket ${ticket}`;
  const timeframe = typeof value.timeframe === "string" ? value.timeframe.trim().toUpperCase() : "";
  if (!TIMEFRAME.test(timeframe)) return `timeframe is not recognised for ticket ${ticket}`;
  const read = readCandles(value.candles);
  if (!read) return `send up to ${MAX_CANDLES} candles per set for ticket ${ticket}`;
  if (value.kind === "life" && !read.candles.length) return `no usable candles for ticket ${ticket}`;
  return {
    set: {
      ticket, kind: value.kind, timeframe, candles: read.candles,
      before_count: Math.min(count(value.before), read.candles.length), after_count: Math.min(count(value.after), read.candles.length),
      complete: value.complete !== false,
    },
    dropped: read.dropped,
  };
}
