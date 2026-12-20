import { z } from "npm:zod@3.25.67";
import { admin, corsHeaders, json, requireUser } from "../_shared/journal/server.ts";

const MAX_BODY_BYTES = 3_000_000;
const textValue = (max: number) => z.union([z.string(), z.number()]).transform(value => String(value).trim()).pipe(z.string().min(1).max(max));
const optionalText = (max: number) => z.union([z.string(), z.number()]).optional().nullable().transform(value => value == null ? "" : String(value).trim().slice(0, max));
const money = z.number().finite().min(-1_000_000_000_000).max(1_000_000_000_000);
const optionalPrice = z.number().finite().nonnegative().max(1_000_000_000).nullable().optional().transform(value => value ?? null);
// A level of zero means "none" in terminal history.
const optionalLevel = optionalPrice.transform(value => value && value > 0 ? value : null);
const optionalId = optionalText(100).transform(value => value || null);
const CLOSE_REASONS = ["stop", "target", "manual"];
const TimeSchema = z.union([z.string().trim().min(1).max(60), z.number().finite().positive()]).transform((value, context) => {
  let date: Date;
  if (typeof value === "number") date = new Date(value * 1000);
  else {
    const mt = /^(\d{4})\.(\d{2})\.(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
    const normalised = mt ? `${mt[1]}-${mt[2]}-${mt[3]}T${mt[4]}:${mt[5]}:${mt[6] ?? "00"}Z` : value;
    date = new Date(normalised);
  }
  if (!Number.isFinite(date.getTime()) || date.getFullYear() < 1990 || date.getFullYear() > 2200) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Use a valid ISO date/time or Unix seconds." });
    return z.NEVER;
  }
  return date.toISOString();
});

const TradeSchema = z.object({
  ticket: textValue(100),
  symbol: z.string().trim().toUpperCase().min(1).max(40),
  type: z.string().trim().toLowerCase().pipe(z.enum(["buy", "sell", "long", "short"])),
  volume: z.number().finite().positive().max(1_000_000),
  open_time: TimeSchema,
  close_time: TimeSchema,
  open_price: z.number().finite().nonnegative().max(1_000_000_000),
  close_price: z.number().finite().nonnegative().max(1_000_000_000),
  sl: optionalPrice,
  tp: optionalPrice,
  profit: money.default(0),
  commission: money.default(0),
  swap: money.default(0),
  magic_number: optionalText(100),
  comment: optionalText(500),
  // Publisher v2 details. All optional so CSV imports and the v1 publisher keep working.
  fee: money.nullable().optional().transform(value => value ?? 0),
  original_stop: optionalLevel,
  original_target: optionalLevel,
  close_reason: z.preprocess(value => typeof value === "string" && CLOSE_REASONS.includes(value.trim().toLowerCase()) ? value.trim().toLowerCase() : null, z.enum(["stop", "target", "manual"]).nullable()),
  scaled_in: z.boolean().nullable().optional().transform(value => value ?? null),
  deal_id: optionalId,
  position_id: optionalId,
}).refine(trade => new Date(trade.close_time) >= new Date(trade.open_time), { message: "Close time must not be before open time." });

const CashSchema = z.object({
  ticket: textValue(100),
  type: z.string().trim().toLowerCase().pipe(z.enum(["deposit", "withdrawal"])),
  amount: z.number().finite().nonnegative().max(1_000_000_000_000),
  time: TimeSchema,
});

const BodySchema = z.object({
  api_key: z.string().trim().min(20).max(128).optional(),
  account_id: z.string().uuid().optional(),
  balance: money,
  equity: money,
  trades: z.array(TradeSchema).max(1000),
  cash_operations: z.array(CashSchema).max(2000).nullable().optional().transform(value => value ?? []),
  server: optionalText(120),
  currency: z.preprocess(value => typeof value === "string" && /^[A-Za-z]{3,6}$/.test(value.trim()) ? value.trim().toUpperCase() : null, z.string().nullable()),
  broker_utc_offset_minutes: z.preprocess(value => typeof value === "number" && Number.isInteger(value) && Math.abs(value) <= 840 ? value : null, z.number().nullable()),
});

const settingNumber = (value: unknown, fallback: number) => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 300 ? value : fallback;

