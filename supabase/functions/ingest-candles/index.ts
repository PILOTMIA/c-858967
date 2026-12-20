import { admin, corsHeaders, json } from "../_shared/journal/server.ts";

// Receives price candles around closed trades from the read-only publisher.
// Authenticated only by the account's connection key (stored as a hash). No sign-in session,
// password, open position or personal detail is accepted or stored here.
const MAX_BODY_BYTES = 4_000_000;
const MAX_SETS = 40;
const MAX_CANDLES = 6000;
const TIMEFRAME = /^(M[0-9]{1,2}|H[0-9]{1,2}|D1|W1|MN1)$/;
const MIN_TIME = 631_152_000; // 1990-01-01
const MAX_TIME = 7_258_118_400; // 2200-01-01

type Candle = [number, number, number, number, number, number];
type CandleSet = { ticket: string; kind: "life" | "context"; timeframe: string; candles: Candle[]; before_count: number; after_count: number; complete: boolean };

async function hashKey(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

const price = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 1_000_000_000;
const count = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_CANDLES ? value : 0;

/** Keeps well-formed [time, open, high, low, close, volume] rows, sorted by time with one row per time. */
function readCandles(raw: unknown): { candles: Candle[]; dropped: number } | null {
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

function readSet(raw: unknown): { set: CandleSet; dropped: number } | string {
  if (!raw || typeof raw !== "object") return "each candle set must be an object";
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

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json({ error: "The candle upload is too large. Send fewer trades per request." }, 413);

  let raw: unknown;
  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return json({ error: "The candle upload is too large. Send fewer trades per request." }, 413);
    raw = JSON.parse(text);
  } catch { return json({ error: "Send a valid JSON candle upload." }, 400); }
  const body = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const key = typeof body.api_key === "string" ? body.api_key.trim() : "";
  if (key.length < 20 || key.length > 128) return json({ error: "The connection key is not valid." }, 401);
  if (!Array.isArray(body.candles) || body.candles.length > MAX_SETS) return json({ error: `Send between 0 and ${MAX_SETS} candle sets per request.` }, 400);

  const db = admin();
  const { data: account } = await db.from("journal_accounts").select("id").eq("api_key_hash", await hashKey(key)).maybeSingle();
  if (!account) return json({ error: "The connection key is not valid." }, 401);

  // Last occurrence wins inside one request; the database keeps one set per trade and kind.
  const unique = new Map<string, CandleSet>();
  let dropped = 0;
  for (const entry of body.candles) {
    const read = readSet(entry);
    if (typeof read === "string") {
      await db.from("journal_accounts").update({ last_sync_error: `Candle upload rejected: ${read}`.slice(0, 300), last_sync_error_at: new Date().toISOString() }).eq("id", account.id);
      return json({ error: `Check the candle data: ${read}.` }, 400);
    }
    dropped += read.dropped;
    unique.set(`${read.set.ticket}:${read.set.kind}`, read.set);
  }
  const sets = Array.from(unique.values());
  if (!sets.length) return json({ ok: true, saved: 0, received: 0, dropped_candles: 0 });

  const { data, error } = await db.rpc("ingest_journal_candles", { _account_id: account.id, _sets: sets });
  if (error || typeof data !== "number") return json({ error: "The candles could not be saved. Nothing was kept from this request." }, 500);
  // Sets for tickets that have not been synced as trades, or older unfinished copies of a finished set, are not saved.
  return json({ ok: true, saved: data, received: sets.length, not_saved: sets.length - data, dropped_candles: dropped });
});
