import { admin, corsHeaders, json } from "../_shared/journal/server.ts";
import { MAX_SETS, readSet, type CandleSet } from "./candles.ts";

// Receives price candles around closed trades from the read-only publisher.
// Authenticated only by the account's connection key (stored as a hash). No sign-in session,
// password, open position or personal detail is accepted or stored here.
const MAX_BODY_BYTES = 4_000_000;

async function hashKey(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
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