async function hashKey(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return json({ error: "The import is too large. Send up to 1,000 trades at a time." }, 413);

  let raw: unknown;
  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return json({ error: "The import is too large." }, 413);
    raw = JSON.parse(text);
  } catch { return json({ error: "Send a valid JSON sync request." }, 400); }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message = `Check the sync data${issue?.path.length ? ` near ${issue.path.join(".")}` : ""}: ${issue?.message ?? "invalid value"}.`;
    // Record the rejection against the account when the publisher key identifies one, so sync problems are visible.
    const key = (raw as { api_key?: unknown } | null)?.api_key;
    if (typeof key === "string" && key.length >= 20 && key.length <= 128) {
      await admin().from("journal_accounts").update({ last_sync_error: message.slice(0, 300), last_sync_error_at: new Date().toISOString() }).eq("api_key_hash", await hashKey(key.trim()));
    }
    return json({ error: message }, 400);
  }

  const db = admin();
  const fromPublisher = !!parsed.data.api_key;
  let accountId: string | null = null;
  if (parsed.data.api_key) {
    const { data } = await db.from("journal_accounts").select("id").eq("api_key_hash", await hashKey(parsed.data.api_key)).maybeSingle();
    accountId = data?.id ?? null;
  } else if (parsed.data.account_id) {
    const userId = await requireUser(req);
    if (!userId) return json({ error: "Sign in to import a CSV file." }, 401);
    const { data } = await db.from("journal_accounts").select("id").eq("id", parsed.data.account_id).eq("user_id", userId).maybeSingle();
    accountId = data?.id ?? null;
  }
  if (!accountId) return json({ error: "The connection key or account is not valid." }, 401);

  // Last occurrence wins inside one file; the database also enforces one row per account/ticket across syncs.
  const unique = new Map<string, (typeof parsed.data.trades)[number]>();
  for (const trade of parsed.data.trades) unique.set(trade.ticket, trade);
  const trades = Array.from(unique.values()).map(trade => ({
    ticket: trade.ticket,
    symbol: trade.symbol,
    direction: trade.type === "buy" || trade.type === "long" ? "long" : "short",
    volume: trade.volume,
    open_time: trade.open_time,
    close_time: trade.close_time,
    open_price: trade.open_price,
    close_price: trade.close_price,
    sl: trade.sl,
    tp: trade.tp,
    profit: trade.profit,
    // Broker fees are charged like commission; keeping them together keeps every net figure consistent.
    commission: trade.commission + trade.fee,
    swap: trade.swap,
    magic_number: trade.magic_number,
    comment: trade.comment,
    close_reason: trade.close_reason,
    scaled_in: trade.scaled_in,
    original_stop: trade.original_stop,
    original_target: trade.original_target,
    broker_deal_id: trade.deal_id,
    broker_position_id: trade.position_id,
    source: fromPublisher ? "ea_sync" : "csv_import",
  }));
  const cashUnique = new Map<string, (typeof parsed.data.cash_operations)[number]>();
  for (const operation of parsed.data.cash_operations) cashUnique.set(operation.ticket, operation);
  const cash = Array.from(cashUnique.values()).map(operation => ({ ticket: operation.ticket, type: operation.type, amount: operation.amount, occurred_at: operation.time }));
  const syncedAt = new Date().toISOString();
  const { data, error } = await db.rpc("ingest_journal_sync", {
    _account_id: accountId,
    _balance: parsed.data.balance,
    _equity: parsed.data.equity,
    _synced_at: syncedAt,
    _trades: trades,
    _cash: cash,
    _meta: { server: parsed.data.server, currency: parsed.data.currency, broker_utc_offset_minutes: parsed.data.broker_utc_offset_minutes },
  });
  if (error || typeof data !== "number") {
    await db.from("journal_accounts").update({ last_sync_error: "The account sync could not be saved.", last_sync_error_at: syncedAt }).eq("id", accountId);
    return json({ error: "The account sync could not be saved. No partial import was kept." }, 500);
  }
  // The publisher reads these so the saved candle window can be changed in one place.
  const { data: settings } = await db.from("app_settings").select("key, value").in("key", ["replay_context_before", "replay_context_after"]);
  const setting = (key: string, fallback: number) => settingNumber(settings?.find(row => row.key === key)?.value, fallback);
  return json({
    ok: true, imported: data, received: parsed.data.trades.length, duplicates_in_file: parsed.data.trades.length - trades.length,
    cash_operations: cash.length, synced_at: syncedAt,
    context_before: setting("replay_context_before", 100), context_after: setting("replay_context_after", 20),
  });
});
